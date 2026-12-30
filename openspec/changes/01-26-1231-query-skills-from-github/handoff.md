# 技能发布与 Router 解耦 · 系列交接

**当前只交付规划。** 五组的任务均未执行。用户在本次讨论中选定 `@octokit/graphql` 直读最新 dev，并要求尽量减少 HTTP 调用、保留个人发布习惯，避免把实验数字写成苛刻门槛。接手时先核对新指令，再决定是否启动实施。本文不授予推送目标分支、发布、部署或清理权限。

## 从哪里开始

在仓库根运行 `openspec list --json`，确认 root 是当前检出且以下五个名称可见。再运行 `git status -sb`、`git rev-parse HEAD` 以及 `openspec validate 01-26-1231-query-skills-from-github --strict`。若名称、路径或基线已变，定位现有工件和最新进度，勿重建。阅读顺序为本页、对应进度与风险、提案、规格、设计、任务。只有本组 tasks.md 是该组任务源。

### 01 让 Router 直接查询最新技能

[提案](proposal.md) · [规格](specs/skill-router-source/spec.md) · [设计](design.md) · [任务](tasks.md) · [进度](agent-progress.md) · [风险](agent-findings.md)

优先复现新增参考资料的事故，验证无登记文件时能列举、搜索、读取。同一提交对照后，在旧文件还存在时确认实际服务已切换。

### 02 从 Git 快照发现提交范围

[提案](../02-26-1231-discover-commit-scopes-from-source/proposal.md) · [规格](../02-26-1231-discover-commit-scopes-from-source/specs/skill-commit-scopes/spec.md) · [设计](../02-26-1231-discover-commit-scopes-from-source/design.md) · [任务](../02-26-1231-discover-commit-scopes-from-source/tasks.md) · [进度](../02-26-1231-discover-commit-scopes-from-source/agent-progress.md) · [风险](../02-26-1231-discover-commit-scopes-from-source/agent-findings.md)

与 01 可并行。先验证根目录发现模式和旧配置兼容，再接入仓库。单独走公共包的 Changeset、发布及产物验证，勿把插件发版当成 npm 发版。

### 03 从正式入口验证分发依赖

[提案](../03-26-1231-check-distributed-skill-sources/proposal.md) · [规格](../03-26-1231-check-distributed-skill-sources/specs/skill-dependency-integrity/spec.md) · [设计](../03-26-1231-check-distributed-skill-sources/design.md) · [任务](../03-26-1231-check-distributed-skill-sources/tasks.md) · [进度](../03-26-1231-check-distributed-skill-sources/agent-progress.md) · [风险](../03-26-1231-check-distributed-skill-sources/agent-findings.md)

可独立试点。用漏依赖和不完整输入确认严格度；切换前核对本地、中央巡检及实际 Creator 交付物。

### 04 从源码独立刷新 GitHub 技能目录

[提案](../04-26-1231-refresh-skill-catalog-from-source/proposal.md) · [规格](../04-26-1231-refresh-skill-catalog-from-source/specs/skill-catalog/spec.md) · [设计](../04-26-1231-refresh-skill-catalog-from-source/design.md) · [任务](../04-26-1231-refresh-skill-catalog-from-source/tasks.md) · [进度](../04-26-1231-refresh-skill-catalog-from-source/agent-progress.md) · [风险](../04-26-1231-refresh-skill-catalog-from-source/agent-findings.md)

可独立开发读取器。保留 GitHub 目录和独立补生成路径。04 与 05 共用的脚本先做兼容准备，再切换门禁。

### 05 退役 Registry 并保留一键发布

[提案](../05-26-1231-retire-skill-registry/proposal.md) · [规格](../05-26-1231-retire-skill-registry/specs/skill-release-delivery/spec.md) · [安装来源](../05-26-1231-retire-skill-registry/specs/agent-resources/spec.md) · [设计](../05-26-1231-retire-skill-registry/design.md) · [任务](../05-26-1231-retire-skill-registry/tasks.md) · [进度](../05-26-1231-retire-skill-registry/agent-progress.md) · [风险](../05-26-1231-retire-skill-registry/agent-findings.md)

最后落地。01 的实际服务、02 的包与根配置、03 的检查入口、04 的无 JSON 生成能力都具备证据后，再同步切换脚本、钩子、CI、指令和文件。先核查外部调用与必需检查。

## 顺序与恢复

