---
name: add-favicon
description: >-
  为文档站、前端站点或 monorepo 内多个站点补全或重做 favicon.svg。用户提到
  favicon、浏览器标签页图标、Iconify、Lucide 风格、VitePress/VuePress 文档站、
  public/favicon.svg、head link icon、图标太丑/一团浆糊/不要背景块时必须使用；
  尤其适合批量为多个 VitePress 站点设计本地 SVG favicon，并显式配置 head。
  也处理没有 HTML 页面的纯 Nitro v3 API 服务的 /favicon.ico 重定向和 /favicon.svg 静态资源。单独替换菜单或组件图标不触发。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.1.0"
---

# Add Favicon

## 目标

为站点补全清晰、可读、可维护的本地 `favicon.svg`，并把浏览器真正会读取的 `<link rel="icon">` 配好。

这个技能优先服务文档站和 monorepo 批量站点。它把 Iconify 作为设计灵感来源，但最终资产应落成仓库内的独立 SVG 文件，避免运行时依赖、外链失效和浏览器标签页里出现模糊杂乱的图标。

## 可以直接这样问

- 「这站的标签页图标一直不显示，先查是 public 位置还是 head 的问题，别改文件。」给出实际源目录、配置入口和能取得的证据。
- 「给部署在子路径上的文档站补一个 SVG favicon，现有 ICO 留着。」补本地资源和有效的图标链接，核对构建产物和站点路径。
- 「这几个文档站的标签页图标都像一团线，帮我做成透明底，图案按各站用途区分。」先按指定站点列出映射，再逐站替换并检查。
- 「这是个只有接口的 Nitro v3 服务，浏览器打开时也想显示站点图标。」走纯 API 分支，补静态资源和默认图标请求的重定向。
- 「把导航菜单的 Iconify 图标换成 Lucide 风格。」交给对应前端组件流程。只在涉及浏览器标签页图标时使用本流程。

## 默认设计方向

除非用户明确要求相反，按以下方向设计：

- **Iconify-first**：先从 Iconify 图标库寻找语义和构图灵感，优先参考 `lucide:*` 这类简洁线性图标。
- **Lucide 风格**：透明背景、线性描边、圆角端点、圆角连接、少量路径、足够留白。
- **不加背景块**：默认不要黑色圆底、深色方块、渐变底、阴影底、装饰圆盘。用户已经表达过“直接展示 icon 更好看”。
- **最多 2 色**：通常 1 个主色足够；第二色只用于强调，不要做彩虹、渐变或多色插画。
- **小尺寸可读**：以浏览器 16 px favicon 为标准倒推复杂度。看不清的细节应删掉或合并。
- **无文字优先**：避免字母、缩写和长文本。favicon 里文字通常会糊成一团。

## 工作流程

按下面的顺序执行。先用现有脚本和配置定位源目录、公共资源目录及实际生效的入口，再决定写入。只读请求停在定位和取证，可报告建议改动。多站点先完成第 6 步的映射表再写入。纯 Nitro v3 API 在第 2 步落实静态资源及 fallback，跳过 HTML head，仍要做 SVG 和验证步骤。只替换图形时，先核实现有链接，链接已正确就保留配置。

### 1. 发现站点与配置

先确认用户要处理的是单个站点还是批量站点。对 monorepo，优先用仓库结构发现：

```bash
rg --files | rg '(^|/)\.vitepress/config\.(ts|mts|js|mjs)$'
rg --files | rg '(^|/)package\.json$'
```

读取每个站点的：

- VitePress/VuePress 配置文件
- 站点标题、包名、README 或首页
- 现有 `public/favicon.svg`
- 现有 `head` 配置
- 用户指定的站点清单和排除项

如果用户明确给了站点清单，以用户清单为准；如果发现额外站点，先列入候选，不要擅自扩大范围。

### 2. 确认 favicon 放置路径

不要凭经验把文件放到 `.vitepress/public/favicon.svg`。VitePress 默认公共资源目录通常是站点源目录下的 `public`：

```plain
<vitepress-source-root>/public/favicon.svg
```

例如：

```plain
packages/utils/src/public/favicon.svg
packages/claude-notifier/src/docs/public/favicon.svg
packages/vitepress-preset-config/src/docs/public/favicon.svg
```

只有当项目已有配置或文档明确把 public 目录改到 `.vitepress/public` 时，才使用 `.vitepress/public/favicon.svg`。

判断方法：

- 看 VitePress 命令里的 root，例如 `vitepress build src` 表示源目录是 `src`，公共目录通常是 `src/public`。
- 看现有构建产物是否会把 `public/favicon.svg` 复制到 `.vitepress/dist/favicon.svg`。
- 看 config 中是否有自定义 `srcDir`、`outDir` 或 public 相关配置。

#### 纯 Nitro v3 API 项目

纯 Nitro API 没有 HTML `head` 可注入。将 `favicon.svg` 放在项目根目录的 `public/favicon.svg`，再增加浏览器默认 `/favicon.ico` fallback：

```typescript
import { defineHandler, redirect } from "nitro/h3";

export default defineHandler(() => redirect("/favicon.svg", 302));
```

文件应为 `server/routes/favicon.ico.get.ts`；Nitro v3 使用 `redirect`，不要再使用已弃用的 `sendRedirect`。为该路由在 `tests/favicon-route.test.ts` 增加 `describe`/`test`，断言 `302` 和 `Location: /favicon.svg`，并在构建后检查 `.output/public/favicon.svg`。

### 3. 配置 head

在站点配置里显式加入 favicon：

```ts
head: [["link", { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }]],
```

遵循项目现有 config 写法：

