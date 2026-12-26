# @ruan-cat/docs-enhance

## 0.2.1

### Patch Changes

- 1. 修复部分 `stateDiagram-v2` 状态图因 ELK 布局异常而只显示源码的问题。遇到该异常时保留原方向，以较小的节点间距同时重试亮暗两套图；重试失败仍保留源码。 ([`803fa0f`](https://github.com/ruan-cat/monorepo/commit/803fa0ff834037817f0a9e2de491510aa2ffc68f))
  2. 更新 VitePress 主题接入示例，统一比较带和不带 `.html` 的文章路径，避免首次关闭 Mermaid 查看器后焦点丢失。

## 0.2.0

### Minor Changes

- 1. 将组件库作为 VitePress 预设 3.3 的文档增强依赖发布。直接使用组件库的项目可继续按需引入表格、Mermaid、Vue 和 React 入口，无需安装预设。 ([`ecc0a04`](https://github.com/ruan-cat/monorepo/commit/ecc0a04dc369d4673f18253da1b763c84a42325a))
  2. 修正首版 README 的未发布提示，补充 npm 与 pnpm 安装命令。已使用 0.1.0 的项目可以保留现有导入路径和主题配置。
