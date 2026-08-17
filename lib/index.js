// dsh-memory — persistent categorized memory for DeepSeek Harness.
// Host half: durable memory store (storage domain), a `memory` model tool with
// add/update/delete/search/list actions, per-session memory digest injection
// via agent/pre-step, webServer routes for the settings page, and a
// system-prompt section with memory-writing rules.
import { defineTool } from '@deepseek-ai/dsh-tools'
import { z } from 'zod'
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import { randomUUID } from 'node:crypto'

export const inject = ['tools', 'systemPrompt', 'webServer']

export const CATEGORIES = [
  { id: 'profile', label: '用户画像' },
  { id: 'work', label: '工作习惯' },
  { id: 'tech', label: '技术栈与工具' },
  { id: 'projects', label: '项目背景' },
  { id: 'env', label: '环境信息' },
  { id: 'comm', label: '沟通偏好' },
  { id: 'misc', label: '其他' },
]
const CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id))
const MAX_ENTRIES = 200
const MAX_CONTENT_LEN = 500
const MAX_DIGEST_CHARS = 1200

const MEMORY_SPEC = defineDomain({
  name: 'dsh_memory',
  version: 1,
  tables: {
    entries: domainTable(z.object({
      id: z.string(),
      category: z.string(),
      content: z.string(),
      createdAt: z.number(),
      updatedAt: z.number(),
    })),
  },
})

function assertCategory(category) {
  if (typeof category !== 'string' || !CATEGORY_IDS.has(category)) {
    throw new Error(`category 必须是以下之一: ${CATEGORIES.map((c) => c.id + '(' + c.label + ')').join(', ')}`)
  }
}

function normalizeContent(content) {
  const text = String(content == null ? '' : content).trim()
  if (!text) throw new Error('content 不能为空')
  if (text.length > MAX_CONTENT_LEN) {
    throw new Error(`content 过长（${text.length} > ${MAX_CONTENT_LEN} 字）`)
  }
  return text
}