- 编号给出建议审阅顺序。01～04 无需互相等待即可做各自试点。涉及相同锁文件、CI 或发布脚本时串行整合。若现行门禁要求生成物同步，切换前仍遵守；必要时将有依赖的切换合在同一受审快照内验证，不能跳过旧钩子。
- 切换前即使 01～04 的代码已完成，仍要确认真正使用的安装副本和线上读取方。缺发布或生产条件时只标记对应交付待证，继续其他本地工作。不能用本地模拟结果批准破坏性删除。
- 04 的“允许目录滞后”在 05 生效。目录自身检查仍要能报错，源文件无效仍阻断。05 的正式发布入口继续默认承担 Windows 与莱卡云安装、Magpie 检查与按需同步。用户曾选择只观察 CI 分类，随后质疑场景维护成本。本系列采用更轻的建议，保留回归，先去掉重复工作，不新建分类器或按业务猜测跳过测试。
- 涉及活跃的 `26-1227-migrate-commitlint-config-to-esm`、`26-1217-share-git-hooks-config` 和 `26-1228-redesign-creator-skill-check-distribution` 时只协调交界，不合并它们的目标。分别归档时复查跨目录反链，先迁移再删除。

## 已有证据和适用边界

对话中的实验基线为 [76e01f1b](https://github.com/ruan-cat/monorepo/commit/76e01f1b83ee74718fa208293b30ef35a843c575)。正式范围是 `ai-plugins/{common-tools,dev-skills,low-frequency-skill}/skills/<id>/SKILL.md`，三根分别有 24、7、8 份直接入口。合计 39 份正文 729,796 字节，含附件的 557 个文件共 4,601,748 字节。重新执行时按目标 SHA 的 Git 树独立枚举名称、路径及对象，不固定数量。

| 对照项目                                            | 当时结果                                                                             | 能支持的判断                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| 旧服务的模拟传输                                    | 未 pin 的 list、search、load 分别为 2、2、3 次                                       | 可减少预查和逐层请求                                 |
| Windows + Node，已有传递依赖 @octokit/graphql 8.2.2 | 两次完整查询各 1 次 HTTP、主要额度各 1 点，分别约 1.59、1.67 秒                      | 查询形式可行，尚无线上延迟或配额保证                 |
| 完整查询                                            | 响应 795,256 字节，全部 39 份正文与 Git 对象一致，额外 7 份同层文件共 32,450 字节    | 警惕未来大文件；只对外返回允许的结果                 |
| 按 ID 查询 pr-ruancat-repo                          | 1 次请求，2 个候选 NOT_FOUND，唯一命中校验通过                                       | HTTP 200 也须检查错误路径                            |
| 已知路径读取正文和 references                       | 1 次请求，6 项与 Git 树一致，含 pr-body.md                                           | 不固定 6 项，不推广到任意深度附件                    |
| 本地 Miniflare 回放                                 | 使用同一提交重建响应，39 项元数据一致，git-commit 搜索顺序一致                       | 非完整 Nitro 线上验证                                |
| 21.16.0～21.18.0 五次成功发布                       | dev 工作流创建至 main Release 更新结束中位 310 秒，五次均为 Windows 迁移任务最后结束 | 样本包括排队，不代表端到端时长，不能据此砍掉迁移覆盖 |

## 验收如何收口

1. **必须保护** 最新与固定版本语义、正常单请求路径、禁止静默漏项或越界、正确识别暂存归属、断链诊断、目录可补做及个人默认交付。用小夹具的正常与失败对照即可定位多数问题。把新增附件插入样本，检查 ID 集合及读回内容，避免两个实现一起漏扫却因数量相等过关。
2. **只作观测** 每次请求的具体额度、字节、时间、技能数量、构建体积与整次发版耗时。普通输入用模拟传输计数。对平台限制有证据时允许分批，必须保证同 SHA 和完整性。无须压测、固定在线样本量、承诺永不触发限流或追逐指定秒数。
3. **停止规则** 优先同一固定样本跑一次，成功即止。失败先读原文，提出能改变判断的新假设，再做一次最小对照。连续两轮无新证据时记录输入、现象、缺口及恢复条件，暂停该项。不得为通过而删掉断言，也不为观察性能反复发布。新增范围或需改变用户承诺时单独确认。
4. **重新质疑** 这些设计可能受当前规模、脚本和对话判断限制。接手者应先复核反例。若一份巨大的同层文件让单请求无法返回、旧客户端仍依赖 JSON 或新检查使断链降级，先修订相关假设和工件、严格校验，再按实际权限继续。
