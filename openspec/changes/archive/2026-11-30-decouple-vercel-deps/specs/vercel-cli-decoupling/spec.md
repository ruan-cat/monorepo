# 规范：vercel-cli-decoupling

## Purpose

规范 `@ruan-cat/vercel-deploy-tool` 与 vercel CLI 的依赖关系与运行时检测行为，确保宿主项目在安装期不被强制绑定 vercel，同时在部署入口前给出明确的 CLI 可用性校验。

## ADDED Requirements

### Requirement: peer 依赖 vercel 标记为可选

`@ruan-cat/vercel-deploy-tool` 的 `package.json` SHALL 在 `peerDependenciesMeta` 中将 `vercel` 标记为 `optional: true`，并保留 `peerDependencies.vercel` 的版本下限声明（`>=50.5.0`），以允许宿主项目在未安装 vercel 时零警告完成依赖安装。

#### Scenario: 宿主未安装 vercel 时安装本包

- **WHEN** 在未安装 `vercel` 的项目中执行 `pnpm add @ruan-cat/vercel-deploy-tool`
- **THEN** pnpm 不输出 `unmet peer dependency` 警告
- **AND** 安装过程成功完成

#### Scenario: 宿主安装了低于下限版本的 vercel

- **WHEN** 宿主项目安装 `vercel@<50.5.0`
- **THEN** pnpm 仍输出 peer 版本不匹配警告
- **AND** 安装过程不被阻断

### Requirement: monorepo 根不持有 vercel devDependency

monorepo 根 `package.json` MUST NOT 在 `devDependencies` 中直接声明 `vercel` 包；如需调用 vercel CLI MUST 通过 `pnpm dlx vercel@latest` 或宿主全局安装等按需方式获取。

#### Scenario: 根 package.json 不含 vercel

- **WHEN** 读取 monorepo 根 `package.json` 的 `devDependencies` 与 `dependencies`
- **THEN** 均不包含键 `vercel`

#### Scenario: 根 lockfile importer 无 vercel 声明

- **WHEN** 在 monorepo 根执行 `grep '"vercel":' pnpm-lock.yaml`
- **THEN** 输出为空（root importer 的 dependencies/devDependencies 段不再声明 vercel）

#### Scenario: 已知噪音——audit 中 vercel 链保留

- **WHEN** 在 monorepo 根执行 `pnpm audit --audit-level=high`
- **THEN** 输出中以 `vercel>` 开头的路径（`vercel>@vercel/fun>tar`、`vercel>@vercel/*>path-to-regexp` 等）保留存在，归类为已知噪音
- **AND** 不作为本变更的失败判定；来源为 pnpm `auto-install-peers` 自动解析 `vercel-deploy-tool` 的 peer，如需清除需另开变更评估 `auto-install-peers=false`

### Requirement: 运行时 vercel CLI 可用性检测

在部署命令入口 MUST 调用 `assertVercelCliAvailable()` 检测 vercel CLI 可用性；当 CLI 缺失时 MUST 抛出包含「已将 vercel 改为 peerDependency」与安装指引的错误；当 CLI 版本低于 50.5.0 时 MUST 抛出包含当前版本与最低要求版本的错误。

#### Scenario: vercel CLI 未安装时报错

- **WHEN** 宿主未安装 vercel 且执行 `vercel-deploy-tool deploy`
- **THEN** 抛出错误，错误信息包含「未找到 Vercel CLI」与「peerDependency」提示

#### Scenario: vercel CLI 版本过低时报错

- **WHEN** `vercel --version` 输出 `49.0.0`
- **THEN** 抛出错误，错误信息包含当前版本 `49.0.0` 与最低要求版本 `50.5.0`

#### Scenario: vercel CLI 版本满足要求时通过

- **WHEN** `vercel --version` 输出 `50.5.0` 或更高
- **THEN** `assertVercelCliAvailable()` 正常返回且不抛错
- **AND** 输出版本检查通过的日志
