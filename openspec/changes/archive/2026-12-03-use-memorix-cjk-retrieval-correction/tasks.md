## 1. 试点

- [x] 1.1 [修改] `ai-plugins/common-tools/skills/use-memorix/references/retrieval-and-golden-set.md` - 按 `design.md` 决策 1 和 2 改「用户级检索策略」与判定顺序。保留「展示段落、确认后再写」。写明 `--quality fast` 是 `fulltext (fast profile)` 对照，不是第三个 `cjk` 取值。写明 `cjk=vector` 在 CJK 占比大于 0.3 时用 Lance 近邻序、分数 `1/(1+名次)`，词法分不参加这次排序。写明项目级 `cjk=hybrid` 只用于默认 `mode=vector` 且 fast 已以 title 命中的情况。写明 CJK 占比不超过 0.3 时走 `ascii`，#6492 这种已经是 hybrid 的句子再改 `cjk` 没有抓手。写明 common 21 句进程级 hybrid 的提示卡名次没有升降，禁止据此改用户级配置。验证：文件中能搜到 `fulltext (fast profile)`、`1/(1+名次)`、`#6492`、`不要改用户级`。

## 2. 主体

- [x] 2.1 [修改] `ai-plugins/common-tools/skills/use-memorix/SKILL.md` - 只改收尾段里 observation 的检索句子。标题原词检索在零候选或 fuzzy-only 之前，先做同一句 `--quality fast`。fast 已有 title 时不写「数据缺失」黄金集草案。两档都漏才进入 reference 的收尾漏检。若 `2026-11-30-use-memorix-long-term-gap` 已经写上 long-term 不走 search，保留那些句子。验证：收尾段能搜到 `--quality fast`；若文件里已有「long-term」，该词仍在。
- [x] 2.2 [修改] `ai-plugins/common-tools/skills/use-memorix/SKILL.md` - 同批的 long-term 变更已把 `metadata.version` 写成 `4.0.5`。本变更写成 `4.0.6`，`skill-registry.json` 的 use-memorix 同号。不写回 `4.0.5`。验证：frontmatter 的 version 比动手前的值高一个补丁，其他 frontmatter 字段不变。
- [x] 2.3 [修改] `ai-plugins/common-tools/CHANGELOG.md` - 在 `## [Unreleased]` 的 `### Changed` 下追加一条，写 use-memorix 的旧版本到新版本，以及检索诊断增加 fast 对照、项目级 hybrid 不外推到用户级配置。不改 `plugin.json`，不改 marketplace。验证：Unreleased 的 Changed 列表里有这条，`plugin.json` 无 diff。
- [x] 2.4 [验证] `openspec/changes/2026-12-03-use-memorix-cjk-retrieval-correction` - 运行 `openspec validate 2026-12-03-use-memorix-cjk-retrieval-correction --strict`，退出码 0。再读一遍 1.1 和 2.1 的 diff，确认没有把「确认后再写」删掉，也没有要求修改 `~/.memorix/config.toml`。