- 如果已有 `head`，只追加缺失的 favicon 条目，避免重复。
- 如果配置通过 `setUserConfig()`、`defineConfig()` 或自定义 wrapper 生成，沿用现有 wrapper，不改架构。
- 如果已有 png/ico favicon，除非用户要求迁移，优先保留并补充 SVG；不要无故删除旧资产。

子路径部署时，先查现有配置如何处理 `base`，再以生成 HTML 中的实际 `href` 验证。链接应指向能够访问的 SVG，确保站点前缀只出现一次。已有同一 SVG 的有效条目直接复用，错误条目就地修正，复跑时无需新增同一条目。

### 4. 选择图标语义

为每个站点选择不同图标，但保持统一风格。选择逻辑：

| 站点语义           | Iconify/Lucide 灵感                                                  |
| ------------------ | -------------------------------------------------------------------- |
| 工具包、通用工具   | `lucide:wrench`, `lucide:settings`, `lucide:blocks`                  |
| 部署、Vercel、发布 | `lucide:cloud-upload`, `lucide:rocket`, `lucide:upload-cloud`        |
| 通知、提醒         | `lucide:bell`, `lucide:message-circle`                               |
| 域名、网络、站点   | `lucide:globe`, `lucide:network`                                     |
| 配置、预设、模板   | `lucide:sliders-horizontal`, `lucide:badge-check`, `lucide:settings` |
| 测试、实验、样例   | `lucide:flask-conical`, `lucide:test-tube`                           |
| 文档、知识库       | `lucide:book-open`, `lucide:file-text`                               |

同一批站点内避免重复图标，除非两个站点确实语义相同。

### 5. 写 SVG

最终 SVG 应是本地文件，建议结构：

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
  <path
    d="..."
    stroke="#2563eb"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="2.6"
  />
</svg>
```

设计约束：

- `viewBox` 用 `0 0 32 32`，便于为 favicon 加粗和留白。
- `stroke-width` 通常在 `2.4` 到 `3` 之间；16 px 下仍要清楚。
- 删除太细、太密、太多交叉的小细节。
- 不使用 `filter`、复杂 mask、渐变、大面积背景、嵌入图片。
- 不使用外链、`<script>`、事件属性或不必要的 metadata。
- 如果从 Iconify/Lucide 借鉴路径，必须按 favicon 尺寸重新简化、加粗、调整留白，而不是原样复制复杂图标。

### 6. 批量实施策略

批量处理时先产出一张映射表，再改文件：

```plain
站点 | public 路径 | config 路径 | 图标语义 | 主色
```

实施顺序：

1. 找全目标站点。
2. 为每个站点定语义图标和颜色。
3. 写入本地 `public/favicon.svg`。
4. 在对应 config 里添加 `head`。
5. 构建或做最小校验。
6. 抽查构建产物和线上路径。

### 7. 验证

至少做这些检查：

```bash
rg -n "favicon.svg|rel: \"icon\"|rel=\"icon\"" <目标配置和构建产物>
```

对 VitePress，优先验证：

- `public/favicon.svg` 存在。
- 构建后 `.vitepress/dist/favicon.svg` 存在。
- 构建后 `index.html` 内包含 `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`。

对纯 Nitro v3 API，额外验证 `GET /favicon.ico` 返回 `302` 且 `Location` 指向 `/favicon.svg`，`GET /favicon.svg` 返回 `200` 和 `image/svg+xml`。

如果站点已经部署，额外验证：

```bash
curl -I https://example.com/favicon.svg
curl -s https://example.com/ | rg 'favicon|rel="icon"|image/svg\+xml'
```

如果用户要求视觉展示，使用可用的浏览器 MCP 或生成本地预览页展示候选。展示时重点看 16 px、24 px、32 px 三种尺寸，不只看放大图。

按实际取得的证据报告结果：

- 源码检查确认资源路径、活动配置或 Nitro 路由。若入口不明确，先给出已找到的候选和缺失依据，再决定能否写入。
- 构建检查使用站点当前的构建脚本和实际输出目录。若依赖缺失或构建失败，保留静态检查结果，标明失败步骤及未验证项。
- 本地 HTTP 检查确认最终图标 URL、状态和内容类型。纯 Nitro 分别核对重定向和 SVG 响应。
- 如有视觉预览，记录实际查看的尺寸和可读性。已有线上环境时，按生成链接对应的部署路径检查 HTML 和图标响应。仅验证现有环境，部署和发布需要单独指令。

## 输出给用户的内容

完成后用简短清单说明：

- 处理了哪些站点。
- 每个站点使用的图标语义。
- favicon 文件路径和 config 路径。
- 跑了哪些验证。
- 如果线上未生效，说明是部署未更新、缓存或域名 alias 问题，不要把“本地已配置”和“线上已生效”混为一谈。

## 常见错误

- 把 `favicon.svg` 放进 `.vitepress/public`，但项目实际源目录是 `src` 或 `docs`，导致构建产物没有 favicon。
- 给每个图标都套黑色圆底或深色方块，浏览器标签页里显得沉重。
- 直接复制复杂 Iconify SVG，16 px 下看起来像一团线。
- 只写 SVG 文件，不配置 `head`，依赖浏览器猜测路径。
- 纯 Nitro 项目只添加 `public/favicon.svg`，没有提供 `/favicon.ico` fallback，浏览器仍会显示默认图标。
- 在 Nitro v3 继续使用已弃用的 `sendRedirect`，应改为返回 `redirect(location, status)`。
- 批量站点使用同一个图标，失去项目语义。
- 部署后不验证 `/favicon.svg`，导致本地正确但线上仍是 404。
