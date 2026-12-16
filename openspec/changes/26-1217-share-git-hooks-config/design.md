# Git 钩子共享配置设计

## Context

### 取证范围与复查方法

2026-12-17 只读快照。下表逐仓读工作区根 `simple-git-hooks.mjs`、`lint-staged.config.*`、`commitlint.config.cjs`、`package.json` 和 `pnpm-workspace.yaml`，用 `git rev-parse --path-format=absolute --git-path hooks/<名称>` 读安装后的三种脚本，检查 `git config --get core.hooksPath`。HEAD 供定位，未断言工作区干净。版本列取根 `node_modules/{simple-git-hooks,lint-staged}/package.json`，不以声明范围替代。未运行消费仓配置、安装或提交。

全部 17 仓本机有 commitlint 可执行入口，根解析的 `@ruan-cat/commitlint-config` 均为 5.2.1。16 个消费仓精确声明，monorepo 用 `workspace:^`。15 个消费仓用 `skillScopes: true`，另两种见表。现有 pre-commit 和 commit-msg 文件均能读到对应命令，仅三仓另有 post-commit。不能据此断言各命令在所有系统可执行。

| 仓库与 HEAD                                      | hooks / staged 版本 | 根配置及必须复核的差异                                                                                                                                                      |
| ------------------------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| drill-docx · 98a3fab                             | 2.13.1 / 17.3.0     | mjs，普通 Prettier，试点首选                                                                                                                                                |
| 01s-08mes · 99cb725                              | 2.14.0 / 17.5.1     | mjs，普通 Prettier                                                                                                                                                          |
| 01s-09oa · 4c41ae3                               | 2.13.1 / 17.3.0     | mjs，与 08mes 两份配置分别逐字相同，实装版本不同                                                                                                                            |
| learn-openapi-template-with-cloudflare · 86c6aa7 | 2.14.0 / 17.6.3     | mjs，普通 Prettier                                                                                                                                                          |
| stars-list · 2a2076d                             | 2.13.1 / 16.4.0     | js，普通 Prettier，两个钩子用 npx                                                                                                                                           |
| shadcn-docs-nuxt-production-repro · 4fbb834      | 2.14.0 / 17.6.0     | mjs，Prettier 加 `--ignore-unknown`，消息路径有引号                                                                                                                         |
| gzpc-big-screen · dee9141                        | 2.13.1 / 16.4.0     | js，同样忽略未知格式。`scripts/prepare.mjs` 检查本地 bin 后安装，显式 hooksPath 指向本地 hooks，先确认管理权                                                                |
| resume · d6c3d5c                                 | 2.13.1 / 16.4.0     | js，扩展名白名单含 htm，commit-msg 用 npx                                                                                                                                   |
| eams-component-lib · a785002                     | 2.13.1 / 15.5.2     | js，白名单含 less，按裸文件名排除锁文件并用空格拼路径，绝对路径和空格需反例验证，commit-msg 用 npx                                                                          |
| notes · af1b108                                  | 2.14.0 / 16.4.0     | js，根为普通 Prettier，`docs/ruan-cat-notes/docs/front-end-engineering/code/lint-staged.config.js` 也可被发现，示例少了串行参数                                             |
| 01s-10wms · 0a8e5ed                              | 2.13.1 / 15.5.2     | mjs，普通 Prettier，`examples/{pure-admin-thin,vue-pure-admin}/.lintstagedrc` 另有规则，先辨别示例或有效子项目                                                              |
| learn-nitro-starter-with-vercel · 67c2ecb        | 2.13.1 / 16.4.0     | js，保留 `nitro prepare` 顺序和全仓 Markdown 的 Lychee 前置阻断                                                                                                             |
| hzx10 · 774ab8b                                  | 2.13.1 / 16.4.0     | js，明确只对 ts/vue/js/json/md/css 跑 `vp check --fix`，与 `vp fmt` 配套                                                                                                    |
| 01s-11comm · ac79de8c                            | 2.13.1 / 16.4.0     | js，双 npx。保留 `.agents/skills` 和 `apps/app/.claude/skills`。App 代码先 Oxlint 再 ESLint，其他 App 格式按类型分流，Markdown 与根文件走 Prettier，排除 Gitee 示例及二进制 |
| SmallAliceWeb · 1f25ac6                          | 2.13.1 / 16.4.0     | js，双 npx，核验 `ignore` 键是否真能排除锁文件，保留安全行尾修复                                                                                                            |
| 2026-6-30-common · 7ed73c1                       | 2.13.1 / 17.3.0     | mjs，密钥检查 → 链接检查 → 暂存格式化，消息路径有引号。带 `init-prettier:keep` 的人格同步生效，行尾样例仅是注释                                                             |
| monorepo · d081e16c                              | 2.14.0 / 16.4.0     | js，显式根配置避开技能模板。Registry、分发和本地根、严格校验、行尾修复及受保护安装均有效配置。与 common 同用 rumdl + Oxfmt                                                  |

