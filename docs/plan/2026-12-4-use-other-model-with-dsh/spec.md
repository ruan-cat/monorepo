# 2026-12-08 dsh 与喜鹊委托的规格

## 1. 背景

`use-other-model` 现在的默认路径是方案 B：Claude Code `claude -p` 打喜鹊源站 `https://magpie.ruan-cat.com`，模型 `group/super`。用户要知道 DeepSeek Harness 的 `dsh`、它和 `pi` 的关系、以及 Windows 桌面命令，能不能成为同类的一次任务子代理。

调研结论在同目录 `2026-12-08-dsh-headless-magpie-research.md`。本规格把「这次交什么」和「下一次才允许改技能的条件」分开。

## 2. 本包目标

在 `docs/plan/2026-12-4-use-other-model-with-dsh/` 留下四份工件：

- `2026-12-08-dsh-headless-magpie-research.md`：调研报告
- `spec.md`：本文件，合同
- `plan.md`：任务顺序
- `handoff.md`：状态、证据、下一步

读者读完后应能回答：

1. headless 是官方一次任务模式，命令形状接近 `claude -p`。
2. 桌面菜单可以登记 `dsh`。它和 npm 全局 `dsh` 共用 `runCli()`，可执行文件和 `desktop` profile 权限不同。
3. dsh 使用 pi-ai 库，不启动 `pi` 进程。`pi -p --model` 才是按次选模型的 CLI。
4. 喜鹊接到这两条 CLI 上还没有新的请求证据，所以技能源码不动。

## 3. 非目标

- 不修改 `ai-plugins/common-tools/skills/use-other-model/` 下任何文件。
- 不修改 `ai-plugins/skill-registry.json`、插件版本、CHANGELOG、changeset。
- 不把 `docs/plan/` 的路径写进对外技能。技能安装后的运行时不能依赖 monorepo 文档。
- 不新增启动脚本、进程清理或密钥存储。
- 不调用喜鹊，不读取、不写入 API key。
- 不把 usemagpie.ai 或 `127.0.0.1:3425` 写成喜鹊配置。
- 不在本云环境安装 `dsh` 或 `pi` 来假装完成 Windows 冒烟。
- 不改 `docs/prompts/release-ai-plugins/02.md` 里的待办原文。
- 不运行 `memorix session start`。本机没有 Memorix CLI。

## 4. 已经成立的事实

这些句子可以写进报告。它们的出处在报告第 12 节。

1. `dsh --profile headless "<任务>"` 在 npm `0.2.2-rc.5` 的包说明和 master `da0d984` 的 CLI README 里都表示：跑一个新会话，打印最终答案，然后退出。
2. master 的 headless README 要求：完成同时看退出码 0 和 `--json` 里的 `final.reason.kind === completed`。
3. master 的 headless 字段表没有 `--model`。新代理的提供方和模型来自 `@deepseek-ai/dsh-agent-default-model`。
4. 出厂 headless profile 关闭凭据库。桌面里保存的密钥默认不参与 headless。API key 看启动环境、当前目录 `.env`、`$DSH_HOME/.env`。
5. 桌面 **Manage dsh Command……** 是可选登记。Windows 改当前用户 PATH。命令在桌面关闭时可用，并且不打开桌面窗口。这是 master 文档的陈述，用户机器要再用 `dsh --version` 核对。
6. npm `dsh` 拒绝启动和改写名为 `desktop` 的 profile。桌面自带命令在程序退出后可以管理该 profile 的插件。
7. `@deepseek-ai/dsh-llm-pi-ai` 是 pi-ai 适配器。自定义路由要自带 `api`、`baseURL`、`models`。模型请求使用配置里的 `baseURL` 原文。`anthropic-messages` 只在列模型时把带不带 `/v1` 归一。
8. `pi` 的 main 参数解析包含 `-p` / `--print` 和 `--model`。
9. 方案 B 对喜鹊的拼法是源站不带 `/v1`，模型 id 为 `group/super`。这和上一款的 `baseURL` 原文语义不是同一条规则。

## 5. 禁止写成事实的句子

- 「用户的 Windows 桌面已经是 0.2.3-alpha.4 或 0.2.2-rc.5」。本环境读不到那台机器的 About。
- 「桌面 `dsh` 和 npm `dsh` 的 pi-ai 字节相同」。讨论 `#14609` 声称不相同，本环境没有拆包。
- 「`dsh --version` 在当前桌面不会弹出窗口」。官方 README 这样写；2026-11-29 的旧垫片事故方向相反。要本机验证。
- 「把 `baseURL` 写成 `https://magpie.ruan-cat.com` 或加上 `/v1` 就能成功」。两种拼法都还没对 pi-ai 发过请求。
- 「headless 可以直接当方案 B 的替代默认路由」。

## 6. 下一包的进入条件

下一包才允许改技能。四条都要有，缺一条就继续只改文档：

1. 用户书面认可本规格第 7 节的路由政策。
2. Windows 上 `where dsh`、`dsh --version` 和桌面 About 的三条原文记进 `handoff.md`。`dsh --version` 必须自己退出。
3. 同一次冒烟里，dsh headless 或 `pi -p` 至少一条对喜鹊返回退出码 0，stdout 能看出实际模型 id 是 `group/super`，并且密钥没有出现在仓库文件、命令行回显或 handoff 里。失败的 URL 拼法要记下来。
4. 冒烟使用的是原始 CLI。没有为了让它成功而先写 wrapper。

下一包的写集只允许：

- `ai-plugins/common-tools/skills/use-other-model/references/` 里一份新的参考，文件名在动手前写进当时的 plan。
- `SKILL.md` 的触发路由表加一行「用户点名 dsh headless 或 pi print」。不加默认字母，不改「没点名就走方案 B」。
- `metadata.version` 按技能行为变更递增。
- `README.md` 若路由表被它复述，只改那一处。
- `ai-plugins/skill-registry.json` 只通过 `ai-plugins/common-tools/skills/release-ai-plugins/scripts/` 里已有的生成脚本更新。
- 对应插件 CHANGELOG 与版本，按 `release-ai-plugins` 当时的规则，不在本规格里另造。

下一包仍然禁止：默认改走 dsh、把密钥写入技能、链接本目录、新增脚本、替换方案 B 的喜鹊地址。

## 7. 路由政策

用户没有点名 `dsh`、`deepseek-harness`、`pi` 时，继续方案 B。

用户点名之后，下一包的参考必须写清：

- 工作目录、任务文本、期望模型 id、权限模式、验收命令。
- 密钥只进当次进程环境。headless 不要假设桌面 Models 页面已经够用。
- dsh 用 `--json` 时，主代理核对退出码和 `final.reason.kind`。
- pi 用 `-p` 时，主代理核对 stdout 和实际 `--model`。
- 子代理产物是候选。主代理验收。一次失败后停止，不自动换另一条 CLI。
- 和 `git-commit` 同时使用时，沿用 2026-11-15 已写明的工作树冻结和验收义务，不在 dsh 参考里再写一套提交步骤。

## 8. 本包验收

- 四个文件都在 `docs/plan/2026-12-4-use-other-model-with-dsh/`。
- `git diff --name-only` 相对 `dev` 只出现这个目录。
- `use-other-model` 的 `SKILL.md` 无 diff，`metadata.version` 仍是 `0.13.0`。
- 报告含本环境命令的原始结果，含「未执行 dsh / pi / 喜鹊请求」。
- 报告不包含密钥、令牌、本机用户目录。
