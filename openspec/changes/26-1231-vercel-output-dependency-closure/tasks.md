# 任务清单

[交接入口](handoff.md) · [设计与执行约定](design.md) · [目标行为](specs/vercel-output-portability/spec.md)

本文件是唯一执行清单。当前批次见 [执行快照](agent-progress.md)。路径以公共仓根为准。`evidence/` 的条目是本变更目录下的判定摘要，创建时用实际日期替换 `YY-MMDD`，先在本清单锁定具体文件名。完整证据在实验仓按 [设计第 6 节](design.md) 编写 Markdown 并提交，公共摘要回链到固定 SHA。实验仓操作单独核对其工作树和范围。

每批先读 [设计第 4 节](design.md)。启动后由 Dot 内部 Astra 承担重活，喜鹊等获准低成本模型分担检索和表格核对。仅收到回执不勾选。核实证据、分母、反例、可复跑命令及停止条件后更新状态。受阻或未测的必需场景保持未勾选。确认没有触发条件可结束对应调查，但不得据此宣布修复通过。

### 如何判定一个调查项完成

每项先在实验仓落实对应轮次的 Markdown 证据，再将结论摘要与固定提交链接回填指定文件。区分“调查已有结论”和“修复满足规格”。若确证原件先失败，记录首错、独立复核与为何无需再跑复制，可以结束此项归因调查，不能记作复制策略通过。若只是缺权限、历史包或平台，保留未勾选和恢复条件。

| 交接点            | 何时允许继续                                                                   | 何时需要退回                                                       |
| ----------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| P1 → P2           | 身份、隔离边界和恢复步骤均可复核，故意放错的版本会被识别                       | 只检查文件数量、顶层解析或进程退出码                               |
| P2 → P3           | 故障输入与恢复输入已分栏，探针能分清运行时错误和检查器主动拒绝                 | 三阶段运行时混用、源目录还可通过绝对位置访问或恢复失败             |
| P3 → H1–H4、C1–C3 | 已对 11 月最后一轮给出有依据的结论。其他样本可分工采集，各自持有独立输出       | 一台主机上同时跑高内存构建，或把某仓结论直接复制给其他仓           |
| C4 → T1–T3        | 按支持范围提交决策，明确哪个样本能作为回归测试；只有后续明确进入实现才能动代码 | 仍只有参数推断，或候选改变现有用户行为但尚未评估兼容性             |
| T3 → V1–V3        | 记录可核对的候选分发物，再走环境验证。可提前准备隔离证据                       | 线上仍是旧包、部署与候选无法绑定时，保留环境缺口，不得借此触发发布 |

## 1. 试点批次 B0–B2

