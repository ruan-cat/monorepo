# release-ai-plugins

该技能把插件发布的固定文件修改收敛到一个 PowerShell 入口；`skill-registry.json` 的文本解析、
JSON 生成与 canonical 校验则收敛到独立的 Node `.mjs` generator。发布脚本默认只预演，必须显式
`-Apply` 才写文件。Registry 和 [技能目录](../../../docs/skills-catalog.md) 都由脚本生成，禁止手改。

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
冲突、重复 id、非法 plugin/semver、rename 后旧目录残留都会在写盘前失败。DryRun 零写入；
Apply 先落盘目录结构，再写发布文件，最后通过兼容入口调用一次 Registry `-Apply`。
随后目录 CLI `--apply` 先执行一次 Registry `--check`，再生成并回读技能目录。主脚本不再单独调用 `-Check`。

`scripts/skill-transitions.ps1` 承担索引与解析，主脚本只消费标准化对象；两者必须同版本、同
commit 发布。`Write-Atomic` 在目标存在时用 `File.Replace` 原子替换，目标不存在时才 `Move-Item`。

## 生成物检查与恢复

以下命令从源码仓的本技能目录运行。目录 CLI 默认只读，也可显式指定 `--check`。它先检查 Registry，再根据其中的条目及各入口的 `metadata.dependencies` 校验目录。完整发布的预检使用同一命令，失败时不推送、不安装。

```bash
node ./scripts/generate-skill-catalog.mjs --check
```

只需检查 Registry 时可独立运行下列命令。

```bash
node ./scripts/generate-skill-registry.mjs --check
```

已写入版本后若任一步失败，先核对实际版本与 diff，禁止重跑升版。确认有本地写入授权后，仅在 Registry 缺失或过期时修正来源并重建清单。

```bash
node ./scripts/generate-skill-registry.mjs --apply
```

Registry 有效后单独生成目录并复核。

```bash
node ./scripts/generate-skill-catalog.mjs --apply
node ./scripts/generate-skill-catalog.mjs --check
```

PowerShell 兼容入口 `generate-skill-registry.ps1` 只转发参数给 Node。发布主脚本使用 `-Apply`，独立 CI 检查使用 `-Check`。旧调用方仍可使用两种参数。

Node generator 只使用内置模块，无需安装额外依赖。它先把输入行尾统一为 LF，再读取既有
frontmatter 子集；最终 canonical 定义固定为 `JSON.stringify(registry, null, 2) + "\n"`，以 UTF-8
写入。这样 JSON 字符串转义、两空格缩进和末尾 LF 都由同一个运行时负责，而不是针对不同
PowerShell serializer 继续维护补丁。

v1 只保存 discovery/search/entry 字段，不枚举 `references/`、`templates/`、`examples/`，也不包含
timestamp 或 commit SHA。

CI 维护入口是 `.github/workflows/ai-plugins-skill-registry-check.yml`。普通 Skill 内容或版本变更会由
path filter 自动触发。仅改目录或导航文档也会触发。Ubuntu 与 Windows 上的 Registry 和目录检查都使用仓库最低支持的 Node 版本，
不安装项目依赖。导航测试沿用已安装依赖的两项 Windows 作业。只有 generator 路径、CLI、扫描 roots、schema、权限或触发范围变化时，才需要同步
修改该 workflow。release 主脚本仍会校验 workflow 保持只读 `-Check` 契约。

主发布脚本仍固定处理九个 `plugin.json`、三个 marketplace、三个插件 `CHANGELOG.md`，集中生成并校验
`skill-registry.json` 和 `skills-catalog.md`，并验证版本一致性、JSON 可解析性、skill metadata、README 和 `git diff --check`。
