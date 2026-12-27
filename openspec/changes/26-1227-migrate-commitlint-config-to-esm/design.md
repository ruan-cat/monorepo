# Commitlint 配置迁移与回滚

## Context

项目配置决定如何取得预设对象。预设包声明 `type: module`，实际通过 `index.cjs` 提供运行时导出，类型文件为 `index.d.cts`。命令行入口独立指向 `cli.cjs`。三者可以分别演进。

根配置使用 `require` 并显式启用 `skillScopes`。包内默认模板只设置 `isPrintScopes: false`，没有开启该能力。验证范围查询等价性时，两份夹具必须使用同样的范围配置。用未启用的模板另测缺失能力的错误提示，避免错误归因于模块格式。

## Goals / Non-Goals

目标是在保留旧消费者的前提下验证 MJS 配置。第一阶段保持 tsdown、exports 和 bin 原样。删除 CJS 或安排破坏性发布均须独立决策。

## Decisions

1. 先在包内临时项目用相同预设选项生成两种夹具，比对真实 Commitlint 的合法和非法消息结果，记录范围查询基线。试点期间保留项目入口和全局环境。
2. 复用项目相对路径、逐段链接和普通文件检查。CJS 沿用 createRequire，MJS 用 pathToFileURL 转换已检查路径，异步导入并取默认导出。直接从原对象读取 `Symbol.for("@ruan-cat/commitlint-config/queryScopes")`，避免复制时丢失查询能力。查询动作等待加载，CLI 等待异步动作结束后再退出，全程隔离日志并在结束时恢复输出。
3. 保留默认 CJS 模板，显式选择才生成 MJS。当前 `init` 会提示后继续覆盖，`--force` 可以跳过提示。保持旧项目同格式初始化的既有行为，单独验证有无 `--force` 的结果。选择的格式与现有入口冲突或已有双入口时，在任何写入前停止并提示人工处理，不改写 `.czrc`。
4. 在 Windows 和 Linux 用隔离消费项目核验 tar 包、Commitlint、cz-git/Commitizen、`scopes --json --files-from`、`scopes --json --staged`、commit-msg、lint-staged 和 CI。全部一致且另获授权后，先调整契约测试、路径过滤、云端显式参数和技能说明，再原子替换根配置。

## Risks / Trade-offs

直接导入 Windows 盘符路径可能失败，文件 URL 可统一处理空格和特殊字符。旧助手可能只发现 CJS，任何消费端不兼容时停在兼容阶段。若根切换后发现偏差，同步恢复原 CJS 配置及其测试、CI 和技能引用，撤下 MJS 入口，重跑原提交链。

只有新旧消费者均有实装证据、根配置只剩一个有效入口且各工具输出一致，才能判定配置债务已消除。若还要移除 `require`、`index.d.cts` 或 `cli.cjs`，应另立迁移方案，列出受影响的消费者、破坏性版本边界与回退路径。

## Utils 的兼容路径与退役条件

配置文件格式、预设包格式和 Utils 导出是三个独立决定。根配置改用 ESM 不证明其他包已不再调用 CommonJS。参照 [现有导出](../../../packages/utils/package.json) 和 [四组构建](../../../packages/utils/tsdown.config.ts)，逐项建立调用方、请求路径、加载方式、实际落点与替代入口的清单。

- 根 require 和 `./node-cjs` 的 require 共用 `dist/node-cjs/index.cjs`。后者的 import 指向源码，类型入口为 `dist/node-cjs/index.d.cts`。分别核对条件顺序、声明与实际导出，不能只看文件名。
- 将 `./node-esm`、`./monorepo`、CLI 及其所需资源作为对照。查明哪些路径专供旧调用方，哪些是仍有效的独立能力。区分 TS 5 声明内联、运行时依赖和静态资源，不将所有构建复杂度归因于 CJS。
- 先用发布压缩包复现，再迁移可控的调用方。外部使用情况不明时保留旧入口。破坏性退役须单列版本、公告、回退和验证方案并另获授权。验收失败时恢复导出映射、产物与调用方。