- [x] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/26-1231-pilot.md` - P1 在明确启动后先核实 Dot、内部 Astra、喜鹊等模型、云机预算、Git 和浏览器能力。按设计 3.3 逐夹具列出观测位置，先证明错误版本和越界可被检出，再做规模扩展。
- [x] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/26-1231-notes.md` - P2 用故障版和恢复版各自冻结的原件重放 A0–A3。按设计 2.1 核实旧版两条边和新版实际可达性，按 3.1 将自然加载与独立合规分列。固定一个探测运行时，两份输入共 48 个观察位置，另列不适用和复用数。
- [x] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/26-1231-eams-nov.md` - P3 从 eams `c5529ec` 的最后一轮 Popper 入手。保留既有九项内联和 `^build`，核实逻辑请求、别名身份与命名导出。按设计 2.2 截取原件，旧版 A2 不适用。原件先失败时记录证伪证据，不将结论外推给 ufo 或 hookable。

## 2. 历史归因 B2–B4

进入本组前确认试点已能辨别假阳性。若 P3 否定搬运假设，保留结果，后续各样本独立判断。应用配置、复制版本和框架升级不得在同一对照中改变。

- [x] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/26-1231-eams-history.md` - H1 重放 `d22d89a` 和 `1b7778f`。核对 8 月实际部署与文档提交的差异、组件库构建顺序和 entities 子路径，再复核 4 月的源码别名、Windows 追踪开关与 VueUse 版本。三轮历史分别下结论。
- [x] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/27-0101-lab.md` - H2 按设计 2.3 复用 R53 的采集方法，再复查 R22、R46、R52。区分 standalone 和 Vercel 输出，分别验证绝对导入、预渲染首错、存储键和真实内容。按 5.1 交叉验证正例与真实 404。
- [x] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/27-0102-alice.md` - H3 以 `0f3f719` 和 `0509a6f` 区分工具升级与开关变化，旧 API 核对共享实现和只读查询。另按文档站 `9c3a3ce` 前后复查 H3、Popper 与内存，分别注明是否真正运行过搬运。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-platform.md` - H4 用可用的 Windows 隔离环境低成本核对 Junction、绝对链接、越界、缺目标与环。与 Linux 等价样本对照，分别记录 Node 22 历史兼容和 24、26 主矩阵，不能用模拟结果填补缺失平台。

## 3. 对照仓 B5

- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-nitro-controls.md` - C1 对照早期 Nitro + Vite 手工搬运与 learn-nitro-starter-with-vercel 原生预设。列出真实脚本、模拟步骤、路由及结果，标明有无链接和无法复现的条件。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-11comm.md` - C2 逐项验证 11comm 的 API、admin、app。记录只读 API 字段及两个静态应用的配置、资源和跨应用污染检查，不得互相覆盖输出。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-docus.md` - C3 验证 common 的 Docus 文章、索引、资源与搜索交互，区分预渲染失败、运行时缺包、交互卡顿及平台不适用项。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-decision.md` - C4 汇合八仓与公共工具的证据。逐样本标注支持、否定、缺条件或受阻，列出实际 Nuxt、Nitro、H3、Docus、shadcn 版本覆盖。核对四种策略的失败分母、体积和时间，再决定是否推荐改默认行为。

## 4. 公共工具 B6

只有证据支持具体改动并进入后续实施阶段才处理本组。若默认策略无解或会破坏既有行为，先修订设计及规格。每步在云端从 `packages/utils` 运行 `pnpm exec vitest run src/node-esm/scripts/move-vercel-output-to-root/index.test.ts`，先核实该提交的测试入口与版本。保留红测原始证据。

- [ ] [修改] `packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.test.ts` - T1 在已有实体检查上补齐规格的默认、解引用及路径三类场景。先用旧版重现内部链接回指与错误版本假绿，保留跨顶层条目、二次平移、别名导出和嵌套实体回归。
- [ ] [修改] `packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.ts` - T2 依判决实现可移植的默认复制并保留显式解引用，复测嵌套实体、路径和异常输入。证明两版 Node 上均满足规格或明确阻塞，禁止忽略失败断言。
- [ ] [修改] `packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.md` - T3 按实测更新默认行为、显式解引用、版本边界、故障定位及撤回说明。用实际源码命令及构建后 CLI 核验文档示例、路径和错误结果。

## 5. 分环境验证与补丁复核 B7–B8

- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-environments.md` - V1 对候选构建逐仓列出 Local、Preview、Production 的提交、请求、正文与 Dot 浏览器截图。逐项检查贡献站两种查询、用户名、PR 结构及页面切换。生产未覆盖候选时不得宣告上线。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-retirement.md` - V2 在隔离副本中按设计 6.1 的四个条件逐条比较 noExternal、inline、overrides。记录版本图、页面、资源与还原对照，按条给出保留、可申请退役或待补证的判断，不改消费仓正式配置。
- [ ] [新增] `openspec/changes/26-1231-vercel-output-dependency-closure/evidence/YY-MMDD-final-review.md` - V3 复核所有批次和规格场景映射。比较预期与实际样本、失败和未测数，记录回退演练及发布前阻塞。每个结论关联实验仓提交和可追溯证据，独立复验一组成功、一组失败和一个反例。

### 规格与证据的对应关系

| 行为                                                 | 最早发现问题的任务 | 最终不能省略的证据                                                             |
| ---------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------ |
| 内部相对引用、多版本、别名、伪成功、跨条目和共享函数 | P1、P2、P3、H3     | T1 的错误版本及已知坏例，T2 的干净环境真实导入与目标落点，V1 的业务结果        |
| 普通静态文件、目录选择、清理与预演                   | C2                 | T1、T2 比较前后清单与兄弟哨兵。缺源、非目录都应在清理目标前报错                |
| 显式解引用                                           | P1、H3、H4         | T1、T2 验证目录及嵌套文件的实际类型，T3 验证分发入口。仅 CLI 参数正确不能签收  |
| 补丁退役及历史归因                                   | H1–H4、C1–C4       | V2 的单项撤销与恢复记录，V3 的反例复核。作为研究结论交付，不改变本期消费仓行为 |

### 完成条件

任务完成取决于原始证据和对应判据，不能只看勾选数。范围内发现漏项时先按单文件粒度补到这里，行为与设计变化同步修订对应工件，再严格校验。实际发布、合并和归档分别决策。
