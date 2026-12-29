# Codex 插件市场

本目录是本仓库的 Codex 插件市场入口，提供 `common-tools`、`dev-skills` 与 `low-frequency-skill` 三个插件。

## 元数据说明

市场级 `interface` 只配置 Codex 支持的中文展示名“阮喵喵开发工具集”。插件的中文名称、短描述、长描述、开发者、分类、能力、默认提示、官网和品牌色位于各自 `.codex-plugin/plugin.json` 的 `interface` 中。

市场 schema 不提供与 Claude Code 等价的全局描述、仓库或作者字段；这些信息由每个插件 manifest 提供。没有真实隐私政策、服务条款或图标资源时，不填写对应字段。

## 安装

从 GitHub 安装稳定版本：

```powershell
codex plugin marketplace add ruan-cat/monorepo --ref main
codex plugin add common-tools@ruan-cat-tools
codex plugin add dev-skills@ruan-cat-tools
codex plugin add low-frequency-skill@ruan-cat-tools
```

从本地仓库验证或开发时，将第一条命令替换为：

```powershell
codex plugin marketplace add D:\code\ruan-cat\monorepo
```

## 审阅消息钩子

`common-tools` 提供独立的 [Codex 消息钩子](../../ai-plugins/common-tools/.codex-plugin/hooks.json)。在 CLI 输入 `/hooks` 或打开桌面应用的 Hooks 设置，核对 `UserPromptSubmit` 来源为 `common-tools@ruan-cat-tools`，审阅后启用。更新后若内容变化，按客户端提示重新审阅。不要重复注册到全局配置。

[处理器](../../ai-plugins/common-tools/skills/use-other-model/scripts/codex-dispatch.mjs) 需要 Node.js，只在本地判断当前请求是否涉及多项核对。它不保存或外发消息，不启动其他模型。命中时，主代理再按权限决定分工。可随时在同一位置禁用。详见 [官方钩子说明](https://learn.chatgpt.com/docs/hooks#plugin-bundled-hooks)。

## 更新

维护者执行 [完整发布](../../ai-plugins/common-tools/skills/release-ai-plugins/references/full-skill-release-workflow.md#单独恢复插件验收) 时，发布机已有的正式市场插件会按启用范围更新。仅版本变化也可能让 Codex 重新检查信任。已受信任、声明和脚本均与审阅版本一致的同一钩子可在发布时续审。新钩子或执行内容有变化时单独审阅。

手动更新时先刷新市场，再对已安装的目标执行安装命令。

```powershell
codex plugin marketplace upgrade ruan-cat-tools
codex plugin add common-tools@ruan-cat-tools
```

对 `dev-skills` 与 `low-frequency-skill` 按需替换插件名。用 `codex plugin list --marketplace ruan-cat-tools --json` 确认安装版本，核实钩子状态后新开一个 Codex 任务验证。

## 卸载

```powershell
codex plugin remove common-tools@ruan-cat-tools
codex plugin remove dev-skills@ruan-cat-tools
codex plugin remove low-frequency-skill@ruan-cat-tools
codex plugin marketplace remove ruan-cat-tools
```

## 相关文档

- 多平台总览：[`ai-plugins/docs/README.md`](../../ai-plugins/docs/README.md)
- Claude Code 插件市场：[`../../.claude-plugin/README.md`](../../.claude-plugin/README.md)
- Cursor 插件市场：[`../../.cursor-plugin/README.md`](../../.cursor-plugin/README.md)
