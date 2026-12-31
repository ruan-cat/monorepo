# 任务清单

[交接入口](handoff.md) · [设计与执行约定](design.md) · [目标行为](specs/vercel-output-portability/spec.md)

本文件是唯一执行清单。当前等待审阅，所有实验和实现项保持未完成。路径以公共仓根为准。`evidence/` 的条目是本变更目录下的判定摘要，创建时用实际日期替换 `YY-MMDD`，先在本清单锁定具体文件名。完整证据在实验仓按 [设计第 6 节](design.md) 编写 Markdown 并提交，公共摘要回链到固定 SHA。实验仓操作单独核对其工作树和范围。

每批先读 [设计第 4 节](design.md)。启动后由 Dot 内部 Astra 承担重活，喜鹊等获准低成本模型分担检索和表格核对。仅收到回执不勾选。核实证据、分母、反例、可复跑命令及停止条件后更新状态。受阻或未测的必需场景保持未勾选。确认没有触发条件可结束对应调查，但不得据此宣布修复通过。

## 1. 试点批次 B0–B2

- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-pilot.md` - P1 在明确启动后核实 Dot、模型、云机配额、Git 权限和浏览器证据。运行合成的同名双版本、共享函数、纯静态与错误版本负控，记录 2 个复制版本 × 4 组 × 3 阶段的预期明细。错误版本仍通过或 A0 自身改写链接时先修探针。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-notes.md` - P2 在 P1 探针可信后分别记录 notes 故障版与恢复版的独立原件、A0–A3、两个直接导入者和真实路由。核对 24 个观测格每份输入各自齐全，解释与历史 12 条断链的差异。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-eams-nov.md` - P3 在 P2 隔离方法通过复核后先测 eams `c5529ec`。验证旧版工具、首次失败阶段和 Consumer 栈，比较可见、隐藏、恢复与 A3。原件先失败时记录证伪证据，不追加内联后重算本轮。

## 2. 历史归因 B2–B4

进入本组前确认试点已能辨别假阳性。若 P3 否定搬运假设，保留结果，后续各样本独立判断。应用配置、复制版本和框架升级不得在同一对照中改变。

- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-eams-history.md` - H1 重放 `d22d89a` 和 `1b7778f`，分别核验 entities 子路径与 VueUse 多版本。对照 11 月样本列出三份独立判决和未覆盖入口。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-lab.md` - H2 在实验仓复用 R53 的真实路径清单，再逐项复查 R22、R46、R52。输出原件追踪、构建校验和 Content 目标记录断言，核对返回 200 的空数据仍会被识别。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-alice.md` - H3 分栏记录 SmallAliceWeb 的旧 API 入口链接与文档站 `9c3a3ce` 前后数据。查明共享函数目标、真实路由、H3 版本、Popper 导出与内存峰值，禁止跨子包代判。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-platform.md` - H4 用可用的 Windows 隔离环境低成本核对 Junction、绝对链接、越界、缺目标与环。与 Linux 等价样本对照，分别记录 Node 22 历史兼容和 24、26 主矩阵，不能用模拟结果填补缺失平台。

## 3. 对照仓 B5

- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-nitro-controls.md` - C1 对照早期 Nitro + Vite 手工搬运与 learn-nitro-starter-with-vercel 原生预设。列出真实脚本、模拟步骤、路由及结果，标明有无链接和无法复现的条件。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-11comm.md` - C2 逐项验证 11comm 的 API、admin、app。记录只读 API 字段及两个静态应用的配置、资源和跨应用污染检查，不得互相覆盖输出。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-docus.md` - C3 验证 common 的 Docus 文章、索引、资源与搜索交互，区分预渲染失败、运行时缺包、交互卡顿及平台不适用项。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-decision.md` - C4 汇合八仓与公共工具的证据。逐样本标注支持、否定、缺条件或受阻，列出实际 Nuxt、Nitro、H3、Docus、shadcn 版本覆盖。核对四种策略的失败分母、体积和时间，再决定是否推荐改默认行为。

## 4. 公共工具 B6

只有证据支持具体改动并进入后续实施阶段才处理本组。若默认策略无解或会破坏既有行为，先修订设计及规格。每步在云端从 `packages/utils` 运行 `pnpm exec vitest run src/node-esm/scripts/move-vercel-output-to-root/index.test.ts`，先核实该提交的测试入口与版本。保留红测原始证据。

- [ ] [修改] `packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.test.ts` - T1 加入真实文件系统夹具、共享函数、两个版本、源消失与恢复、静态站、清理和预演场景。确保坏实现会失败，不能只断言复制参数。
- [ ] [修改] `packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.ts` - T2 依判决实现可移植的默认复制并保留显式解引用，复测嵌套实体、路径和异常输入。证明两版 Node 上均满足规格或明确阻塞，禁止忽略失败断言。
- [ ] [修改] `packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.md` - T3 按实测更新默认行为、显式解引用、版本边界、故障定位及撤回说明。用实际源码命令及构建后 CLI 核验文档示例、路径和错误结果。

## 5. 分环境验证与补丁复核 B7–B8

- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-environments.md` - V1 对候选构建逐仓列出 Local、Preview、Production 的提交、请求、正文与 Dot 浏览器截图。逐项检查贡献站两种查询、用户名、PR 结构及页面切换。生产未覆盖候选时不得宣告上线。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-retirement.md` - V2 在通过隔离的可用基线上，按条目分别验证 noExternal、inline、overrides 的保留、撤除和还原。检查导出、渲染、内存及版本，记录保留理由和待审批项，不直接删除消费仓配置。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-final-review.md` - V3 复核所有批次和规格场景映射。比较预期与实际样本、失败和未测数，记录回退演练及发布前阻塞。每个结论关联实验仓提交和可追溯证据，独立复验一组成功、一组失败和一个反例。

### 完成条件

任务完成取决于原始证据和对应判据，不能只看勾选数。范围内发现漏项时先按单文件粒度补到这里，行为与设计变化同步修订对应工件，再严格校验。实际发布、合并和归档分别决策。
