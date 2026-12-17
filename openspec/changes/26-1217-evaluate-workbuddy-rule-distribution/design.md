# 设计：先证明客户端自动加载，再决定是否改分发

## 已知事实与证据边界

| 证据 | 支持的结论 | 不支持的结论 |
| --- | --- | --- |
| [init-ai-md 27.3.0 分发校验](https://github.com/ruan-cat/monorepo/blob/f752ad849f6f4e4bfcfe0421deebbee728b13a4b/ai-plugins/common-tools/skills/init-ai-md/scripts/sync-instructions.mjs#L153-L174)及 [Magpie 0.1.6374 目标定义](https://github.com/yetone/magpie/blob/v0.1.6374/internal/library/targets.go#L643-L651) | 两个版本使用各自 profile；现有链路核对 `personalization.customPrompt` 内的受管段 | 目标构建一定把该段自动带入模型上下文 |
| [Magpie #3142](https://github.com/yetone/magpie/issues/3142) | 一次 Windows WorkBuddy 桌面报告：`rules/` 是候选，两个 profile 根文件实测阴性 | 两个版本都如此；`customPrompt` 无效；Magpie 已能写规则目录 |
| [Rulesync #4186 审阅](https://github.com/dyoshikawa/rulesync/pull/4186#discussion_r4946690183) | 根文件映射仍需版号和真实加载证据 | 写出文件或生成测试绿灯就证明自动加载 |

## 试点设计（未来另行授权）

在隔离 Windows 用户或可丢弃的 Windows 环境、无继承规则的临时工作区进行。记录桌面版别与构建号、Magpie 版本、有效 profile 和可见的捆绑 CLI 版本。每次只放一个无害且不同的标记，重新进入干净会话，确保模型没有显式读文件。用一次单独的项目规则作为正控制，不让它与全局候选同时生效。没有可用的正控制或无法排除共用来源时，记为不确定。

| 试验 | WorkBuddy | WorkBuddy AI |
| --- | --- | --- |
| 空白基线 | 不应有探针 | 不应有探针 |
| 现有 Magpie 分发 | 单独测试 `~/.workbuddy/app/app-config.json` 的 `personalization.customPrompt` | 单独测试 `~/.workbuddy-ai/app/app-config.json` 的同名字段 |
| 配置根 Markdown | 分别测试 `CODEBUDDY.md` 与 `AGENTS.md` | 分别测试同名文件，不沿用另一版的结果 |
| 规则目录 | 测试 `~/.workbuddy/rules/probe.md` | 在实测确认的本版 profile 下独立测试 `rules/probe.md` |
| 项目正控制 | 独立测试已证实的工作区规则 | 同样独立验证，不据此改变项目规则 |

证据分两层：① 分发后字节与规则清单一致，受管段唯一且区外内容完整；② 新会话上下文确有标记，或无显式文件读取的可复现标记响应。只保留脱敏结果，不提交配置、账户或真实规则。

## 决策与边界

- **当前链路能加载且够用：** 保留 `customPrompt`；可只补版号与复验说明，不引入第二条写入链。
- **当前链路不够用且替代通过：** 仅给通过的版本提出最小调整。先验证 Magpie 是否支持该文件输出；若不支持，先明确由谁写入、预览、校验和回退，再另审。不把 Rulesync 与 Magpie 同时指向同一个输出，也不让同一正文同时进入 `customPrompt` 和 `rules/`。
- **证据不足或冲突：** 不改映射；列出缺失的版号、正控制或先后顺序证据。另一版独立决策。
- 沿用 `distribution.json` 中的共享源 `pilot-06-workbuddy` 和适用范围，不复制一份正文，不把整个全局 `AGENTS.md` 搬进去。只读、源文件编辑和项目模式不隐式触发分发。
- 若未来获准切换，先预览并备份原受管内容。测试同目录手写规则及 JSON 未受管内容不变、第二次同步零差异、单版回退不影响另一版；发现不明归属、重复或并发改动时停止，不自动覆盖。
