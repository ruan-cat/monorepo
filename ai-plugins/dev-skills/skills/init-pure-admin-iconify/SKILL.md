---
name: init-pure-admin-iconify
description: >-
  初始化 vite+vue3 项目的 pure-admin 风格 iconify 图标渲染体系
  （离线 + 在线 + useRenderIcon 统一渲染）。当用户提及"初始化 iconify"
  "pure-admin 图标方案""ReIcon/useRenderIcon""离线图标接入"
  "后台项目图标基础设施"时使用此技能。
  也适用于给已有 ReIcon 图标添加渐变呼吸动效，或统一暂停、恢复多个图标。仅用于图标体系，普通页面或卡片背景动画不适用。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "0.6.0"
---

# 初始化 Pure-Admin Iconify 方案（Vite + Vue3）

本技能用于在任意 `vite + vue3` 项目中，快速初始化一套与 pure-admin 思路一致的 iconify 图标体系，提供：

- `IconifyIconOffline`（离线图标）
- `IconifyIconOnline`（在线图标）
- `useRenderIcon`（统一分流渲染）
- `offlineIcon`（本地离线图标映射与兼容别名）

目标是让业务层只关心"传什么图标"，不关心底层是离线、在线还是组件对象。

## 适用场景

- 新项目首次接入 iconify 图标体系
- 老项目希望统一图标渲染入口，减少各处重复封装
- 需要兼容旧 `IconXxx` 命名，同时支持新式 `collection/name`、`collection:name`
- 菜单、路由、配置驱动场景需要返回 `Component` 类型图标

## 核心原则 [CRITICAL]

1. 统一出口：业务代码优先通过 `ReIcon` 导出使用，不要各处二次封装 `@iconify/vue`
2. 离线优先：高频图标优先离线映射，长尾图标再走在线
3. 配置驱动优先用 `useRenderIcon`：菜单、路由、表格配置统一返回组件
4. 保留兼容层：旧 `IconXxx` 仅做兼容，不作为新代码首选

## 可直接使用的请求

- 「给当前 Vite + Vue 3 后台接入 Pure-Admin 风格图标。在一个页面演示离线、在线和菜单配置用法，跑项目现有检查。」交付 `ReIcon`、接入记录和验证结果。
- 「这个老后台已经有 ReIcon，只检查菜单图标分流和旧别名是否完整。」按第 8、10 节定位缺口，汇报后停止。
- 「现有 ReIcon 已能正常渲染，给四张卡片的图标加渐变呼吸，并能统一暂停。」从第 14 节进入协调器分支。

只更换站点 favicon 或单个图标时，沿用项目现有入口。

## 执行入口

1. 先看目标包的依赖清单、Vite 插件、类型配置、应用入口和现有 `ReIcon`。功能已齐全时复用现状。用户只要求检查时，记录缺口和证据后停止。
2. 按第 1 节选来源。已有可运行实现时按其依赖关系复制或就地复用，保留现有导出与注册。无可用实现时按第 5 节复制随附模板。
3. 按第 2、3、5、6 节合并依赖、插件和注册，再用第 7 节示例覆盖一条真实入口。保留旧别名与现有插件及其配置。
4. 按第 8、10 节检查。用目标包已有的类型检查、构建命令并验证示例，再按第 12 节扩大迁移。仅需动效时从第 14 节接入现有图标，按需读取 [动效 API](references/useIconEffect.md) 和 [协调器](references/breath-coordinator.md)。

## 1. 照抄策略（先定模式） [CRITICAL]

优先使用"照抄 + 最小改造"策略，不要凭记忆重写。

### 1.1 首选来源

1. pure-admin 原方案（架构参考）
2. 你项目里已经落地过的 ReIcon 实码（实施参考）

如果已有可运行的 `src/components/ReIcon`，优先完整复制后做最小改动。

### 1.2 文件映射（必须按表执行）

将来源项目 `src/components/ReIcon` 映射到目标项目同路径：

```plain
来源文件                                  -> 目标文件
src/components/ReIcon/index.ts            -> src/components/ReIcon/index.ts
src/components/ReIcon/type.ts             -> src/components/ReIcon/type.ts
src/components/ReIcon/src/hooks.ts        -> src/components/ReIcon/src/hooks.ts
src/components/ReIcon/src/iconifyIconOffline.ts -> src/components/ReIcon/src/iconifyIconOffline.ts
src/components/ReIcon/src/iconifyIconOnline.ts  -> src/components/ReIcon/src/iconifyIconOnline.ts
src/components/ReIcon/src/offlineIcon.ts  -> src/components/ReIcon/src/offlineIcon.ts
```

来源实现仅包含基础渲染时，这 6 个文件即可完成核心能力。如果来源的 `index.ts` 另有导出，复制时同时核对对应源码与依赖。随附模板的动效导出按第 5 节处理。

### 1.3 只允许改这 4 类内容

