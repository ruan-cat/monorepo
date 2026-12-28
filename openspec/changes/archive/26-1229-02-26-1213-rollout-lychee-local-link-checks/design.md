# 存量项目推广设计

## Context

2026-12-28 只读快照。依据 `pr-ruancat-repo` 的 `references/target-repos.md` 核对本机 Git 根、公共目录、origin、根配置、脚本、已有 Workflow 和实际 pre-commit 文件。20 个登记项目中本机核实 18 个，另有 5 个未登记项目纳入本批。未运行钩子或离线扫描，文件存在不代表生效。

### 项目名册

下表均属 `ruan-cat`，括号为本机 Git 跟踪的 Markdown 数量，仅用于选样。本批共 23 个项目。按用户决定，11comm-app、mall-nuxt、yami-rpg-engine 和 yami-rpg-editor 不在本批范围内，不检查、不修改、不计入验收分母。实施时逐仓追加证据，保留本次快照。

| 批次       | 项目                                                                                                                                                               | 计划                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| 已有 2     | learn-nitro-starter-with-vercel (21)、common (1417)                                                                                                                | Nitro 本地和 CI 均为旧通配符。common 本地已用目录输入，改用 Git 清单，CI 仍旧。两仓现有 CI 单列，改动前确认 |
| 新增试点 2 | 12psi (1)、11comm (872)                                                                                                                                            | 分别验证极小仓和大文档仓                                                                                    |
| 常规新增 8 | 08mes (2)、09oa (4)、ai-chat-demo-by-meoo (13)、dfsw-assets-admin (27)、drill-docx (1)、hzx10 (19)、learn-openapi-template-with-cloudflare (1)、learn-openx-ui (3) | 保留 simple-git-hooks 原链                                                                                  |
| 文档较多 7 | 10wms (163)、eams-component-lib (138)、monorepo (961)、notes (801)、shadcn-docs-nuxt-production-repro (129)、SmallAliceWeb (290)、stars-list (237)                 | 大仓试点通过后分批复测覆盖、断链与耗时                                                                      |
| 特殊新增 4 | gzpc-big-screen (174)、resume (144)、qq-bot-task (71)、rm-monorepo (49)                                                                                            | 按下文逐项处理                                                                                              |

- rm-monorepo 已核实本地检出与同名 origin，登记路径已更正。common 和 qq-bot-task 在登记表停用，仅本批接入，保留登记表的停用标记。
- 本批登记表外的 5 个为 ai-chat-demo-by-meoo、drill-docx、learn-openapi-template-with-cloudflare、learn-openx-ui、shadcn-docs-nuxt-production-repro。实施前复核归属，不在本工件维护机器路径。
- 同一 Git 公共目录的任务检出不重复计数。SmallAliceWeb 内嵌的 drill-docx 与独立克隆同源，嵌套提交 `9350df4` 是独立克隆 `98a3fab` 的祖先，按独立克隆统计，不连带写嵌套副本。common 下无提交的临时测试仓不计。

## Goals / Non-Goals

交付对象是上述固定项目的本地工作树检查。新发现项目另批登记，不改变本批分母。保留既有管理器、密钥扫描、格式化、生命周期和后置钩子。禁止用扩大排除、绕过或覆盖项目配置换取通过。

## Decisions

1. **前置依赖。** 01 独立验收完成后核对实际采用的技能源提交、模板摘要及执行器版本。若经安装副本应用，还须核对加载版本。无法证明包含修复时暂停，不凭编号或规划校验启动。02 的全量接入策略仅约束本名册，不改 01 的技能默认条件。
2. **试点。** Nitro 保留 `nitro prepare`，12psi 验证唯一文档入选，11comm 分开记录枚举、离线检查及整钩子耗时。先做只读基线，再隔离验证，最后在允许的现场激活。试点发现通用回归时停止对应批次。
3. **特殊入口。** gzpc-big-screen 先核对显式 hooksPath 及共享范围。resume 有因离线失败不接入的旧决定，复测并确认例外解除后再启用。qq-bot-task 和 rm-monorepo 未发现可直接复用的提交入口，先确认可重装方式。
4. **逐仓证据。** 在 [清单](./tasks.md) 按项目追加当前提交、入口、Lychee 版本、来源差异及解释、离线错误、耗时、隔离正反例、现场执行结果、原配置恢复依据、CI 状态与下一步。遵循 01 的覆盖边界，正常草稿单列，受管漏扫不得忽略。预先保存可恢复的原配置，现场有其他写入冲突时不运行会改写内容的钩子。

## Risks / Trade-offs

本地状态使用已验证、待激活、阻塞、待核实四种互斥值。四项之和必须为 23。身份未确认计待核实，缺执行器或历史断链未解决计阻塞，仅隔离通过计待激活。已有链接 CI 单列已对齐、待处理或不适用。只在 23 个本地入口均验证且适用的迁移项均已对齐时宣布全量完成。待处理项目保留原因及恢复条件，其他独立仓可继续。
