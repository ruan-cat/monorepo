---
name: init-vscode
description: >-
  初始化或更新 VSCode 配置文件（.vscode/extensions.json 和 .vscode/settings.json），
  治理扩展推荐的生命周期与已知替代关系，并在 JSONC 安全迁移、工作区/用户级 scope、
  preflight/postflight 和可回滚验收之间建立明确边界；同时把 `files.eol` 收敛为 `"\n"`，
  配合 `.gitattributes`、`.editorconfig`、Prettier 解决 Windows 上的 CRLF/LF 漂移与 git 幽灵修改问题，
  并补齐大型 monorepo 的 VSCode 启动慢、文件监听、搜索索引与 TypeScript Server 性能优化默认值。
  只要用户提到初始化 vscode、编辑器配置、工作区设置、扩展替换/弃用迁移、行尾统一、EOL、CRLF/LF、
  幽灵修改、团队规范、VSCode 启动慢、大仓库性能、文件监听降噪、搜索索引优化，都应该使用本技能。
  也适用于 Oxfmt 和 rumdl 保存配置、配置文件折叠及文件嵌套。
  也处理 Vite+ 项目的编辑器首次保存问题，包括同版本 vp fmt 和 Oxfmt 产生不同的末尾换行。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "3.1.1"
---

# Init VSCode

## 标准工作区

先确定目标项目根目录（单体或 monorepo）。从技能根运行，`<项目>` 换成目标绝对路径。需要 Node.js 22+，无需给项目安装依赖。缺少运行条件时说明原因，不用正则或整文件重写代替 JSONC 编辑。

1. **仅检查**运行 `node scripts/init-vscode.mjs check --target "<项目>"`，报告差异后结束。预览用 `plan`，同样不建目录。只改一项时用检查结果辅助定点编辑，禁止套用整套模板。只折叠时给上述命令追加 `--nesting-only`。
2. **初始化或补齐**先用 `plan` 检查风险。查看 `preview` 的新增、修改和移除项，`migration` 的迁移清单以及 `warnings` 和 `manual`。`planned` 仅为预览，`applied` 已写入，`clean` 无差异。`drift`、`blocked`、`error` 都需要核实。发现旧扩展、旧命名空间、键绑定、激活异常或要求保留旧扩展，先走下方迁移分支。遇到解析失败、冲突或范围不明时暂停相关写入，报告具体位置。对已有 Vue Markdown、非 LF 提示影响，允许用户选择修复范围。明确拒绝某项时不要用全量应用覆盖，无法满足策略的项报告未收敛。
3. **应用标准配置**运行 `node scripts/init-vscode.mjs apply --target "<项目>"`。范围仅限 `.vscode/extensions.json`、`.vscode/settings.json`。保留无关配置、分组注释及注释禁用项。普通对象深合并、数组去重、简单值用户优先。策略例外含强制 LF、Vue 仅 vue、索引上限、TypeScript、三层排除和旧嵌套迁移，详见 [合并规则](reference/merge-logic.md)。
4. **复核**运行 `node scripts/init-vscode.mjs verify --target "<项目>"` 并看实际 diff。有偏差、阻塞或错误时核对现场，不盲目重跑。检查项目 Prettier、format 与 lint-staged 是否处理这两个文件。Oxfmt 走下方对应分支。涉及 Prettier 时按 [工作区专项处理](reference/workspace.md) 核验和补齐精确 JSONC override，保留已有插件和其他配置。只读或超出授权时仅给建议。

## 条件分支

- **Oxfmt 与折叠**。「只把 .oxfmtrc.json 和 .rumdl.toml 折叠到 package.json 下」只合并嵌套规则，不启用扩展，也不切换保存行为；此时所有命令追加 `--nesting-only`。已使用或获准切换 Oxfmt 时，脚本按 [保存配置和验收](reference/workspace.md#oxfmt-与-rumdl) 落地条件分支：关闭工作区 Prettier、补齐分语言默认格式化器和保存动作。联用 rumdl 时，仅在明确给出 `--user-settings FILE` 后读取该文件并核对 `source.fixAll.rumdl` 继承，再把工作区目标写成 `explicit`。用户级只读核对只要求 `editor.codeActionsOnSave` 及其直接子键不重复；无关重复键不阻断。语法错误、根非对象、动作对象不合法、动作或其直接键重复，以及未指定、文件缺失或解析失败时标为待核，不自动探测个人设置，不写用户文件。工作区 JSONC 仍整文件拒绝重复键。`plan` / `verify` 只报告已知保存键和枚举，未知动作只计数，保留必要业务 lint 与用户导入偏好，不改全局。Vite+ 会自动优先 `vp`，必须发现项目真实 `oxfmt` 二进制；`vp fmt` 与独立 CLI 即使同报版本，首次保存仍可能出现末尾换行差异。Windows 上把 `oxc.path.oxfmt` 写成相对路径 `./node_modules/oxfmt/bin/oxfmt`，不要写 `${workspaceFolder}` 一类工作区变量。不覆盖有效用户自定义，不新增规则副本。验收看 `Oxc (Fmt)` 日志和一次显式保存读盘。依赖和提交钩子交给 init-prettier-git-hooks。

- **替代迁移**先读 [映射、预检与回滚](reference/extension-replacement-migrations.md)。替换先于数组并集；未知扩展不推断。用户保留旧版时在所有命令追加 `--keep-legacy`，报告双推荐风险与迁移未完成。推荐变更不代表禁用或卸载。脚本不能替代 settings、命令、快捷键和运行时的迁移验收。
- **Todo Tree** 再读 [激活与 ripgrep 事故](reference/26-0816-todo-tree-ripgrep-migration.md)。无效 subTagRegex 阻止迁移，检查多行、高亮、UTF-16、旧命令与显式路径，不复制 VS Code 私有二进制路径。用户设置与快捷键默认仅检查，改动前须明确授权、备份并记录回滚点。全局扩展安装、启停、卸载各自需要授权。
- **性能与嵌套**按 [专项规则](reference/workspace.md) 核对三层排除、TS 内存、索引、旧 CLAUDE.md 根及 AGENTS.md 自定义值。仅诊断时不自动加固。
- **可选插件**普通初始化默认跳过。明确指定时只处理指定项；交互初始化用宿主可用的选择工具询问 git-graph、cursor、i18n-ally（可多选或跳过）。读 [插件模板与路径替换](reference/optional-plugin-configs.md) 对应章节，再按合并规则应用，禁止写入未替换占位符。

## 汇报

列出新建或合并的实际文件、增改数量、保留的冲突项、未完成事项和 Prettier 判断。迁移报告旧/新 ID、推荐与不推荐结果、活动键、回滚状态及授权备份位置，勿暴露无关值。按 A 静态、B CLI 与新鲜 Extension Host 日志、C GUI 实测分别汇报；不适用项标明。仅列出扩展不能证明启用或禁用。缺少证据写 pending，适用层全通过才能宣布迁移成功。
