# Commitlint 配置迁移待办

以下任务供 PR #179 之后单独批准的工作使用。

## 1. 包内试点

- [ ] [修改] `configs-package/commitlint-config/src/tests/scopes-cli.test.ts` - 在临时项目创建均启用相同 skillScopes 的 CJS 和 MJS 夹具，比对合法与非法消息。复测历史基线，记录 Commitlint 的 0 和 3，以及原范围查询的 0 和 1，不把 MJS 失败固化为目标。

## 2. 兼容加载

- [ ] [修改] `configs-package/commitlint-config/src/cli.ts` - 校验路径后分别用 createRequire 和异步默认导入取得共享 Symbol 查询函数，等待命令完成并隔离日志。
- [ ] [修改] `configs-package/commitlint-config/src/tests/scopes-cli.test.ts` - 将试点基线更新为两种输入模式下双格式 JSON 等价，断言越界、链接、缺失默认导出或查询能力均失败且 stdout 为空。
- [ ] [新增] `configs-package/commitlint-config/templates/commitlint.config.mjs` - 默认导出与旧模板选项相同的预设对象。
- [ ] [修改] `configs-package/commitlint-config/src/cli.ts` - 初始化默认沿用 CJS，显式选择 MJS 时只写一个入口。写入前识别异格式冲突，避免覆盖原配置和提交助手设置。
- [ ] [验证] `configs-package/commitlint-config/templates/commitlint.config.cjs` - 覆盖空项目、同格式重复初始化、异格式和双入口，分别验证有无 --force 的行为，并核对未启用 skillScopes 时的提示。
- [ ] [修改] `configs-package/commitlint-config/README.md` - 说明两种模板的选择方法、受信路径限制、旧版兼容条件及回滚步骤。

## 3. 独立消费验收

- [ ] [验证] `configs-package/commitlint-config/package.json` - 在 Windows 和 Linux 的隔离项目安装打包 tar 文件，确认 require、类型、bin、Commitlint、cz-git/Commitizen 和两种 scopes 输入均符合预期。
- [ ] [验证] `simple-git-hooks.mjs` - 在双平台临时仓库运行 lint-staged 和 commit-msg，核对格式化结果及合法、非法消息的放行和拦截结果。

## 4. 全部验收通过且另获根迁移授权后执行

- [ ] [修改] `tests/init-prettier-git-hooks/root-config.test.ts` - 核对目标配置与钩子的关联，拒绝根双入口。
- [ ] [修改] `tests/init-prettier-git-hooks/commit-scope-contract.test.ts` - 更新显式路径和加载方式，验证提示、规则和推荐一致。
- [ ] [修改] `.github/workflows/ci.yaml` - 同步触发路径和脚本内过滤条件，确认两种配置变更均能触发检查。
- [ ] [修改] `.github/workflows/cloud-pr-prettier.yml` - 更新暂存查询的显式配置路径，确认原 CLI 入口仍返回可解析 JSON。
- [ ] [修改] `ai-plugins/common-tools/skills/git-commit/SKILL.md` - 指导使用项目唯一受信入口，保留旧项目用法。
- [ ] [修改] `ai-plugins/common-tools/skills/git-commit/references/command-reference.md` - 让两种查询示例按项目实际格式指定配置。
- [ ] [修改] `commitlint.config.cjs` - 原子重命名为 commitlint.config.mjs 并改用默认导出，保留原选项，根目录只留一个入口。
- [ ] [验证] `.github/workflows/ci.yaml` - 复核 Windows 和 Linux 提交链及云端推荐结果，出现偏差时恢复原配置和配套引用。

## 5. Utils 兼容路径专项（仅规划，独立授权后实施）

- [ ] [调查] `packages/utils/package.json` - 列出根和子路径的 import、require、types、bin 的真实消费方与替代路径，区分已证明依赖与推测。
- [ ] [调查] `packages/utils/tsdown.config.ts` - 逐组记录专设目录、文件名、资源、依赖内联和声明的原因，定位可随 CJS 退役的部分。
- [ ] [验证] `packages/utils/src/node-cjs/index.ts` - 安装真实压缩包，对照旧项目 require、现代 ESM、TS 5 与 TS 7、CLI 和资源读取，记录失败与兼容边界。
- [ ] [设计] `packages/utils/package.json` - 按消费者提出迁移次序、弃用期、破坏性版本与回滚方案。未批准前不删除导出。
