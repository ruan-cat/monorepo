## Why

`use-memorix` 4.0.4 把 `cjk=vector` 写成中文默认近邻序，诊断停在 fuzzy-only、项目绑定和 doctor。2026-12-02 在已安装的 memorix 1.10.5 上实测：SmallAliceWeb 纯中文标题 23 题，vector 档 0/23 进前 10；只给该项目建 `memorix.toml` 且 `cjk=hybrid` 后，22/23 变成第 1 且字段含 title。混有数字和拉丁字母的 #6492 两档都走 hybrid 仍漏，`--quality fast` 第 1。按现行技能，agent 会去修索引、重嵌入或刷新 codegraph，抓手不对。

## What Changes

- 在 `references/retrieval-and-golden-set.md` 写清三条通道：`cjk=vector` 的 Lance 近邻序、`cjk=hybrid` 的 Orama 混合排序、`--quality fast` 的全文精确匹配。
- 诊断顺序在 repair、重嵌入、codegraph refresh 之前，加入同一句 `--quality fast` 对照。fast 有 title、默认档没有，并且默认 `mode=vector` 时，才建议该项目的 `memorix.toml` 把 `cjk` 设为 `hybrid`。写前仍须展示段落并得到确认。
- 写明混合文本（CJK 占比不超过 30%，走 `ascii`）已经是 hybrid 时，再改 `cjk` 没有抓手；这时 fast 命中只说明默认排序器盖住了全文，不改用户级配置。
- 写明不要把一次项目对照外推成全局 `~/.memorix/config.toml`。common 21 句当天用进程环境变量强制 hybrid，有提示卡的名次没有升降。
- 版本按落地时的当前补丁加一。旁边还有未完成的 `2026-11-30-use-memorix-long-term-gap`，也准备从 4.0.4 升到 4.0.5。本变更不预设死版本号，也不改它的 long-term 段落。

## Capabilities

### New Capabilities

无。本变更只改技能正文，不引入产品能力。

### Modified Capabilities

无。现有 specs 里没有 use-memorix 或检索策略。`.openspec.yaml` 已设 `skip_specs: true`。

## Impact

- 只动 `ai-plugins/common-tools/skills/use-memorix/` 的检索 reference，以及落地时的版本号和一条 changeset。
- 不改 memorix CLI，不改 `~/.memorix/config.toml`，不改 SmallAliceWeb 或 common 的项目配置，不跑 `skills add`。
- 证据在 common 仓库 `docs/memorix/embedding/2026-11-30-对检索效果差的分析与见解/2026-12-02-cjk-hybrid-实测.md`。本变更不把那份实测复制进 monorepo。