1. 路径别名：`@/` 是否存在
2. 入口注册位置：`main.ts` 或 `src/plugins/icon.ts`
3. 离线图标清单：`offlineIcon.ts` 里导入和映射项
4. 历史兼容别名：`IconXxx` 是否需要保留

除上述改动外，不要主动改 API、类型和导出结构。

## 2. 安装依赖

在目标项目安装：

```bash
pnpm add -D @iconify/json @iconify/vue unplugin-icons vite-svg-loader
```

可选工具：

```bash
pnpm add @pureadmin/utils
```

> 如果你采用 `~icons/...` 组件导入方式，`unplugin-icons` 是必需项。

## 3. 配置 Vite 插件

在 `vite.config.ts`（或插件聚合文件）添加 `unplugin-icons`：

```ts
import Icons from "unplugin-icons/vite";

export default defineConfig({
	plugins: [
		vue(),
		Icons({
			compiler: "vue3",
			scale: 1,
		}),
	],
});
```

在现有插件数组中合并 `Icons({ compiler: "vue3", scale: 1 })`。已有 `Icons` 实例时复用并核对 Vue 3 编译设置，保留原插件、加载顺序和其他选项。TypeScript 无法识别 `~icons/...` 时，在目标包的环境声明加入 `/// <reference types="unplugin-icons/types/vue3" />`，或补到现有 `compilerOptions.types`。

## 4. 创建 ReIcon 目录结构

建议结构：

```plain
src/components/ReIcon/
├── index.ts
├── type.ts
└── src/
    ├── iconifyIconOffline.ts
    ├── iconifyIconOnline.ts
    ├── hooks.ts
    └── offlineIcon.ts
```

## 5. 一揽子现成代码（可直接照抄）

模板代码已拆分到 `templates/` 目录，直接按路径复制，不需要手动从文档里摘代码。

```plain
templates/ReIcon/index.ts
templates/ReIcon/type.ts
templates/ReIcon/src/iconifyIconOffline.ts
templates/ReIcon/src/iconifyIconOnline.ts
templates/ReIcon/src/hooks.ts
templates/ReIcon/src/offlineIcon.ts
templates/ReIcon/src/useIconEffect.ts
templates/setup-icon.ts
```

复制规则：

1. `templates/ReIcon/**` -> `src/components/ReIcon/**`
2. `templates/setup-icon.ts` -> `src/plugins/icon.ts`（或合并到你的入口注册文件）
3. 复制后只改"必改项检查"列出的内容

随附的 `index.ts` 导出 `useIconEffect`，复制 `ReIcon/**` 时带上该文件并确保 `gsap` 可在目标包解析。缺少时用 `pnpm add gsap` 补齐。即使当前页面只用基础图标，Vite 也会在构建时解析源码中的 `import("gsap")`。若目标项目限制新增依赖，记录阻塞并停止完整模板接入。

> 如果你希望"一字不动照抄"旧项目，请把旧项目 `offlineIcon.ts` 全量复制过来，再对照模板补齐缺失导出。

## 6. 入口注册（可选但推荐）

在 `src/plugins/icon.ts`（或等价入口）注册：

```ts
import type { App } from "vue";
import { IconifyIconOffline, IconifyIconOnline, registerOfflineIcons } from "@/components/ReIcon";

export function setupIcon(app: App) {
	registerOfflineIcons(app);
	app.component("IconifyIconOffline", IconifyIconOffline);
	app.component("IconifyIconOnline", IconifyIconOnline);
}
```

如果旧项目已大量使用 Element Plus 全局图标别名，不要删除原注册，只新增 iconify 能力。

采用此注册方式时，在目标入口已有的 `createApp` 之后、`app.mount(...)` 之前调用 `setupIcon(app)`。已有等价注册时沿用，核对同名别名对应的图标。复制 `templates/setup-icon.ts` 后，解析目标路径别名并删除模板专用的 `@ts-ignore`。

## 7. 业务使用规范

### 7.1 模板直出（离线）

```vue
<IconifyIconOffline icon="ep/menu" width="18" height="18" />
```

### 7.2 模板直出（在线）

```vue
<IconifyIconOnline icon="ri:home-4-line" width="18" height="18" />
```

### 7.3 配置驱动（菜单/路由/表格）

```ts
import { useRenderIcon } from "@/components/ReIcon";

const iconComp = useRenderIcon("ep/setting", { width: "18px", height: "18px" });
```

### 7.4 菜单配置约定

菜单项 `icon` 可直接写：

- 旧别名：`IconUser`
- 离线字符串：`ep/setting`
- 在线字符串：`ri:shield-user-line`

渲染层统一走 `useRenderIcon`，不要在菜单组件内部再写一套 icon 分流逻辑。

## 8. 必改项检查（照抄后立刻检查） [CRITICAL]

1. `~icons/...` 导入是否生效（未生效通常是漏配 `unplugin-icons`）
2. 路径别名 `@/components/ReIcon` 是否可解析
3. `registerOfflineIcons(app)` 是否在应用启动阶段执行
4. 旧页面如果用 `IconXxx`，对应 alias 是否存在

