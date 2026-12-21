## 1. 先用失败测试钉住行为

- [x] 1.1 [新增] `tests/release-ai-plugins/changelog-same-version.test.ts` - 覆盖版本相同的技能仍点名写入所属插件，且该插件不出现「无内容变更」；另两个插件仍保留同步说明。测试在改脚本前必须失败。

## 2. 改正段落生成

- [x] 2.1 [修改] `ai-plugins/common-tools/skills/release-ai-plugins/scripts/release-ai-plugins.ps1` - `New-ChangelogSection` 以「技能是否进入本次发布集合」判断有无技能变化。版本相同的技能写明版本保持该号。摘要与这个判断共用。验收是 1.1 的测试通过。

## 3. 收口

- [x] 3.1 [验证] `openspec/changes/fix-release-changelog-same-version` - 运行 `openspec validate fix-release-changelog-same-version --strict`，退出码为 0。不回写已经发布的 14.6.0 历史条目。
