# 单个私有应用的轻量发版

一个 Git 仓库只用一条 `site-vX.Y.Z` 版本线。应用可以位于 `site/`、`web/` 或其他目录。版本和 `CHANGELOG.md` 都归应用，部署沿用项目现有流程。接入默认到本地预演为止。

## 先确认发布范围

1. 核对 Git 根、应用目录、包管理器、`private: true`、远端、实际交付分支、当前 HEAD 和 `site-v*` 标签。对照远端标签和 Release。历史浅、标签未同步或远端不可核验时说明缺口，不把本地无标签当成首次发布证据。
2. 检查根与应用的版本脚本、生命周期钩子、[遗留工具](dependency-conflict-precheck.md) 和全部标签工作流。已有发布任务匹配同一标签、已有不同版本线或多应用争用同一前缀时，先确认隔离方案。保留现有脚本和部署，不静默更改可见性，也不接入 relizy、npm 发布或根包联发。
3. 只有首次建版本且确无历史时才用 `0.0.0` 起步，不创建基线标签。已有版本必须能匹配 HEAD 可达的最新稳定站点标签。发现版本超前、滞后、标签不可达或同名冲突时，先查明原因。不要重置版本、移动标签或自动补标签。

## 增量接入

在应用的 `package.json` 合并以下字段，按实际仓库替换示例。依赖版本为模板验证组合，遵循项目的依赖与锁文件策略。工作区只更新选定应用的开发依赖和所属锁文件。

```json
{
	"siteRelease": {
		"repository": "owner/repo",
		"paths": ["web/", "shared/theme/", "pnpm-workspace.yaml", ":(exclude)web/test/"]
	},
	"scripts": {
		"release:preview": "node scripts/site-release.mjs preview",
		"release:prepare": "node scripts/site-release.mjs prepare",
		"test:release": "node --test scripts/site-release.test.mjs"
	},
	"devDependencies": {
		"bumpp": "12.3.0",
		"changelogen": "0.6.2"
	}
}
```

- `repository` 只填 GitHub 的组织或用户名和仓库名。`paths` 使用相对仓库根的 Git 路径规则。沿导入、构建和生成链路核实共享主题、补丁、配置与生成器，排除无关目录。检查跨目录提交的实际影响，避免仅凭 scope 判断。
- 将 [脚本](../templates/site/site-release.mjs) 和 [测试](../templates/site/site-release.test.mjs) 放在应用的 `scripts/` 下，保留文件名。已有同名入口先比较行为，不覆盖自定义逻辑。保留原日志和前言，首次准备版本时可生成缺失的日志。
- 将 [标签工作流](../templates/site/site-release.yml) 放到仓库根的 `.github/workflows/site-release.yml`，把 `__APP_DIR__` 换成从仓库根到应用的相对路径，如 `web`。检查不留占位符。同步应用文档里的预演、准备、标签和验收步骤。重复接入时配置相同就只验证。

## 本地验收与停止点

从应用目录执行，将示例版本换成高于当前版本、尚未占用的完整稳定版本号。

```bash
pnpm run test:release
pnpm run release:preview 0.2.0
```

1. 预演取当前 HEAD，首版扫描相关历史，后续取 `site-v<当前版本>..HEAD`，不假定默认分支。预演只输出候选日志，不调用 Bumpp。比较前后的 HEAD、标签、暂存区、工作区和版本文件内容，应完全一致。
2. 对照同区间和路径的 `git log --no-merges`。脚本去掉 Emoji 前缀，再由 Changelogen 解析提交。默认收录 feat、fix、perf、i18n，破坏性标记 `!`、`BREAKING CHANGE` 或 `BREAKING-CHANGE` 单列。明确写「无」的说明不会单独触发破坏性分类。核对真实不兼容影响和迁移步骤，人工复查被过滤的提交、合并冲突修复、共享改动及多行说明。空结果要区分确无可发内容与历史或过滤异常。
3. 用样例离线核对工作流。仅新建站点版本标签触发，从标签提交读取私有包版本和唯一的 `## site-vX.Y.Z` 段。非空正文截止下一个一级或二级标题。拒绝重复、空段、版本不符或同名 Release。工作流只给 `contents: write`，不安装项目依赖或执行项目代码。
4. 报告版本建议、用户可见变化、破坏性影响、验证结果与剩余风险。没有额外授权时到此停止。模拟通过不代表线上发布成功。

## 获授权后才准备和发布

- 确认版本和范围后，在工作区干净且 HEAD 未变时运行 `pnpm run release:prepare 0.2.0`。Bumpp 仅更新应用的 `package.json`，脚本写入 `CHANGELOG.md`，不自动提交、打标签或推送。检查差异和迁移说明，若中断先检查两个文件有无部分写入，不盲目重跑。
- 无可达标签时，Bumpp 12.3.0 内部的 `git describe` 可能输出 `fatal: No names found`。核对命令退出码、两份文件差异和 Git 引用，不能为消除提示而补造标签。
- 单独核对提交、目标分支推送、创建与推送标签及自动创建 GitHub Release 的授权。发布提交应包含版本、对应日志和可用工作流。确认该提交已进入实际交付分支，在该提交创建同版本标签，只推该标签的完整引用。不要用 `--follow-tags` 带出其他标签。
- 复核远端标签解引用后的提交、工作流运行和 Release 的标签与正文。失败时保留现场，区分标签未到达、流水线失败与已存在 Release。修复前先核对原提交和远端产物，不覆盖或删除旧发布。部署状态另行核验。
