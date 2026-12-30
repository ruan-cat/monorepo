---
date: "2026-12-26"
status: resolved
tags: ["CI", "skill-registry.json", "skills-catalog.md", "pre-commit"]
related_skills: ["use-memorix", "ruancat-skill-creator", "release-ai-plugins"]
---

# 2026-12-26 单款技能升版漏同步注册表和目录导致 CI 连续失败

## 症状

`use-memorix` 升至 4.4.0 后，后续提交即使只改其他包，触发相同的版本一致性测试也会失败。排查时先看 [失败任务](https://github.com/ruan-cat/monorepo/actions/runs/51963404416) 中第一个失败的断言，再沿技能名回查版本变更，避免修改无关包。

## 误导信号与首条可信线索

技能自身 64 项测试通过，只覆盖技能行为。真正定位问题的是 `tests/release-ai-plugins/version-coherence.test.ts` 的断言。

```log
registry skill versions match SKILL.md frontmatter
ai-plugins/common-tools/skills/use-memorix/SKILL.md: expected '4.4.0' to be '4.3.0'
```

回看 `7930caa8`，技能入口已是 4.4.0，[注册表](https://github.com/ruan-cat/monorepo/blob/7930caa8f0c4a1d50ad5f85b24554a5e79789198/ai-plugins/skill-registry.json) 和 [技能目录](../../ai-plugins/docs/skills-catalog.md) 中该条仍为 4.3.0。断言直接证明注册表漂移，目录遗漏由文件比对确认。

## 根因

维护时把单款技能目录当成完整交付范围，漏跑仓库的分发一致性检查。注册表从技能入口生成，目录又读取注册表和技能依赖。只更新源码会让旧清单随分支继续传播。Creator 的语义复核会忽略纯版本差异，原有本地提交钩子只做格式化，无法在推送前发现遗漏。

## 有效修复

在仓库根先运行下方命令。它先查注册表，再查目录，退出码非零时按报错定位过期环节。

```sh
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check
```

1. 确认源码版本正确，核对其他会话的未提交差异。按照 [生成顺序](../agent-maintenance.md#技能分发与市场) 从过期环节开始，先生成并校验注册表，再生成并校验目录。不要手改产物或回退正确的源码版本来消除断言。
2. 获准提交时，用 `git diff --cached` 确认目标源码和对应生成差异在同一提交，运行 `node scripts/check-staged-skills.mjs` 复验。若工作区检查通过而暂存检查失败，先排查漏暂存、部分暂存和本次提交实际使用的索引。

## 复验实证

- 修复批次将源码和两份清单对齐至 4.5.0。提交 `5a89cbf8` 的 [CI](https://github.com/ruan-cat/monorepo/actions/runs/51963919475) 和 [注册表检查](https://github.com/ruan-cat/monorepo/actions/runs/51963919461) 均通过。
- Creator 1.4.0 升至 1.4.1 时复现两种遗漏。仅改入口先报注册表过期，仅更新注册表后报目录第 72 行不一致，补齐后 38 款技能通过校验。这个数量和行号仅适用于当时的快照。
- [真实 Git 回归](../../tests/release-ai-plugins/skill-catalog.test.ts) 验证了工作区正确但漏暂存仍被拒绝，暂存内容一致时保留后续未暂存编辑，单独提交无关文件可通过。防护提交 `3a3a6601` 的 [CI](https://github.com/ruan-cat/monorepo/actions/runs/51966620769) 和 [分发检查](https://github.com/ruan-cat/monorepo/actions/runs/51966620805) 均通过。

## 后续约束

| 防护层                                                                            | 责任与边界                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. [Creator](../../ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md) | 单款维护先识别目录外的派生产物。正文变化且清单一致时无需重写。                                                                                                                                                                                                                              |
| 2. [仓库指令](../../AGENTS.md)                                                    | 单款维护、纯升版和暂不发版都要检查分发一致性。失败时停止交付。                                                                                                                                                                                                                              |
| 3. 自动化测试与远端 CI                                                            | [版本测试](../../tests/release-ai-plugins/version-coherence.test.ts) 和 [分发工作流](https://github.com/ruan-cat/monorepo/blob/7930caa8f0c4a1d50ad5f85b24554a5e79789198/.github/workflows/ai-plugins-skill-registry-check.yml) 核对版本、生成结果和回归，覆盖本地钩子未安装或被跳过的情况。 |
| 4. [本地提交门禁](../../scripts/check-staged-skills.mjs)                          | 格式化后从当前 Git 索引提取实际待提交内容。分发入口、清单或相关生成器变更才触发，失败拒绝提交，不替用户写回或暂存。                                                                                                                                                                         |

新环境先按 [钩子安装与核验说明](../agent-maintenance.md#构建边界与-git-钩子) 确认本地钩子已生效。共享工作区只处理本次差异，遇到同一条目并发修改时保留现场。
