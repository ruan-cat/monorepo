# 在仓库中运行和验证

[返回包首页](../README.md) · [OpenSpec 任务清单](https://github.com/ruan-cat/monorepo/blob/dev/openspec/changes/26-1219-docs-enhance/tasks.md)

以下命令从 monorepo 根目录执行。使用根清单指定的 pnpm 和 Node.js >= 24.24.0，先执行 `pnpm install --frozen-lockfile`。

## 启动 Playground

```sh
pnpm --filter @ruan-cat/docs-enhance run build
pnpm --filter @ruan-cat/docs-enhance run test
pnpm --filter docs-enhance-vitepress run dev
pnpm --filter docs-enhance-docus run dev
pnpm --filter docs-enhance-fumadocs run dev
```

上面的三条 dev 命令任选一条。共用文章正式源在 [docs-enhance-content](https://github.com/ruan-cat/monorepo/tree/dev/demos/docs-enhance-content/)，dev/build 自动复制三篇到各自内容目录，修改源后重启。VitePress 和 Fumadocs 从 / 进入，Docus 从 /docs 进入。

将上面三个站点的 dev 改成 build 后，在仓库根运行 `node packages/docs-enhance/tests/playgrounds.mjs`。只检查一个站点时追加 `vitepress`、`docus` 或 `fumadocs`。检查器读取生成的 HTML，比对原文并在模拟 DOM 内执行挂载和清理。焦点、剪贴板、主题和下载仍需真实浏览器验证。

## 原站交互验证

### 当前提交的视觉回归

在仓库根目录执行以下命令。[视觉工作流](https://github.com/ruan-cat/monorepo/blob/dev/.github/workflows/docs-enhance-visual.yml) 使用同一套测试，独立于根 Vitest 项目。首次安装 Chromium 时，Linux 可追加 `--with-deps`。

```sh
pnpm --filter @ruan-cat/docs-enhance exec playwright install --only-shell chromium
pnpm --filter @ruan-cat/docs-enhance run build
pnpm --filter "./demos/docs-enhance-*" --workspace-concurrency=2 run build
node packages/docs-enhance/tests/playgrounds.mjs
pnpm --filter @ruan-cat/docs-enhance run test:visual
```

[Vitest 用例](https://github.com/ruan-cat/monorepo/blob/dev/packages/docs-enhance/tests/visual/playgrounds.test.ts) 只启动本次构建的三个静态站点。每站覆盖 1440px 和 390px、亮暗主题。分别点击放大后按 Esc、按 Enter 放大后点击关闭。比较焦点按钮实拍与临时透明描边对照，四条直边各自超过 90% 的采样位置必须出现可辨像素变化。另检查图标、间距、位置、Mermaid 悬停工具栏与中文查看器，并在桌面执行完整交互脚本。

截图默认保存在包内 `node_modules/.cache/docs-enhance-visual`，可用 `RDI_SHOTS` 指定独立目录。Actions 保留当前提交的截图与交互报告 7 天。检查失败时先按站点、宽度、主题比较 `before`、`escape`、`close` 和 `failure`。直边检测不覆盖圆角形状、所有配色和整页排版，仍需抽查原图。

### 独立复验指定站点

DiagView 中文补丁位于 [patches](https://github.com/ruan-cat/monorepo/blob/dev/packages/docs-enhance/patches/diagview@1.2.0.patch)，由 pnpm 在安装时应用到锁定版本的 DiagView。tsup 将修订后的 ESM 打入异步分块，消费方无需安装补丁。升级时核对 [第三方许可](../THIRD-PARTY-NOTICES.md)、补丁和浏览器行为。不要在同一正文重复初始化宿主和包内查看器。

在包含 Playwright Chromium 的环境中设置 `RDI_SHOTS` 为独立截图目录的绝对路径，执行 `node packages/docs-enhance/tests/browser-parity.mjs`。默认检查三个生产站；验证候选提交必须依次传入 Docus（含 /docs）、Fumadocs、VitePress 的基础页 URL。脚本检查实际图标尺寸、按钮间距、复制反馈、图面入口、搜索、菜单、旋转、演示和换页。另需人工核对亮暗截图、移动端和导出文件。
