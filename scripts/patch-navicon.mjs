#!/usr/bin/env node
// Re-apply the settings-nav icon patch for the "记忆管理" section.
// The shipped dsh-client-ui-settings-general renders nav icons from a
// hardcoded switch keyed by section id; unknown ids fall back to the gear.
// This inserts the memory -> IconThinkOutline16 case. Idempotent.
// Usage: node patch-navicon.mjs [path-to-dsh-install]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const install = process.argv[2] || 'F:\\node-v24.13.0-win-x64\\node_modules\\@deepseek-ai\\dsh'
const file = join(install, 'node_modules', '@deepseek-ai', 'dsh-client-ui-settings-general', 'lib', 'client.js')

if (!existsSync(file)) {
  console.error('not found:', file)
  process.exit(1)
}

const src = readFileSync(file, 'utf8')
const marker = 'if (id === "memory") return (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconThinkOutline16, {'
if (src.includes(marker)) {
  console.log('already patched — nothing to do')
  process.exit(0)
}

const anchor = 'if (id === "plugins") return (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconPersonalizationOutline16, {'
if (!src.includes(anchor)) {
  console.error('anchor not found — the shipped bundle changed; patch needs updating')
  process.exit(1)
}

const insert =
  'if (id === "memory") return (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconThinkOutline16, {\n\t\t\t\tclassName: SettingsRoot_module_css_default.navIcon,\n\t\t\t\tsize: 16\n\t\t\t});\n\t\t\t'
const next = src.replace(anchor, insert + anchor)
writeFileSync(file, next)
console.log('patched:', file)
