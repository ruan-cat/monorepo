# package.json 字段排序

仓库只保留一个格式化入口 `pnpm run format`。它先运行 rumdl，再由 Oxfmt 统一排版并自动整理 package.json 字段。

## 为什么只启用 Oxfmt

采用 [Oxfmt 的字段顺序](https://oxc.rs/docs/guide/usage/formatter/sorting)。这是工具约定，npm 没有要求把 `engines` 放在首行。包名和版本靠前，运行环境要求保留在后面。

[eslint-plugin-package-json 的 order-properties](https://eslint-plugin-package-json.dev/rules/order-properties/) 可在 ESLint 中修复顺序，但 [Oxlint 的 JS 插件接口](https://oxc.rs/docs/guide/usage/linter/js-plugins) 不支持自定义解析器。用 Oxlint 1.98.0 加载插件 1.15.1 对 domains 清单副本执行 `--fix`，结果为 `No files found to lint`。因此沿用已锁定的 Oxfmt 0.82.0，不引入第二套排序规则或全仓 lint。

## 生效范围和维护

1. [Oxfmt 配置](../.oxfmtrc.json) 对所有未被忽略的 package.json 启用排序，包括技能模板、测试夹具和将来新增的包。普通 JSON 只排版，不重排字段。
2. 保留手写的 scripts 分组。Oxfmt 也会整理依赖、bin 和 keywords 等内容。升级后检查差异，尤其确认条件导出 exports 和 imports 的键顺序未变。
3. [VS Code 设置](../.vscode/settings.json) 已启用 [Oxc 扩展](https://oxc.rs/docs/guide/usage/formatter/editors) 和保存时格式化。打开仓库根目录，安装推荐的 `oxc.oxc-vscode` 即可，无需开启 ESLint 或 Oxlint。
4. [lint-staged](../lint-staged.config.js) 的非 Markdown 分组对暂存清单只运行一次 Oxfmt。避免再加并行写同一文件的规则。运行 `pnpm exec vitest run tests/init-prettier-git-hooks/root-config.test.ts -t 提交技能模板 --reporter=verbose` 可复验暂存结果和普通 JSON 的字段顺序。
