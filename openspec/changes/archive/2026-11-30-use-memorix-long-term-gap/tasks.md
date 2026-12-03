# 任务清单：补齐 use-memorix long-term 域知识空白（2026-11-30）

> 接手对象：独立 agent。前置：先读同目录 `proposal.md`（Why、三项有责问题、非目标）与
> `design.md`（三处摩擦根因、v1.10.5 命令合同、生命周期判读表、已知 CLI 坑、逐文件改动设计）。
> 本清单只改 `ai-plugins/common-tools/skills/use-memorix/` 下的技能文档，不改 memorix CLI、
> hooks、黄金集、embedding 配置。每条任务给出可验证的完成判据。全部未勾选，逐项推进。

同批还有 `2026-12-03-use-memorix-cjk-retrieval-correction`。技能版本分开：本变更独占 `4.0.5`（`SKILL.md` 与 `skill-registry.json` 的 use-memorix 同号）。CJK 变更在此之后写成 `4.0.6`，不回写成 `4.0.5`。插件主版本按 `ada8f431` 从 `14.5.7` 到 `14.5.8`，与技能补丁号不是同一个数。

## 1. 动手前核对（防版本漂移）

- [x] 1.1 核对 CLI 版本与 design.md 记录一致。验证：`memorix --version` 输出 `1.10.5`。若不同，先按当前 `--help` 重跑 design.md §2 每条命令，把差异回填 design.md 再继续，不得照抄旧合同。
- [x] 1.2 核对技能源码位置与版本。验证：`ai-plugins/common-tools/skills/use-memorix/SKILL.md` 的 `metadata.version` 为 `4.0.4`，且与 `~/.agents/skills/use-memorix/SKILL.md` 安装版一致。
- [x] 1.3 复现「search 搜不到 long-term」这一核心事实，拿到第一手证据。验证：`memorix search --cwd <任意git根> --query "magpie 路由组排序准则" --json` 返回条目 id 全为整数（observation 表）；`memorix memory long-term list --all --json` 里存在 uuid `221d28ae-…`（state=approved）。两组输出均存档到 `.local/`（gitignored）备查，不入 tracked。

## 2. 新建 `references/long-term.md`（核心交付）

- [x] 2.1 按 design.md §1.2 写「两表分离」节：`search` 只覆盖 observation 表、long-term 只能 `list --all --json` 读回、无 search 子命令。验证：文件中可 grep 到「不要把 long-term 的 search 零命中当成检索失效进黄金集」这句话。
- [x] 2.2 按 design.md §1.3 写「生命周期」节：`add` → 自动 `qualified`（probationary / freshness unknown，已可跨项目）→ 显式 `approve` → `approved`（include / verified / current）；附 governance 判读表（四种输出各对应什么动作）。验证：判读表四行齐全，且明确写了「`omitted: token-budget` 是预算挤出不是失效，approve 后仍可能被挤出，不处理」。
- [x] 2.3 按 design.md §2 写「命令合同」节：`long-term add`（kind / scope / portability / title / text / tags / applicability）+ `list --all --json` 返回结构（`memories[].memory`，字段名是 `state` 不是 `status`）+ `approve --id --reason --json` + `identity status` 前置。验证：每条命令旁标注「2026-11-30 v1.10.5 实测」。
- [x] 2.4 按 design.md §1.4 写「已知坑」节：`--tags` 不落库、`--scope user` 需 identity、顶层无 `long-term` 子命令、Windows 下 Python `-I` spawn 不到 `.cmd` 垫片须 shell 落盘再读、Git Bash 内联多行 `python -c` 被吞。验证：五条坑全部可 grep 到。
- [x] 2.5 文风与既有 reference 一致。验证：全文以表格 + 短句为主，无超过 6 行的连续段落；`pnpm exec prettier --check` 通过。

## 3. 改 `SKILL.md`（六处，按 design.md §3.1）

