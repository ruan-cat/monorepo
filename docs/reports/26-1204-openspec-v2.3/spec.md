# 升级 OpenSpec 相关技能

## 目标

把 monorepo 里仍按 OpenSpec 1.x `/opsx:*` 教人干活的技能，改成跟 CLI 2.3.0 一致。官方路由负责工作流。自有技能只保留本仓库的补充规则。本仓库不再保留 `.agents/skills/openspec-*`。

## 范围

分发技能：

- `ai-plugins/dev-skills/skills/openspec` 改为 `ai-plugins/dev-skills/skills/use-openspec`，去掉 `/opsx:*`。
- `ai-plugins/common-tools/skills/do-long-task` 去掉 `/opsx:verify`。工作流读官方路由 `openspec`，补充规则读 `use-openspec`。

本仓库局部技能，四份都要从 `.agents/skills/` 删除：

- `openspec-new-change`
- `openspec-ff-change`
- `openspec-apply-change`
- `openspec-archive-change`

根 `AGENTS.md` 改为使用本机全局 `openspec`，技能表不再点名这四个技能，并删掉「上面四个 OpenSpec 工作流技能除外」。

## 非目标

- 不把 `agent-progress.md`、`agent-findings.md` 做成自定义 schema。
- 不改 `openspec/config.yaml`。
- 不跑无交互的 `openspec update`。
- 作废：曾把另外 6 个仓库写成这次不改。原因：用户随后要求继续，这 6 个仓库和后扫到的局部副本已经处理。仍不改这些仓库的 `CLAUDE.md`、`GEMINI.md`、`skills-lock.json`。
- 不把未提交的工作树说成已经在某个 git 提交里。

## 验收

- `ai-plugins/dev-skills/skills` 与 `ai-plugins/dev-skills/README.md` 不再把 `/opsx:*` 当成现行命令。历史 CHANGELOG 除外。
- `use-openspec` 的 `name` 是 `use-openspec`，版本 `1.5.0`。
- `do-long-task` 版本是 `1.6.0`，验证命令是 `openspec validate <change> --strict`。
- 本仓库 `.agents/skills` 没有 `openspec-*`。根 `AGENTS.md` 不再点名这四个技能，也不再写「四个 OpenSpec 工作流技能除外」。