## 9. 离线图标扩充策略

仅在以下情况扩充 `offlineIcon.ts`：

- 同一在线图标在后台高频复用
- 对网络依赖敏感（内网或弱网）
- 希望字符串在 `useRenderIcon` 中稳定命中离线路径

扩充步骤：

1. 导入图标：`import EpXxx from "~icons/ep/xxx"`
2. 新增映射：`offlineIcons["ep/xxx"] = markRaw(EpXxx)`
3. 必要时补兼容别名：`aliasIcons.IconXxx = offlineIcons["ep/xxx"]`

## 10. 验证清单

- [ ] `vite.config.ts` 已启用 `unplugin-icons`
- [ ] `ReIcon` 目录和导出结构完整
- [ ] `useRenderIcon` 可同时处理组件、离线字符串、在线字符串
- [ ] 旧 `IconXxx` 页面未被破坏
- [ ] 菜单/路由等配置驱动场景可正常渲染图标
- [ ] 至少有一个示例页覆盖四种用法（旧别名、离线、在线、hook）

类型检查和构建分别以目标包命令及退出码为准。运行示例，确认旧别名、离线图标与 `useRenderIcon` 返回的组件能渲染，并在网络可用时确认在线图标。若构建、类型检查或示例失败，记录受影响项与错误，暂停批量迁移。若检查未运行，报告对应的未验证项。

保留目标包的类型校验选项，包括 `noUncheckedIndexedAccess`。若复用的旧版 `useIconEffect.ts` 在 `resolveDirection` 报 `TS2322`，可对照随附模板检查预设方向表的键类型与默认方向。

## 11. 常见坑位 [CRITICAL]

1. 误删原有注释和说明：集成改造要用最小补丁，不要整文件覆盖导致信息丢失
2. 样式类名过宽：示例页避免 `.icon-title` 这类容易冲突的命名，使用更局部语义类名
3. 误把兼容层当规范：`IconXxx` 只保兼容，新代码优先 `ep/menu`、`ri:...`、`useRenderIcon`
4. 在业务层重复封装：不要绕开 `ReIcon` 再造一套 `renderIcon`

## 12. 推荐落地顺序（10 分钟）

1. 依赖安装 + Vite 插件
2. 按映射表复制 6 个 `ReIcon` 文件
3. 入口注册（保留旧别名）
4. 选一个菜单或示例页接入 `useRenderIcon`
5. 完成验证清单后，再批量迁移业务页面

## 13. 参考来源

- Pure-Admin Icon 方案调研报告： https://01s-11comm-doc.ruan-cat.com/docs/reports/25-1114-pure-admin-icon-solution-research.md
- Iconify 图标检索： https://icon-sets.iconify.design/
- Iconify 官方文档： https://iconify.design/

## 14. 图标动效与渐变（useIconEffect）

为 Iconify SVG 图标注入多色渐变填充和呼吸动画（发光 + 缩放）。

### 快速开始

```bash
# GSAP 策略需要安装
pnpm add gsap
```

```vue
<script setup lang="ts">
import { ref } from "vue";
import { useIconEffect } from "@/components/ReIcon";

const iconRef = ref<HTMLElement | null>(null);
useIconEffect({
	target: iconRef,
	gradient: {
		stops: [
			{ offset: "0%", color: "#3cd8ff" },
			{ offset: "100%", color: "#2f73ff" },
		],
	},
	breath: {
		strategy: "gsap",
		gsap: { scale: [1, 1.12], duration: 2.2, ease: "sine.inOut" },
	},
});
</script>
```

### 详细文档

完整的 API 参考、渐变注入原理、三层动画策略选择、CSS 方案、多卡片场景、全局协调器、已知约束与坑位等详细内容，见以下 reference 文件：

| reference 文件                     | 内容                                                                                                   | 何时阅读                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `references/useIconEffect.md`      | 完整 API 参考、渐变注入核心原理、三层动画策略（GSAP/CSS/Auto）、CSS 方案、策略选择指南、已知约束与坑位 | 需要使用 useIconEffect 时    |
| `references/breath-coordinator.md` | 全局协调器模式（Pinia/Composable）、按实例独立使用的代价量化、决策树、与 KeepAlive 配合                | ≥4 实例或需要全局暂停/恢复时 |

### 模板文件

| 模板文件                                    | 说明                                          |
| ------------------------------------------- | --------------------------------------------- |
| `templates/ReIcon/src/useIconEffect.ts`     | useIconEffect composable 源码                 |
| `templates/ReIcon/type.ts`                  | 类型定义（GradientStop、IconBreathConfig 等） |
| `templates/breathCoordinator.pinia.ts`      | 全局协调器 — Pinia Store 版本                 |
| `templates/breathCoordinator.composable.ts` | 全局协调器 — 纯 Composable 版本               |