- [x] 3.1 触发路由表加「用户明确要求全局 / 跨项目记忆 → long-term」。验证：`grep -n "long-term" SKILL.md` 在「触发路由」节命中。
- [x] 3.2 七域渐进路由表加 long-term 行，指向 `references/long-term.md`。验证：七域表变八行。
- [x] 3.3 **保留**第 20 行「一律路由官方」原句不动，在它后面补一句说明官方 `memorix-memory` 当前不含 long-term 内容（2026-11-30 实测 v1.10.5），`references/long-term.md` 为自包含兜底。验证：原句「`long-term`、`team`、`orchestration`、`transfer` 一律路由官方」仍在；新增说明紧随其后。**这是用户明确裁决：保留路由 + 补内容，双轨，不替换。**
- [x] 3.4 第 37 行收尾段加限定：observation 用 `search`；long-term 不走 search，改 `long-term list` 读回 + `context --brief-json` 看 `governance.decisions`。验证：收尾段可 grep 到「long-term 不走 search」。
- [x] 3.5 全局安全门表加 `long-term add / approve` → 写前确认。验证：安全门表可 grep 到 `long-term approve`。
- [x] 3.6 Resource Index 加 `references/long-term.md`；`metadata.version` 改 `4.0.5`。验证：`grep -n "references/long-term.md" SKILL.md` ≥ 3 处（路由表 / 收尾段 / Resource Index）；`grep version SKILL.md` 为 `4.0.5`。

## 4. 改 `references/memory-operations.md`

- [x] 4.1 「失败分支」表加一行：long-term 写入后 `search` 零命中 → 两表分离，结构上必然 → 不要走黄金集，改 `long-term list` 读回。验证：失败分支表可 grep 到「两表分离」。

## 5. 版本与发布元数据（照 ada8f431 先例）

- [x] 5.1 `ai-plugins/common-tools/CHANGELOG.md` 加 4.0.5 条目，写在 `## [14.5.8] - 2026-12-03`。写清三项改动（路由兜底 / 假失效修正 / 生命周期）+ 保留官方路由的双轨决策。CJK 的 `4.0.6` 不写进这一节。验证：条目存在且与 proposal.md 三项一一对应。
- [x] 5.2 按 `git show --stat ada8f431` 的文件集合同步版本号：九个 `plugin.json`、两份 marketplace、三份 CHANGELOG，以及 `skill-registry.json` 里 use-memorix 的 `4.0.5`。插件号是 `14.5.8`。验证：`git diff --stat` 的文件集合 ⊆ ada8f431 的集合 + 本 change 目录 + `references/long-term.md` + `references/memory-operations.md`，且不含 CJK 变更的 `retrieval-and-golden-set.md`。
- [x] 5.3 提交信息照先例：`📢 publish(common-tools): 发布 use-memorix 4.0.5`，body 写三项改动一句话各一条。验证：`git log -1 --format=%B` 可读，emoji `📢` 来自 `commit-types.ts` 的 `publish`。

## 6. 约束（贯穿全程）

- [x] 6.1 不删「路由官方」句子、不改写 `memorix-memory` 官方技能文件。验证：`git diff` 中 `ai-plugins/common-tools/skills/memorix-memory/` 无任何改动。
- [x] 6.2 不修 `--tags` 不落库（CLI bug，另案），只在 long-term.md 记一笔。验证：全程无 memorix CLI 相关改动。
- [x] 6.3 不动 `memorix-cli-global-memory-usage` 这条过时记忆（它写「全局 = `long-term add user+portable`」，已过时）。**接手 agent 可自行决定是否另案 resolve，但不在本 change 范围**。验证：本 change 全程未调用 `memorix memory resolve`。
- [x] 6.4 不在本 change 里执行 `skills add` 同步到 6 个 agent 目标——那是用户硬通道。验证：全程未运行 `skills add`。
- [x] 6.5 不放宽 context brief 的 180 token 预算（配置修改，另案）。验证：全程未改 memorix 配置文件。
- [x] 6.6 全程无凭据入库。验证：`git diff` 中无 token / key / 连接串密码，用户主目录写作 `~`。
