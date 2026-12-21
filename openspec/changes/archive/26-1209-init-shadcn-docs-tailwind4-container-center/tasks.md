# 任务

2026-12-05 已按下列路径改了技能源。已安装的全局副本不在本次范围内。

## 试点批次（Pilot Batch）

> 目的：先确认 CSS 模板能表达居中，且不改掉各档 `max-width`。
> 完成标准：模板在 `@source` 之后包含 `@utility container`，块内只有 `margin-inline: auto`。

- [x] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/templates/assets/css/tailwind.css` - 在 `@source` 之后、现有 `@utility step` 之前新增 `@utility container`，声明 `margin-inline: auto`。不添加 `padding-inline`，不写 Tailwind 插件

## 主体任务（Main Tasks）

> 试点确认这段写法和现有 `@utility step` 同级之后，再改说明和版本。

- [x] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/templates/tailwind.config.js` - 在 `theme.container` 上注明 Tailwind 4 忽略 `center`、`padding`、`screens`，居中以 CSS 模板的 `@utility container` 为准。保留该配置块，不新增 plugin
- [x] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/references/tailwind-css.md` - 在「布局变窄」后新增「宽屏贴左」：现象是外边距为 0，原因是 Tailwind 4 不读 `theme.container.center`，做法是 CSS `@utility container`。把「布局变窄」第 2 步收窄为「改了 max-width 或额外 padding 才会挤窄」
- [x] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/SKILL.md` - 将 `metadata.version` 从落地当时的补丁加一。若当时仍是 `1.9.4`，改为 `1.9.5`。在 Tailwind 配置导航处加一句：容器居中看 CSS 模板，不看 `theme.container.center`
- [x] [修改] `ai-plugins/dev-skills/CHANGELOG.md` - 为 `init-shadcn-docs-nuxt` 增加一条：Tailwind 4 容器居中改为 `@utility container { margin-inline: auto }`，`theme.container.center` 不再作为生效手段

## 补漏

> 2026-12-09 核对 design 后补上。tasks 原文验收句较短，下面三句当时没进 reference。

- [x] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/references/tailwind-css.md` - 「布局变窄」第 2 步写明只加 `margin-inline: auto` 不是挤窄；「宽屏贴左」写明不要为居中再加 `padding-inline`，并写明这是接入时检查，已有站点要把同一段 `@utility` 放进自己的 `assets/css/tailwind.css`
- [x] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/SKILL.md` - 将 `metadata.version` 从 `1.9.5` 升到 `1.9.6`
- [x] [修改] `ai-plugins/dev-skills/CHANGELOG.md` - 在 `[Unreleased]` 记录 `1.9.5` -> `1.9.6` 与上述三句
- [x] [修改] `ai-plugins/skill-registry.json` - 用 registry generator 重新生成，使 `init-shadcn-docs-nuxt` 的版本与 `1.9.6` 一致
