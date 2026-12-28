# automd-install-generator Specification

## Purpose

使发布包的 README 安装说明由包管理器生成器维护，减少手写命令与包清单不一致造成的安装错误，并保留开发依赖、必要对等依赖和 CLI 的正确使用说明。

## Requirements

### Requirement: README 文档自动生成安装命令

公开发布的标准 npm 包 MUST 优先在 README.md 中使用 automd 的 pm-install 生成器生成标准安装命令。特殊宿主或需要手写的非标准安装方式 MUST 提供经核对可用的安装说明。

#### Scenario: 检测 automd 安装命令注释

- **WHEN** 运行 automd 更新文档时
- **THEN** automd 应当识别 `<!-- automd:pm-install name="<package-name>" [dev] -->` 注释块
- **THEN** automd 应当根据 `name` 参数生成对应的 npm/yarn/pnpm 安装命令
- **THEN** 如果指定了 `dev` 参数，生成的命令应包含 `-D` 或 `--save-dev` 标志

#### Scenario: 按发布与安装方式确定范围

- **WHEN** 检查子包的发布状态和实际安装方式
- **THEN** 公开发布的标准包必须提供 `README.md` 安装说明，并优先使用 `automd:pm-install` 配置
- **THEN** 特殊宿主或需要手写的非标准安装按实际契约提供经核对可用的说明，普通发布包不得缺少安装说明。纯示例、测试和不发布的内部包不强制使用该配置

#### Scenario: 对等依赖 (Peer Dependencies) 完整性

- **WHEN** 生成安装说明时
- **THEN** 检查 `package.json` 中的 `peerDependencies`
- **THEN** 如果存在必须的对等依赖（如 `commitlint-config` 依赖 `commitizen`），安装命令或文档说明中**必须**包含这些依赖
- **THEN** 确保用户复制安装命令后，能一次性安装所有必要组件，无需二次报错

#### Scenario: CLI 工具使用说明 (npx/dlx)

- **WHEN** 包提供面向用户的公开 CLI
- **THEN** 文档必须提供基于 `npx` 或 `pnpm dlx` 的"免安装运行"或"初始化"命令示例
- **THEN** 例如：`pnpm dlx @ruan-cat/commitlint-config init`
