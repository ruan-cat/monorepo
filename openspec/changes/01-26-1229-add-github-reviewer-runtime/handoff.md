# GitHub Reviewer 实施交接

本页是三组 OpenSpec 的共同入口。交接从 monorepo 的 dev 开始，无需原对话、旧工作树或旧任务分支。目标为私有子包 `packages/github-reviewer`，包名 `@ruan-cat/github-reviewer`。工件交付时只有规划，尚无机器人实现、App 安装、真实模型调用或部署验证。最新完成度以各阶段任务勾选和验证记录为准。

## 接手路径

| 顺序 | 唯一任务源                                                             | 进入条件                                                                            | 通过条件                                                                                                                        |
| ---- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 01   | [运行基架](./tasks.md)                                                 | 新实施任务从含本组工件的 dev 基线开始                                               | R1–R4 通过，实际构建入口可加载 DO 和 Workflow，重启、重复投递、乱序均有证据                                                     |
| 02   | [审核与裁决](../02-26-1229-add-github-reviewer-pr-review/tasks.md)     | 核对 [01 记录](./agent-progress.md)                                                 | P1–P5 及前序回归通过，逐项核对评论、批准、要求修改及拒绝发布                                                                    |
| 03   | [讨论与初诊](../03-26-1229-add-github-reviewer-conversations/tasks.md) | 核对 [02 记录](../02-26-1229-add-github-reviewer-pr-review/agent-progress.md) 和 01 | C1–C4 与三阶段贯通样本通过，[03 记录](../03-26-1229-add-github-reviewer-conversations/agent-progress.md) 区分离线交付和线上验证 |

选择最早未通过的阶段。首次从 01 的 1.1–1.3 路由试点开始，先固定签名事件解包后的路由样本、预期工作键和跳过原因。若已启动实施，先定位实际实施分支和 HEAD，核对暂存、未提交差异与交接记录，避免在另一份检出重复开发。

在仓库根读取 AGENTS.md、openspec/config.yaml 和所选阶段的工件。以下命令以 01 为例，后续把变量换成当前目录名。

```powershell
$change = '01-26-1229-add-github-reviewer-runtime'
git status --short --branch
git rev-parse HEAD
openspec status --change $change --json
openspec instructions apply --change $change --json
rg --files -g agent-progress.md -g agent-findings.md
openspec validate $change --strict
```

按 proposal、design、规格、tasks 顺序读取，核对固定状态文件都归属具体变更后，读当前阶段的 agent-progress.md 和 agent-findings.md。CLI 的 ready 只表示工件齐备。前置阶段没有有效验收证据时，先补验证。

## 路线 C 的执行决定

默认从 [withastro/factory 固定提交](https://github.com/withastro/factory/tree/ebfb92002f4aa5fd5e54f58b0a7110f4bb13b16c) **成组复制实现及适用测试，保留内部结构，接通后再有限适配和裁剪**。允许大范围复用。优先保留上游函数、类型、文件边界、工作流步骤和测试夹具。目标路径是初始映射，遇到强关联模块可保留上游拆分并先补任务。无需重做选型，也不按复制行数验收。

- 先按 [01 移植清单](./design.md#迁移清单)、[02 映射](../02-26-1229-add-github-reviewer-pr-review/design.md#移植映射与步骤) 和 [03 边界](../03-26-1229-add-github-reviewer-conversations/design.md) 列出实际导入链，带入必要的本地依赖与适用测试。不得把上游账户、密钥、工作流自动发布设置或仓库专属权限带入。
- 必改处为 Nitro v3 HTTP 入口、Cloudflare 绑定、Octokit 安装身份、喜鹊模型渠道、中文输出和本仓触发策略。先隔离宿主差异，再裁掉本期禁用的代码写入、执行环境、Astro 专属角色和外部通知。上游可直接复用的模块优先原样保留，局部重写须解释具体冲突及替代验证。
- 从首个复制提交起同步维护包内 THIRD_PARTY_NOTICES.md。记录上游 SHA、原路径与符号、目标路径、原样复用或改编、调整原因、对应测试和许可。保留适用的 [Astro MIT](https://github.com/withastro/factory/blob/ebfb92002f4aa5fd5e54f58b0a7110f4bb13b16c/LICENSE) 和 [审核技能 MIT](https://github.com/withastro/factory/blob/ebfb92002f4aa5fd5e54f58b0a7110f4bb13b16c/skills/review/LICENSE) 全文。另查嵌套许可，归属不明先隔离相应文件。
- 每批在修改前固定上游输入、预期输出和批准差异。迁移后对照主路径和反例，记录保留、变更、裁剪、未覆盖四类结果。上游无法运行时标明使用了哪些固定测试或源码断言，不声称执行过上游。遗漏来源、无理由重写或无证据的行为差异均不得验收。

## 规划尚未封闭

当前方案能启动实施，尚未在本仓验证上游依赖能否直接打包、Nitro 命名类导出、喜鹊各模型协议与预算、GitHub 实际安装权限。各阶段 findings 指向需要证实的假设。实现中发现文件、依赖、测试或回滚步骤遗漏时，先在所属 tasks.md 补单文件任务，再实施。涉及行为先更新规格，涉及技术路径先修订设计，影响目标则同步提案。重新严格校验，记录原因、补入位置和验证结果。不得按运行结果降低原验收标准。

遵循 do-long-task 的 OpenSpec 模式，每次推进一个任务或可独立验收的检查点。每次结束覆盖更新当前进度，保留实际基线、任务号、验证摘要、阻塞、下一步及最近三处证据。去重更新发现，记录根因、证据、状态和后续动作。实现、验证和证据齐全且无未解决严重问题才能勾选。范围内正常推进，无需逐文件询问。中断或压缩后按同一入口恢复。

同类失败首次定位并修复，第二次换验证路径，第三次停止该项，写明已试方法、失败证据、影响和恢复条件。对外开通 App、部署、使用真实模型额度和向仓库写入，按实施时的授权范围执行。未获授权先完成离线部分，保留真实验收缺口。归档或移动时同步维护三组引用。
