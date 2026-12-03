## Why

`init-shadcn-docs-nuxt` 1.9.4 仍把容器居中写成 Tailwind 3 的 `theme.container.center`。Tailwind 4 不读这个键。按技能建出来的文档站在宽屏上整栏贴左，右边空出一截。2026-12-03 在 `shadcn-docs-nuxt-production-repro` 的 Nuxt 4 预览上量过：1920 像素窗口里，`.container` 宽 1536 像素，左右外边距都是 0。生产首页同一窗口、同一结果。主题组件用的就是 `container`，所以这不是某一页写歪。

## What Changes

- 在技能 CSS 模板里用 Tailwind 4 的 `@utility container` 补 `margin-inline: auto`。这是居中的正式写法，不新写 Tailwind 插件。
- 在 `tailwind.config.js` 模板上标明 `theme.container` 的 `center`、`padding`、`screens` 在 Tailwind 4 里不生效。不要把它们继续写成「这样就会居中」。
- 在 `references/tailwind-css.md` 增加「宽屏贴左」的排查，并改掉「自定义 container 规则」容易被理解成「不要动 container」的那一条。
- 技能版本在落地时从当时的当前补丁加一。现在是 `1.9.4`。本变更不改已安装的全局副本，也不发插件。

## Capabilities

### New Capabilities

无。本变更只改技能正文和模板，不引入产品能力。

### Modified Capabilities

无。现有 specs 里没有 `init-shadcn-docs-nuxt` 或文档站布局。`.openspec.yaml` 已设 `skip_specs: true`。

## Impact

- 只动 `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/` 的模板、Tailwind reference、`SKILL.md` 版本，以及 `ai-plugins/dev-skills/CHANGELOG.md` 的一条记录。
- 不改 `shadcn-docs-nuxt-production-repro`，不改 `node_modules` 里的主题，不跑 `skills add`。
- 用户机器上的 `~/.agents/skills/init-shadcn-docs-nuxt` 今天和仓库技能是同一缺口。同步全局副本不在本变更的实施范围内。
