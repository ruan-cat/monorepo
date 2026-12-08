## Why

`release-ai-plugins` 在技能新旧版本相同时，会跳过该技能的 CHANGELOG 行。插件若因此被当成「没有技能变化」，就会写成「技能树本身无内容变更」，并把本次摘要也丢掉。2026-12-04 发布 `use-mermaid` 1.0.0 时用 `-SkillVersion` 把版本钉在首发号，`common-tools` 的 `[14.6.0]` 就出现了这句假记录，正文只能事后手改。脚本本身还没改。

## What Changes

- 发布集合里出现的技能，即使 `metadata.version` 新旧相同，所属插件的 CHANGELOG 也必须写明这个技能。
- 所属插件不得再因为版本相同而输出「技能树本身无内容变更」。
- 本次 `-Summary` 在该插件确有技能进入发布集合时仍然写入。
- 发布集合里没有技能的插件，保持现有的「无内容变更」同步说明。

## Capabilities

### New Capabilities

- `release-plugin-changelog`: 插件发布时，CHANGELOG 如何记录进入本次发布集合的技能，包括版本未变化的技能。

### Modified Capabilities

## Impact

- `ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1` 的 `New-ChangelogSection`。
- 同目录下已有的发布脚本测试。需要覆盖「版本相同仍要记技能」和「没有技能的插件仍写无内容变更」。
- 不改变插件主版本号的计算，不改变 `-SkillVersion` 不 bump 的语义。
- 现有 `changelog-parsing-verification` 规范的是提交信息解析，不是这次的发布 CHANGELOG 段落，不修改它。
