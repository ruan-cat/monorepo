# 推广任务 · 先验收高频 Markdown 的 Ctrl+S

**2026-12-17 两仓调整已落地。** 先用真实高频路径验证一次保存能排版并落盘，再验证 CLI、暂存和 PR 共用同一套根配置。空格、空行和表格差异可以集中提交，不得以避免大 diff 为由跳过提示词。见 [两仓回执](repositories.md#2026-12-17-两仓复验)。其他仓库按实际决定逐仓推进。

第 2 至 5 节为单仓模板。新会话确认目标后，先在本清单内按仓库名逐组展开，替换为该仓实际相对路径，再按 [设计](design.md) 在对应仓库执行。第 6 节追加到每个实际批次。不可用一个仓库的勾选代表全部。无对应入口时说明原因并调整任务，不制造空文件。变更路径或范围后重新严格校验。

## 单仓执行与停止条件

从 [整体进度与决策](handoff.md#整体进度与决策) 确认授权后，处理一个仓库时该走哪条路径？

```mermaid
flowchart TD
    subgraph migrate["第 2 至 4 节 · 获准迁移的仓库"]
        sample["隔离样本对照"] --> config["接入工具并验证各入口"]
        config --> passed{"配置验收通过？"}
    end
    passed -->|"是"| allowed{"另获全量改写授权？"}
    passed -->|"否"| pause["暂停该仓并记录原因"]
    subgraph history["第 5 节 · 历史文件"]
        clean{"已协调且基线干净？"} -->|"是"| run["全量格式化并复验"]
        run --> valid{"保护和语义检查通过？"}
    end
    allowed -->|"是"| clean
    allowed -->|"否，保留存量"| record(["第 6 节 · 记录结果并解除协调"])
    clean -->|"否"| pause
    valid -->|"否"| pause
    valid -->|"是，按授权单独提交"| record
    pause --> record
```

发现并发写入、内容缺失、保存失败或检查不通过时，保留现场，按第 6 节交接。仅凭格式化耗时短、零诊断或文件未改动不能判为通过。

## 1. 两仓试点回访

- [x] 1.1 [修改] `handoff.md` - 记录高频提示词排版缺失和独立的写入失败，纠正旧验收标准。
- [x] 1.2 [修改] common 根 `.oxfmtrc.json` 和 `.rumdl.toml` - 恢复全部提示词分卷及历史 Markdown，删除编辑器专用分支。
- [x] 1.3 [修改] common 根 `package.json` 和锁文件 - 退役旧格式化依赖和配置，冻结安装后核对 CLI。
- [x] 1.4 [修改] 两仓 `.vscode/settings.json` - 对齐 Oxc、rumdl、`[prompt]` 和 `prettier.enable: false`，保持个人自动保存设置。
- [x] 1.5 [修改] monorepo `pnpm-workspace.yaml` - 定向提升 rumdl 平台包，核实两仓扩展加载的路径和 CLI 二进制一致。
- [x] 1.6 [验证] common `prompt/05.prompt.md` - 脱敏样本一次保存修正排版，连续十次修改并保存，逐次比较编辑器和磁盘。
- [x] 1.7 [提交] common 存量 - 先提交配置，再全量格式化、复查语义与幂等性，独立 `style` 提交。逐文件清单见回执。
- [ ] 1.8 [排查] common `prompt/05.prompt.md` - 若再出现 `UNKNOWN: unknown error, open`，采集同时间的文件操作、进程、系统返回码和保存方式，区分文件系统失败与编辑冲突。
- [ ] 1.9 [复核] `repositories.md` - 有推广决定后按当前登记表与 Git 实况复核名单。列清获准的配置、全量、提交和云端范围，核对已试点、未检出、停用及未授权项目没有误入。
- [x] 1.10 [复核] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/oxfmt.md` - 已补充根开发依赖、平台发现、冻结安装、例外依据和单独的 `style` 提交，防止把高频 Markdown 加回忽略清单。
- [x] 1.11 [复核] `ai-plugins/common-tools/skills/init-vscode/reference/workspace.md` - 已补充迁移分支的工作区 Prettier 退役、默认格式化器及 rumdl 项目二进制来源，保留未迁移项目的独立选择。

## 2. 获准首仓的隔离样本

- [ ] 2.1 [验证] `sample.md` - 在独立副本按真实路径复刻高频长文，包含 `*.prompt.md`、普通 Markdown 与历史文件。主动造出间距、标题和连续空行问题。一次 Ctrl+S 后逐个读盘，记录首存、十次增量的中位与最慢耗时，复测延迟自动保存后再按 Ctrl+S。
- [ ] 2.2 [验证] `SKILL.md` - 在临时目录验证 skill 语言模式，核对元数据、代码和状态注释无损，间距差异留样。
- [ ] 2.3 [验证] `repositories.md` - 记录目标仓的基线 SHA、实际入口、保护样本哈希和旧方案回退证据，未解决的冲突标为暂缓。

## 3. 单仓工具与工作区

- [ ] 3.1 [修改] `package.json` - 在根 devDependencies 声明 Oxfmt 和 rumdl，保留必要的非排版调用方，核对 format 顺序、已有检查及 prepare 副作用。
- [ ] 3.2 [修改] `pnpm-lock.yaml` - 用该仓包管理器生成并验证冻结安装，确认无无关升级，核对两个 CLI 实际版本。
- [ ] 3.3 [新增或合并] `.oxfmtrc.json` - 共用根配置，默认覆盖所有手写 Markdown，核对围栏与 JSONC 注释。默认使用 `"sortPackageJson": { "sortScripts": false }`，沿用唯一的 `format` 入口。用隔离样本验证 name 前移、scripts 与条件导出保序、普通 JSON 不重排及二次执行稳定。记录项目例外，存量按第 5 节处理。
- [ ] 3.4 [新增或合并] `.rumdl.toml` - 用 MD089 补间距，和 Oxfmt 同范围。只为有明确技术依据的例外验证不改写。
- [ ] 3.5 [核验] `prettier.config.mjs` - 迁移仍有效的规则，移除无调用方的旧配置、CLI 和插件，记录测试或生成器必须保留的依赖。
- [ ] 3.6 [核验] `.prettierignore` - 不继承旧工具的整类文档排除。核对锁文件、构建输出及确有字节契约的例外，退役不再使用的文件。
- [ ] 3.7 [修改] `.vscode/settings.json` - 显式设置 `prettier.enable: false` 和逐语言 Oxc，rumdl 仅显式修复一次。不改全局 `files.autoSave`。核对扩展实际路径、版本及 Ctrl+S 与 CLI 落盘结果。
- [ ] 3.8 [核验] `pnpm-workspace.yaml` - 使用 rumdl 的 pnpm 12 项目在 `publicHoistPattern` 中显式声明 `"@rumdl/cli-*"`，即使已有其他提升规则也要复核。对照 CLI 与扩展实际路径，回退到内置或系统 PATH 时不算通过。
- [ ] 3.9 [修改] `.vscode/extensions.json` - 核对推荐无重复且无关扩展保留，单独记录用户环境未激活的扩展。

## 4. 单仓提交、PR 和说明

- [ ] 4.1 [修改] `lint-staged.config.js` - 在真实入口合并互斥任务，隔离验证含空格中文路径、部分暂存、未参与文件和重复执行。
- [ ] 4.2 [核验] `simple-git-hooks.mjs` - 对照已安装钩子，验证失败仍阻断提交、既有提交后行为保留，不误用分发模板。
- [ ] 4.3 [修改] `.github/workflows/cloud-pr-prettier.yml` - 仅处理已有或批准新增的入口，核对触发、同仓限制、冻结安装、精确写回及无变化退出。外部脚本另列单文件任务。
- [ ] 4.4 [修改] `README.md` - 对照实际保存、CLI、钩子与回退方式，运行文档链接检查。
- [ ] 4.5 [复核] `AGENTS.md` - 查找旧工具和性能约束，只有证据充分才调整。其他活动入口逐文件补任务，保留历史记录。
- [ ] 4.6 [记录] `repositories.md` - 记录工具、工作流和说明的独立提交或未提交状态，附本地及获准的云端验收证据，区分未验证与不适用。

## 5. 单仓历史格式化（单独获准才执行）

- [ ] 5.1 [记录] `repositories.md` - 核实协调回执、干净工作区、暂存区、未跟踪文件、分支与配置基线 SHA，预检差异清单。任一项不符则停。
- [ ] 5.2 [复核] `tasks.md` - 按预检结果在对应目标的任务清单补足实际文件或可审阅的逐文件清单，复核生成物、锁文件和原文保护，确定纯格式提交边界。
- [ ] 5.3 [验证] `repositories.md` - 按设计第 5 节在目标根运行一次全量命令。记录文件数、diff 检查、保护哈希、语义、链接、项目测试与重复执行结果。异常立即停止扩批。
- [ ] 5.4 [记录] `repositories.md` - 零差异不建空提交。将大批量换行、空格、缩进和表格调整集中为一个 `style` 提交，严禁混入配置或业务变更。核对逐文件范围、回退点和实际远端状态。

## 6. 每批结束与交接

- [ ] 6.1 [复核] `repositories.md` - 每仓逐项记录通过、待验、暂缓或已回退，核对临时目录、测试 PR、分支和解除协调结果。失败或中断也要执行清理与交接。
- [ ] 6.2 [修改] `handoff.md` - 写明已验仓库、未完成范围、最新 SHA 和下次起点。根据用户决定与实际证据决定是否继续，未获批准的仓库保持原状。
