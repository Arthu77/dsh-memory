# dsh-memory

给 DeepSeek Harness 加上持久化分类记忆：模型在对话中主动把稳定信息按分类记住，新会话自动注入摘要，设置页可管理。

![license](https://img.shields.io/badge/license-MIT-blue)
![dsh-plugin](https://img.shields.io/badge/dsh-plugin-orange)

## 功能

- **模型主动记忆**：对话中你透露的稳定信息（身份、习惯、技术栈、项目、环境、沟通偏好等），模型自动调用 `memory` 工具分类写入，跨会话保留。
- **自动注入**：每个会话的第一步，已记住的内容会以紧凑摘要注入上下文（需要细节时模型会再查），新会话不用重新交代背景。
- **分类管理**：7 个分类——用户画像 / 工作习惯 / 技术栈与工具 / 项目背景 / 环境信息 / 沟通偏好 / 其他。
- **设置页**：设置 → 记忆管理，按分类查看、编辑、删除、手动新增。

## 安装

```bash
dsh plugin --profile web add github:Arthu77/dsh-memory
# 然后重启
dsh web
```

## 使用

模型侧的 `memory` 工具（一般不需要你手动调用）：

```text
memory(action="add", category="comm", content="用中文回复，输出要简洁")
memory(action="search", query="github")
memory(action="list")
memory(action="update", id="...", content="新的内容")
memory(action="delete", id="...")
```

设置页：**设置 → 记忆管理**——按分类浏览所有记忆，支持编辑、删除、手动新增。

## 数据与安全

- 记忆存储在 `$DSH_HOME/storages/dsh-memory.json`（走 harness 的 storage domain，与凭据库同级，不受会话沙箱限制）。
- 全局共享：所有会话可见同一份记忆（符合"了解用户"的定位）。
- 上限控制：每条 ≤ 500 字，总量 ≤ 200 条。
- 只在用户透露稳定信息时写入；临时任务细节不记。

## 可选：设置导航图标补丁

设置导航的图标由官方 shell（`dsh-client-ui-settings-general`）按设置项 id 硬编码分发，未知 id 一律显示齿轮。"记忆管理"想显示人脑（思考）图标，需要给 shell 打一个小补丁（**dsh 升级后会被覆盖，用脚本一键重打**）：

```bash
node scripts/patch-navicon.mjs
```

## License

MIT
