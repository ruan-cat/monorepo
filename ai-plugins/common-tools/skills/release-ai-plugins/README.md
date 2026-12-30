# release-ai-plugins

该技能将插件发布的固定文件修改收敛到一个 PowerShell 入口。发布脚本默认只预演，必须显式 `-Apply` 才写文件。分发源码用 Node 检查器校验，人读技能目录由目录 CLI 生成。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/release-ai-plugins.ps1 `
  -Version 8.3.3 -ChangeType patch -Skill release-ai-plugins `
  -Summary "强化发布流程并增加脚本化校验" -DryRun
```

通过 DryRun 后，把 `-DryRun` 换成 `-Apply`。新增 skill 时先更新对应插件根目录 README，再传入 `-NewSkill <skill-name>`；脚本会阻断缺失 README 的发布。

## Skill transition

改名、跨插件迁移与删除都由同一入口处理：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/release-ai-plugins.ps1 `
  -Version 14.0.0 `
  -RenameSkill old-skill=new-skill `
  -SkillVersion new-skill=3.0.0 `
  -Summary "硬切新技能名称" -DryRun
```

| 参数              | 语义                                        |
| :---------------- | :------------------------------------------ |
| `-RenameSkill`    | `old=new`；旧 id 必须已从 working tree 消失 |
| `-MoveSkill`      | `id=plugin`；id 不变，Apply 时执行目录迁移  |
| `-RemoveSkill`    | 删除 id；Apply 时删除残留目录               |
| `-SkillVersion`   | `id=x.y.z`；精确设置，不 bump               |
| `-RepositoryRoot` | 显式注入仓库根；测试与受控脚本使用          |

`from` 来自 HEAD skill tree，`to` 来自 working tree；plugin 同时变化时规范化为 `rename-move`。
冲突、重复 id、非法 plugin/semver、rename 后旧目录残留都会在写盘前失败。DryRun 零写入。

## 源码和目录检查

从仓库根运行源码检查。它只读检查分发入口和 metadata，缺失脚本或检查失败必须阻断后续发布。导航引用使用对应检查单独验证。

```bash
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/read-skill-sources.mjs --check
```

人读目录由目录 CLI 单独检查。目录过期或缺失时，报告待补项并可单独生成。正常发布流程仍会自动生成目录。

```bash
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --apply
node ai-plugins/common-tools/skills/release-ai-plugins/scripts/generate-skill-catalog.mjs --check
```

Apply 已写入版本后若任一步失败，先核对实际版本和 diff，禁止重跑升版。先修复源码检查指出的问题，再运行检查。目录过期时，只生成目录并复核，不重复升级版本。

旧 `generate-skill-registry.mjs`、`generate-skill-registry.ps1` 和 `ai-plugins/skill-registry.json` 已退役。旧命令报文件不存在时，将源码校验迁移到 `read-skill-sources.mjs --check`。程序消费者改用 Skill Router MCP 或直接读取插件内 `SKILL.md`；人读导航使用 `skills-catalog.md`。旧 Registry workflow 名称不再作为发布门禁。

迁移完成前先确认四项必需 CI 已在目标分支保护中生效。若缺少替代检查，暂停最终切换并保留兼容状态。若切换后需要回退，使用新提交恢复同一版本的旧脚本、workflow 和消费者契约，再按匹配源码重建相应清单，不只恢复其中一个文件。

## 完整发布

完整技能迭代发布使用 [完整流程](references/full-skill-release-workflow.md)。发布放行只看本次提交完整 SHA 对应的本次 attempt。必需检查包括 `tester`、Creator regression and review、Windows PowerShell 5.1 transition、PowerShell 7 transition。四项全部成功才继续安装和同步 main。Router 是独立检查，单独报告，不并入发布等待链。

源码脚本缺失或源码检查失败会阻断发布，导航引用检查失败也会阻断。目录缺页、陈旧或单独渲染失败记录为待补，不触发重复升版或重复发布。中断后先核对远端与已有回执，只续做确定未完成的阶段。
