## Context

见 `proposal.md` 的 Why。仓库技能在 `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/`，当前 `metadata.version` 是 `1.9.4`。

三处原文：

- `templates/tailwind.config.js` 第 37–43 行：`theme.container` 设了 `center: true`、`padding: "2rem"`、`screens["2xl"]: "1400px"`。
- `templates/assets/css/tailwind.css` 已是 Tailwind 4 入口（`@import "tailwindcss"`、`@config`、`@source`），第 36 行有 `@utility step`，没有 `@utility container`。
- `references/tailwind-css.md`「布局变窄」第 2 步写的是：检查自定义 `container` 规则有没有盖掉模板默认宽度。`SKILL.md` 不提容器居中。

2026-12-03 在 Tailwind 4.3.3 的 `@tailwindcss/node` 打包文件里检索，没有 `container.center` 的读取逻辑。只编译技能同形的 CSS 入口时，`.container` 只有 `width: 100%` 和各档 `max-width`，没有 `margin-inline`。

同一天把下面这段加进 CSS 入口后再编译，`.container` 仍保留各档 `max-width`，并多出 `margin-inline: auto`：

```css
@utility container {
	margin-inline: auto;
}
```

用这段部署的预览，1920 像素窗口里内容列宽 1536 像素，左右外边距都是 184.5 像素。此前用自定义 Tailwind 插件写 `addBase({ ".container": { marginInline: "auto" } })` 也能居中，但居中是普通需求，插件是多余的一层。该插件已从复现仓库撤回，不进入本技能。

主题头部和正文用的类是 `container` 再加 `max-w-screen-2xl`、`px-4 md:px-8`。居中只补外边距，不在 utility 里再加 `padding-inline: 2rem`，否则和主题已有的水平内边距叠在一起。也不要把 `2xl` 收成 1400px。那会把现在 1536 像素的列改窄，正好踩中 reference 里「布局变窄」要防的事。

## Goals / Non-Goals

**Goals:**

- 下一个按本技能初始化或检修文档站的 agent，在 Tailwind 4 上写出能居中的 `container`。
- 技能明确写出：`theme.container.center` 不是 Tailwind 4 的居中手段。
- 「布局变窄」的排查不再把「补居中」误判成「不要改 container」。

**Non-Goals:**

- 不写 Tailwind 插件。
- 不改 `shadcn-docs-nuxt` 包内的 Vue 类名。
- 不把 `padding: "2rem"` 或 `2xl: 1400px` 做成 Tailwind 4 的生效规则。
- 不在本变更里发布插件，不把 `~/.agents/skills/init-shadcn-docs-nuxt` 当作编辑目标。

## Decisions

### 1. 居中只写在 CSS 模板

在 `templates/assets/css/tailwind.css` 的 `@source` 之后、现有 `@utility step` 之前加入：

```css
@utility container {
	margin-inline: auto;
}
```

`@utility` 和同文件已有的 `step` 是同一种写法。编译结果是扩展原有 `.container`，不是换掉宽度规则。

### 2. 配置模板保留旧键，但标明失效

`templates/tailwind.config.js` 的 `theme.container` 块保留，避免和旧文档对不上号。块上加注释：Tailwind 4 忽略 `center`、`padding`、`screens`；居中以 CSS 模板的 `@utility container` 为准。不新增 plugin，不从配置里删除这段，以免读者以为技能不再要求居中。

### 3. reference 增加贴左，而不是只谈变窄

`references/tailwind-css.md` 在「布局变窄」之后加「宽屏贴左」：

- 现象：内容列贴在视口左边，左右外边距为 0。
- 原因：Tailwind 4 不读 `theme.container.center`。
- 做法：CSS 入口用上面的 `@utility container`。
- 不要用插件。不要为了居中再加 `padding-inline`。

「布局变窄」第 2 步改成：自定义 `container` 如果改了 `max-width` 或加了额外 `padding`，才会把列挤窄；只加 `margin-inline: auto` 不是这个问题。

### 4. 版本在落地时再定

`SKILL.md` 的 `metadata.version` 从落地当时的补丁加一。若当时仍是 `1.9.4`，则为 `1.9.5`。`ai-plugins/dev-skills/CHANGELOG.md` 记一条，说明居中改由 CSS `@utility` 承担。

## Risks / Trade-offs

- 已按旧模板生成、并且自己没有 `@utility container` 的文档站，技能更新后不会自动变居中。reference 要写明这是接入时要检查的一项，不是运行时热修。
- 全局技能目录要等后续同步才和仓库一致。本变更只保证仓库技能源文件说得对。

## Migration Plan

无运行时迁移。落地后新初始化的文档站复制新模板即可。已有站点把同一段 `@utility` 放进自己的 `assets/css/tailwind.css`。

## Open Questions

无。