export function apply(ctx, config) {
  const cfg = { ...(config || {}) }

  // ── persistence (lazy open; storageDomain may not be ready at apply time) ──
  let domainPromise = null
  const getDomain = () => {
    if (!domainPromise) domainPromise = openDomain()
    return domainPromise
  }
  async function openDomain() {
    const sd = ctx.get('storageDomain')
    if (!sd || typeof sd.open !== 'function') {
      throw new Error('storageDomain 服务不可用，记忆无法持久化')
    }
    const d = await sd.open(MEMORY_SPEC)
    ctx.effect(() => () => { d.close().catch(() => {}) })
    return d
  }

  async function listEntries() {
    const d = await getDomain()
    const out = []
    for (const [, v] of d.table('entries').entries()) out.push(v)
    return out.sort((a, b) => b.updatedAt - a.updatedAt)
  }

  async function addEntry(category, content) {
    const d = await getDomain()
    const t = d.table('entries')
    if (t.size >= MAX_ENTRIES) throw new Error(`记忆已达上限（${MAX_ENTRIES} 条），请先删除一些`)
    const now = Date.now()
    const entry = { id: randomUUID(), category, content, createdAt: now, updatedAt: now }
    await t.put(entry.id, entry)
    return entry
  }

  async function updateEntry(id, patch) {
    const d = await getDomain()
    return d.table('entries').update(id, (cur) => ({
      ...cur,
      ...patch,
      updatedAt: Date.now(),
    }))
  }

  async function deleteEntry(id) {
    const d = await getDomain()
    return d.table('entries').delete(id)
  }

  function searchEntries(entries, query) {
    const q = String(query || '').trim().toLowerCase()
    if (!q) return entries
    return entries.filter((e) => {
      const label = CATEGORIES.find((c) => c.id === e.category)
      const hay = (e.content + ' ' + (label ? label.label : e.category)).toLowerCase()
      return hay.includes(q)
    })
  }

  function buildDigest(entries) {
    if (!entries.length) return ''
    const byCat = new Map()
    for (const e of entries) {
      if (!byCat.has(e.category)) byCat.set(e.category, [])
      byCat.get(e.category).push(e)
    }
    const lines = ['【记忆摘要】(来自 dsh-memory，可能过时；需要细节请用 memory 工具查询)']
    let used = 0
    for (const c of CATEGORIES) {
      const list = byCat.get(c.id)
      if (!list || !list.length) continue
      const head = c.label + '：'
      lines.push(head)
      used += head.length
      for (const e of list) {
        const item = '- ' + e.content
        const clipped = item.length > 160 ? item.slice(0, 160) + '…' : item
        lines.push(clipped)
        used += clipped.length
        if (used > MAX_DIGEST_CHARS) break
      }
      if (used > MAX_DIGEST_CHARS) break
    }
    return lines.join('\n')
  }

  // ── per-session digest injection (once per session id per process) ────────
  const injectedSessions = new Set()
  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next()
    if (!decision || decision.kind !== 'enter') return decision
    const messages = payload && Array.isArray(payload.messages) ? payload.messages : []
    if (messages.length === 0) return decision
    const agentId = payload.agent ? String(payload.agent.id) : ''
    if (!agentId || injectedSessions.has(agentId)) return decision
    let entries
    try {
      entries = await listEntries()
    } catch (err) {
      console.error('[dsh-memory] pre-step list failed:', err && err.message ? err.message : err)
      return decision
    }
    if (!entries.length) return decision
    const digest = buildDigest(entries)
    if (!digest) return decision
    injectedSessions.add(agentId)
    const ctxMsg = {
      id: 'memory-ctx-' + Date.now() + '-' + Math.floor(Math.random() * 1000000000),
      role: 'user',
      content: [{ type: 'text', text: digest }],
      source: { kind: 'plugin', plugin: 'dsh-memory' },
    }
    return Object.assign({}, decision, { messages: [ctxMsg].concat(decision.messages) })
  })

  // ── system prompt: when to remember ───────────────────────────────────────
  ctx.get('systemPrompt').section({
    name: 'dsh-memory',
    order: 120,
    text: `## 记忆（dsh-memory）
你有一个持久化记忆系统，跨会话保留。当用户透露以下类型的稳定信息时，主动调用 memory 工具写入（分类存储）：
- profile 用户画像：姓名、身份、语言、长期目标、居住地等
- work 工作习惯：偏好的工作方式、验收标准、常用流程等
- tech 技术栈与工具：常用的框架、编辑器、平台、账号等
- projects 项目背景：正在做的项目、仓库、域名、业务领域等
- env 环境信息：机器/网络/工具链的特殊配置（如代理、系统细节）
- comm 沟通偏好：回复语言、风格、格式偏好等
- misc 其他：其他值得长期记住的事实
只记稳定、可复用的信息，不记临时任务细节、一次性指令或本会话内的事务。写入前先 search 检查是否已存在同一条，存在则 update 而不是重复添加。每条不超过 ${MAX_CONTENT_LEN} 字。`,
  })

  // ── webServer routes for the settings page ────────────────────────────────
  async function readJsonBody(req) {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const text = Buffer.concat(chunks).toString('utf8')
    try { return JSON.parse(text || '{}') } catch { return {} }
  }
  function writeJson(res, status, data) {
    const text = JSON.stringify(data)
    res.writeHead(status, {
      'content-type': 'application/json',
      'content-length': Buffer.byteLength(text),
      'cache-control': 'no-store',
    })
    res.end(text)
  }

  const routes = [
    { kind: 'exact', path: '/api/dsh-memory/list', handler: async (req, res) => {
      try {
        const entries = await listEntries()
        writeJson(res, 200, { entries, categories: CATEGORIES })
      } catch (err) { writeJson(res, 500, { error: String(err && err.message ? err.message : err) }) }
    } },
    { kind: 'exact', path: '/api/dsh-memory/add', handler: async (req, res) => {
      try {
        const body = await readJsonBody(req)
        const entry = await addEntry(String(body.category || ''), normalizeContent(body.content))
        writeJson(res, 200, { entry })
      } catch (err) { writeJson(res, 400, { error: String(err && err.message ? err.message : err) }) }
    } },
    { kind: 'exact', path: '/api/dsh-memory/update', handler: async (req, res) => {
      try {
        const body = await readJsonBody(req)
        const id = String(body.id || '')
        if (!id) return writeJson(res, 400, { error: 'id 不能为空' })
        const patch = {}
        if (body.category != null) { assertCategory(String(body.category)); patch.category = String(body.category) }
        if (body.content != null) patch.content = normalizeContent(body.content)
        const entry = await updateEntry(id, patch)
        writeJson(res, 200, { entry })
      } catch (err) { writeJson(res, 400, { error: String(err && err.message ? err.message : err) }) }
    } },
    { kind: 'exact', path: '/api/dsh-memory/delete', handler: async (req, res) => {
      try {
        const body = await readJsonBody(req)
        const ok = await deleteEntry(String(body.id || ''))
        writeJson(res, 200, { ok })
      } catch (err) { writeJson(res, 400, { error: String(err && err.message ? err.message : err) }) }
    } },
  ]
  for (const route of routes) ctx.webServer.register(route)

  // ── the model tool ────────────────────────────────────────────────────────
  ctx.tools.register(defineTool({
    name: 'memory',
    description: '持久化记忆管理（跨会话保留）。actions: add 新增一条记忆（category + content）；update 更新（id + 可选 content/category）；delete 删除（id）；search 按关键词查找（query）；list 列出全部。category 取值: ' +
      CATEGORIES.map((c) => c.id + '(' + c.label + ')').join(', ') + '。只在用户透露稳定信息时写入，先 search 查重，重复则 update。content 不超过 ' + MAX_CONTENT_LEN + ' 字。',
    parameters: {
      action: { type: 'string', enum: ['add', 'update', 'delete', 'search', 'list'], required: true, description: '要执行的动作。' },
      category: { type: 'string', description: '分类 id（add/update 用）。' },
      content: { type: 'string', description: '记忆内容（add/update 用）。' },
      id: { type: 'string', description: '记忆条目的 id（update/delete 用）。' },
      query: { type: 'string', description: '搜索关键词（search 用）。' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          entry: { type: 'object', additionalProperties: false, properties: { id: { type: 'string' }, category: { type: 'string' }, content: { type: 'string' }, createdAt: { type: 'number' }, updatedAt: { type: 'number' } } },
          entries: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { id: { type: 'string' }, category: { type: 'string' }, content: { type: 'string' }, createdAt: { type: 'number' }, updatedAt: { type: 'number' } } } },
          deleted: { type: 'boolean' },
          count: { type: 'number' },
          message: { type: 'string' },
        },
      },
      render: (args, value) => {
        const lines = ['memory ' + (value.action || '')]
        if (value.message) lines.push(value.message)
        if (value.entry) {
          const label = CATEGORIES.find((c) => c.id === value.entry.category)
          lines.push('[' + (label ? label.label : value.entry.category) + '] ' + value.entry.content)
        }
        if (Array.isArray(value.entries) && value.entries.length) {
          lines.push('共 ' + value.entries.length + ' 条：')
          value.entries.forEach((e) => {
            const label = CATEGORIES.find((c) => c.id === e.category)
            lines.push('- [' + (label ? label.label : e.category) + '] ' + e.content + '  (id: ' + e.id + ')')
          })
        }
        if (Array.isArray(value.entries) && !value.entries.length) lines.push('（无匹配记忆）')
        return [{ type: 'text', text: lines.join('\n') }]
      },
    },
    timeoutMs: 15000,
    async execute(args, exec) {
      const action = String(args.action || '')
      const catLabel = (c) => { const l = CATEGORIES.find((x) => x.id === c); return l ? l.label : c }
      if (action === 'add') {
        const category = String(args.category || '')
        assertCategory(category)
        const entry = await addEntry(category, normalizeContent(args.content))
        return { action, entry, message: '已记住：' + catLabel(category) + ' → ' + entry.content }
      }
      if (action === 'update') {
        const id = String(args.id || '')
        if (!id) throw new Error('update 需要 id')
        const patch = {}
        if (args.category != null) { assertCategory(String(args.category)); patch.category = String(args.category) }
        if (args.content != null) patch.content = normalizeContent(args.content)
        if (!Object.keys(patch).length) throw new Error('update 至少提供 content 或 category')
        const entry = await updateEntry(id, patch)
        return { action, entry, message: '已更新：' + catLabel(entry.category) + ' → ' + entry.content }
      }
      if (action === 'delete') {
        const ok = await deleteEntry(String(args.id || ''))
        return { action, deleted: ok, message: ok ? '已删除' : '未找到该记忆' }
      }
      if (action === 'search') {
        const all = await listEntries()
        const hits = searchEntries(all, args.query).slice(0, 20)
        return { action, entries: hits }
      }
      if (action === 'list') {
        const all = await listEntries()
        return { action, entries: all }
      }
      throw new Error('未知 action: ' + action)
    },
  }))
}
