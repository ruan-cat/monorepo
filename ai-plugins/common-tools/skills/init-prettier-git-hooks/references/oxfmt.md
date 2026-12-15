# Oxfmt 与 Markdown 中文间距

## 确认范围

先按 [选择格式化器](../SKILL.md#选择格式化器) 确认本仓确实选用 Oxfmt。多份配置按各自生效范围核对，重叠且归属不明时停在冲突项。先保留旧排除项、用户风格、生成文件边界和旧配置中的事故说明。只检查时不安装、不运行项目代码。只做排版时跳过下文所有 rumdl 步骤。

## 接入

1. 获得安装授权后在 pnpm 工作区根执行 `pnpm add -Dw oxfmt rumdl`，单包去掉 `-w`。没有中文需求时仅安装 oxfmt。不引入 Oxlint 或 ESLint。按项目需要保留其他测试或生成器仍依赖的 Prettier 包。
2. 将 [Oxfmt 模板](../templates/oxfmtrc.json) 合入根 `.oxfmtrc.json`。核对 LF、文件末尾换行、缩进及 package.json 排序。模板保护 Markdown 围栏内容。按项目合并 tsconfig、锁文件、生成物、片段和 JSONC 例外。不要整仓改写。
3. Oxfmt 不能直接加载 prettier-plugin-lint-md。需要中英数字间距时将 [rumdl 示例](../templates/rumdl.toml.example) 合入 `.rumdl.toml`。仅启用 MD089，两个工具的 Markdown 排除项对齐，显式文件也须排除。已有其他规则时先确认是否保留。链接显示文本、裸网址、强调和行内代码外侧的间距与原插件可能不同。
4. 批量命令为 `rumdl fmt --no-cache . && oxfmt --write .`。参考 [互斥的暂存任务](../templates/lint-staged.oxfmt.mjs)，让 lint-staged 传路径，禁止追加点号。仅排版时批量命令用 `oxfmt --write .`，暂存任务只用 `oxfmt --write --no-error-on-unmatched-pattern`。单用 Oxfmt 或联用 rumdl 均遵守 [同一套钩子与安装规则](../SKILL.md#lint-staged-与-hooks)，仅迁移格式化器不新增或替换 `commit-msg`。
5. 既有 PR 流程只替换格式化步骤。完整初始化按主入口第 6 节安装工作流时，在写入前把模板的 Prettier 循环体替换为下方内容，同步改显示名。保留同仓校验、触发限制和精确暂存。仅排版时省略 case。不要同时运行两套格式化流程。

```bash
case "$file" in
  *.md|*.markdown) pnpm exec rumdl fmt --no-cache -- "./$file" ;;
esac
pnpm exec oxfmt --write --no-error-on-unmatched-pattern -- "./$file"
```

## 验收

- 检查声明、锁文件与运行时，执行 `pnpm exec oxfmt --version` 和 `pnpm exec rumdl --version`。原生绑定异常先核对平台包的清单、入口、版本，不能凭二进制存在宣称正常。
- 由 init-vscode 配置 Ctrl+S。缺少该技能时按工作区权限只列待处理项。隔离样本依次运行 rumdl、Oxfmt，再重复一次。核对结果幂等、中文与数字间距、代码和 URL 保护、忽略文件、JSONC 注释。普通 Markdown 和 SKILL.md 都测实际保存，再与命令行对比。
- 暂存任务在隔离 Git 目录核对部分暂存与未暂存内容。区分 CLI、扩展和钩子实测，未验证项单列。不得为了验证而在真实仓库提交或触发 PR。