普通 Prettier 指 `"*": "prettier --experimental-cli --write --no-parallel"`。消费仓 14 个消息路径缺引号，5 个 commit-msg 用 npx，3 个 pre-commit 用 npx。14 个直接 `prepare=simple-git-hooks`，Nitro 串联，gzpc 另包一层。各仓 workspace 均可见 `simple-git-hooks: false`，仍须按实际 pnpm 版本核验依赖脚本是否被阻止。禁用依赖 postinstall 不会自动保护根 prepare。

### 为什么会漂移

[技能 5.2.0](../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/SKILL.md) 要求 AI 逐文件合并并保留原有命令。[钩子模板](../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs) 默认只开 pre-commit，消息校验、严格级别、行尾修复靠条件选用。[两套暂存模板](../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/) 复制后独立演进。模板更正不更新已有仓，修改源配置也不刷新安装副本。这解释了差异如何留存，无法仅凭快照归因于某个 Agent。

[安装脚本](../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/scripts/install-simple-git-hooks.mjs) 识别指针文件并跳过，根 `prepare` 与 `init-git-hooks` 共用它。另有 [post-commit 验证器](../../../ai-plugins/common-tools/skills/init-prettier-git-hooks/scripts/verify-post-commit-hook.mjs)、[回归](../../../tests/init-prettier-git-hooks/) 和 [CI 路径过滤](../../../.github/workflows/ci.yaml)。直接把这些相对路径写入其他仓会形成安装副本依赖。现有 [技能范围规格](../../specs/skill-commit-scopes/spec.md) 已解决消息语义，公共包只负责把 Git 输入交给原校验器。

## Goals / Non-Goals

常规项目只选择现有格式化方案和提交策略，升级时不用再请模型重写命令。验收以相同输入的退出码、暂存 blob、未暂存内容和实际钩子为准。不改变编辑器、整仓格式化、PR 工作流、技能名解析或 CI 门禁。遵守 [过度设计复盘](../../../docs/incidents/2026-08-10-init-prettier-git-hooks-overengineering.md)，不做配置扫描迁移器、插件框架、仓库名映射或自动修复服务。

## Decisions

### 保留现成执行器，提取两个配置出口

| 路线                                                             | 维护成本和取舍                                                                                                                                                                                                |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 继续只发模板                                                     | 无新增依赖，适合不采用包的项目。但每次修复都要逐仓重放                                                                                                                                                        |
| [Lefthook 远端配置](https://lefthook.dev/configuration/remotes/) | 可直接共享与合并配置。要替换现有管理器、处理拉取和覆盖优先级，仍需证明暂存隔离等价                                                                                                                            |
| 扩充 commitlint-config                                           | 少一个包，但仅使用范围查询的项目也要跟随钩子发布，且格式化支持与消息解析版本互相牵制                                                                                                                          |
| **独立配置包 + 现有工具**                                        | 复用 [simple-git-hooks](https://github.com/toplenboren/simple-git-hooks) 安装、[lint-staged](https://github.com/lint-staged/lint-staged) 选文件及恢复。只维护预设和一个受控安装入口，代价是多一条精确版本依赖 |

建议普通 pnpm 项目选择已有普通 commitlint 与 Prettier 时使用以下两行，各置于对应文件。示例为拟议契约，当前没有发布此包。

```js
// simple-git-hooks.mjs
export { standard as default } from "@ruan-cat/git-hooks-config";

// lint-staged.config.mjs
export { prettier as default } from "@ruan-cat/git-hooks-config/lint-staged";
```

1. `standard` 固定本地 `pnpm exec lint-staged --config ./lint-staged.config.mjs` 和 `pnpm exec commitlint --edit "${1}"`。另导出仅暂存检查的 `stagedOnly` 与显式 `strict`。沿用项目警告级别，消息校验需已有有效配置、可解析的本地 CLI 和明确接入意愿。所有命令继承 `GIT_INDEX_FILE`。旧钩子未经批准不替换。
2. 既有 .js 根或合法子配置可通过同一包的小型构造函数指定根文件或保留发现模式，不为统一后缀重命名。默认显式根仅用于确认根独占的仓。[lint-staged 的发现规则](https://github.com/lint-staged/lint-staged#how-to-use-lint-staged-in-a-multi-package-monorepo) 选择最近配置，不逐层合并。先测模板目录、有效子包和普通路径，不能靠猜测强制根。
3. 暂存出口先支持普通 Prettier 和 `oxfmtWithRumdl`。前者保留一次串行参数，沿用项目既有插件及排除项。后者 Markdown 先 rumdl 再 Oxfmt，非 Markdown 仅 Oxfmt，匹配互斥。保留原生对象和数组，让 lint-staged 传路径，避免拼 shell 字符串。工具由消费仓直接声明，按实测声明兼容范围，不暗装全部格式化器。
4. **例外只放在发生差异的那一侧**。common 取共享暂存预设，保留整段前置链和受保护的后置键。hzx10、01s-11comm 只复用适用钩子，原暂存配置留本地。现存安全行尾命令可用独立可选导出，默认关闭。未验证的白名单、锁文件排除和未知文件策略先按旧行为测试，差异消失再删定制。需重复出现且证明同一语义才考虑新预设。禁止用全局开关收录每仓细节。
5. 维护技能在用户选用共享包后先核对声明、锁定、运行时与导出，再选两行或部分接入。保留精确 `init-prettier:keep` 注释、命令和键。危险无条件 restore 转入既有专项修复授权流程。模板路径继续服务未采用包的项目，以行为对照测试防止两套默认值分叉。当前技能禁止迁移运行时，后续只明确允许已选项目导入配置包和使用其安装入口，不放开批量改写。没有证据要求修改 Creator。

### 安装、升级和回退

- 选择 `configs-package/git-hooks-config`，遵循 [package-linter](../../../.agents/skills/package-linter/SKILL.md)。预设导入无副作用，包不设消费方写入型生命周期。安装 bin 直接可运行，不能要求先构建整个 workspace。只调用目标根已安装的 simple-git-hooks。技能原脚本继续支持未接入的环境，禁止复制脚本或依赖全局技能目录。保留已有 prepare 的其他步骤和先后顺序。
- 按 [Git hooks 文档](https://git-scm.com/docs/githooks) 确认实际 hooks 路径。首次写入先列出可能新增、覆盖、删除的钩子，核对旧版本预期及现场内容。未管理钩子以 `preserveUnused` 保护并验证，同名手工修改、管理器冲突、自定义路径、归属不明时停止。不能只靠文件头认领。未获准安装时连可能触发 prepare 的依赖更新也先隔离。linked worktree 默认跳过且明示未安装，bare 特例仅限既有单任务显式授权。见 [共享安装事故](../../../docs/incidents/2026-12-02-post-commit-worktree-shared-hooks.md)。
- 消费仓精确固定包版本，仓内使用 `workspace:^`。升级前保存旧包、锁文件、局部配置与实际钩子的差异依据，隔离重放新旧两版。仅暂存任务变更且安装脚本内容一致时不重装。命令变化先核对旧内容，再获准在主工作区安装一次并回读。第二轮相同输入不写文件。离线、CLI 缺失、版本不支持或现场改变均停止，报告到达的阶段。不得静默回退到 npx。
- 安装失败先冻结后续批次。只回退本次写入且仍与本次结果一致的文件，恢复原版本和锁文件，必要时恢复受管钩子及权限后复验。遇并发改动保留现场，不强制覆盖。临时证据放本次专用临时目录，完成后清理。用户文件、索引、其他 hooks 和 stash 均不作批量操作。

## Risks / Trade-offs

- **兼容性**。上述版本为实装样本，未证明所有组合兼容。先测 15/16/17 三个 lint-staged 主版本与两代 hooks 的实际配对，包括 Windows 空格、中文、重命名、未知类型、空集合、部分暂存及任务失败。未测组合标为待验，不用放宽 peer 范围掩盖。
- **提交后覆盖**。限制到本次提交的普通文件，先验证忽略 CR 后内容一致，写前重查索引和工作区，跳过变化、符号链接及不可判定项。仅行尾差异才按索引 blob 写回并刷新。提交后失败无法撤销提交，应提示实际状态。保留 lint-staged 默认备份及部分暂存保护，失败检查恢复结果，不能自动弹出未知备份。
- **发布和安装相互依赖**。先用打包产物在隔离项目验证无源码、无全局技能、无隐式提升环境。根仓现有安装路径暂留，防止引入首次安装依赖构建产物的循环。调整依赖或 CI 需单独核准。

## Migration Plan

1. 本 change 只在 monorepo 设计和后续验证配置包、技能入口和隔离样例。先完成 [tasks.md](tasks.md)，用同样的输入比较新旧命令、退出码、暂存区和工作区。真实迁移另行授权，首个不一致即暂停批次并按上节回退。
2. 首选 drill-docx 的普通路径，再试 stars-list 的旧命令和 js 后缀。二次安装无差异且合法、非法提交符合基线后，再看 08mes、09oa、OpenAPI。shadcn、resume、eams 需额外通过文件集合对照。
3. notes、10wms 先定嵌套配置归属，gzpc、Nitro 先验证安装或门禁顺序。hzx10、11comm、SmallAliceWeb、common、monorepo 最后逐一核验，仅复用等价部分。无等价路径时保留原配置并写明复查条件。发布按 [仓库流程](../../../docs/agent-maintenance.md#npm-包发版) 独立处理。

## Open Questions

首次发布前确定实测支持的最低工具版本及包版本号。各仓接入前再确认嵌套配置所有权、白名单是否属于产品约定，以及实际安装窗口。未决定时仅进行隔离验证，不默认改变现有行为。
