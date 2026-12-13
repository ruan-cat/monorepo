---
name: nitro-api-development
description: >-
  使用 Nitro v3 框架和 H3 编写服务端 API 的技能。适用于初始化纯后端 Nitro 项目、
  为 Vite 项目赋予全栈能力、编写符合规范的 CRUD 接口、以及使用 Drizzle ORM
  进行数据库交互。当需要开发新的 Nitro 接口、初始化 Nitro 配置、
  咨询 Nitro 开发规范，或需要读取 GitHub 上 antfu/skills 的 nitro 原文时使用。
metadata:
  author: github.com/ruan-cat/monorepo
  version: "1.1.2"
  dependencies: "https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/SKILL.md"
---

# Nitro v3 接口开发技能规范

本技能用于指导使用 Nitro v3 框架编写服务端接口，包括项目初始化、配置、接口编写规范、数据库交互和多平台部署等完整流程。

## 上游技能 [CRITICAL]

写作、改配置或排障之前，先读取上游索引原文。当前任务碰到几个主题，就按索引表各读一份对应的 reference。不要读取这次任务没有碰到的 reference，也不要用本机已经安装的同名技能代替这些读取。

索引：

https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/SKILL.md

索引正文是一张表，reference 用相对路径。把相对路径接到 `https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/` 后面。路由任务读 `https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/references/core-routing.md`。缓存、KV、任务、WebSocket、数据库、OpenAPI、部署、迁移各自只读表中对应的那一个文件。

GitHub 网页地址换成原文地址再读：把 `https://github.com/<owner>/<repo>/blob/<ref>/<path>` 换成 `https://raw.githubusercontent.com/<owner>/<repo>/<ref>/<path>`。这次上游固定是 `antfu/skills` 的 `main`。只打开索引里、本次任务碰到的那些文件。

回复里写出实际读过的 raw URL。索引读不到时，继续执行本技能已有章节，并写上打不开的 URL。某一份 reference 读不到时，不要凭记忆补写那个主题的上游 API；本技能已经写明的规则继续执行，并写上打不开的 URL。

上游索引生成于 2026-09-25，对应 Nitro v3 beta `3.0.260903`。本技能没有写的框架能力按上游原文做：route rules、缓存、KV、任务、WebSocket、资源、渲染、插件、部署预设、v2 到 v3 迁移。这些主题仍要满足下面的冲突表。

### 冲突以本技能为准

上游原文与下表冲突时，按下表「本技能」列写。

| 主题              | 上游原文                                                                                                               | 本技能                                                                                                                                           |
| :---------------- | :--------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| 处理器导入        | `import { defineHandler } from "nitro"`                                                                                | `import { defineHandler, readBody } from "nitro/h3"`                                                                                             |
| 请求体            | 写明 H3 v2 已去掉 `readBody`，改用 `event.req.json()`、`text()`、`formData()`                                          | 继续使用 `readBody`。细则见 [references/request-params-handling.md](references/request-params-handling.md)                                       |
| 响应与错误        | 示例直接返回业务对象，失败抛 `HTTPError`                                                                               | 返回 `ApiResponse` / `PageData`。handler 使用 try-catch，失败返回 `ApiResponse<null>`                                                            |
| 数据库            | `experimental.database` 与 `useDatabase()`（`nitro/database`，db0）                                                    | Drizzle ORM 与 `useDb(event)`。禁止在模块顶层创建连接                                                                                            |
| OpenAPI           | 默认 `/_openapi.json`、`/_scalar`、`/_swagger`；production 默认关闭；示例把 version 写成字面量，并用 `defineRouteMeta` | 按 10.3：`/openapi.json`、`/scalar`、`production: "prerender"`、`version: pkg.version`。`defineRouteMeta` 不替换这套配置，也不替换 `ApiResponse` |
| compatibilityDate | 描述为单个 `YYYY-MM-DD`，也可用 `NITRO_COMPATIBILITY_DATE`                                                             | 对象形式，同时保留 cloudflare 与 vercel，日期 `2024-09-19`，并保留官方链接注释                                                                   |
| imports           | 写明 v3 已删除 `imports` 选项                                                                                          | `nitro.config.ts` 模板继续保留 `imports: false`                                                                                                  |
| 配置文件位置      | 用 Vite 构建时，把 Nitro 选项放进 `vite.config.ts` 的 `nitro` 键                                                       | `nitro()` 放进 Vite 插件。本技能要求的配置仍写在 `nitro.config.ts`                                                                               |

两边一致的部分保持原样：包名是 `nitro`，处理器用 `defineHandler`，关闭自动导入，`serverDir` 必须显式设置。本技能模板中的值是 `serverDir: "server"`。`getQuery` 等 H3 工具从 `nitro/h3` 导入。

表中没有的新冲突，仍以本技能已经写下的项目规范为准，并在回复里写明冲突的两边。

## 1. 适用场景

- **纯后端 Nitro 项目初始化**：对非 Vite 的 Node.js 项目，初始化 Nitro 示例代码和配置
- **Vite 项目全栈化**：对 Vite 项目，初始化 Nitro 接口和配置，赋予全栈能力
- **接口开发与维护**：按规范编写 Nitro v3 格式的接口代码
- **Mock 数据迁移到真实数据库**：将旧的 Mock 接口迁移到 Drizzle ORM + 真实数据库
- **多平台部署**：适配 Cloudflare Worker、Vercel 等平台的环境变量和数据库连接

## 2. 核心原则 [CRITICAL]

1. **框架 （Framework）**: 使用 **Nitro v3** 和 **H3** 事件处理器 (`defineHandler`)。
2. **数据库 （Database）**: 推荐使用 **Drizzle ORM** 进行所有数据库交互。新开发**不建议使用 Mock JSON 文件**。
3. **响应格式 （Response Format）**: 必须严格遵循 `ApiResponse` 和 `PageData` 结构返回 `{ success, code, message, data }`。类型定义参见 [templates/types.ts](templates/types.ts)。
4. **错误处理 （Error Handling）**: 所有 Handler **必须**使用 `try-catch` 包裹全部业务逻辑，catch 块返回标准化错误响应。
5. **无状态 （Stateless）**: 保持 API 处理器无状态，所有数据持久化必须通过数据库。

## 3. 核心依赖

```bash
# Nitro v3 核心包
pnpm add nitro

# 数据库相关（可选，推荐）
pnpm add drizzle-orm
pnpm add -D drizzle-kit

# 参数验证（可选，推荐）
pnpm add zod

# 日志工具（可选）
pnpm add consola
```

> 项目目录结构（扁平 / 模块化两种形态）与「文件路径即 API 路由」映射规则逐字下沉至 [`references/directory-structure.md`](references/directory-structure.md)；创建目录与命名接口文件前先读取。

## 5. 接口编写规范 [CRITICAL]

### 5.1 导入模块规范

```typescript
// ✅ 必须从 nitro/h3 导入，不是 h3
import { defineHandler, readBody } from "nitro/h3";

// ✅ 使用 defineHandler，不是 defineEventHandler
export default defineHandler(async (event) => {
	// ...
});
```

> 上游索引把 `defineHandler` 放在 `"nitro"`，并写 H3 v2 已去掉 `readBody`。这里仍从 `nitro/h3` 导入 `defineHandler` 与 `readBody`。见「上游技能」。

### 5.2 返回值类型约束

仅 `import type { ApiResponse }` 是**不够的**——这只是一个死导入，TypeScript **不会**检查返回值结构。

**必须**将 `ApiResponse` 用作响应变量的**类型注解 （type annotation）**：

```typescript
// ❌ 错误：仅导入类型，直接返回字面量 → TypeScript 不做任何检查
import type { ApiResponse } from "./types";
return { success: true, code: 200, msg: "ok", data: result }; // msg 拼错也不会报错

// ✅ 正确：用类型注解标注响应变量 → TypeScript 会严格检查每个字段
import type { ApiResponse } from "./types";
const response: ApiResponse<typeof result> = {
	success: true,
	code: 200,
	message: "ok",
	data: result,
};
return response; // 如果字段名/类型不符合 ApiResponse，编译期立即报错
```

### 5.3 按端点类型的类型注解规则

| 端点类型                         |                  类型注解写法                  |
| :------------------------------- | :--------------------------------------------: |
| 分页列表（list）                 | `ApiResponse<PageData<(typeof data)[number]>>` |
| 单条数据（detail/create/update） |          `ApiResponse<typeof result>`          |
| 无数据返回（delete）             |              `ApiResponse<null>`               |
| 错误响应（catch 块）             |              `ApiResponse<null>`               |

> `(typeof data)[number]` 自动从 Drizzle 查询结果数组推断行类型，无需额外导入实体类型。

## 6. 开发工作流

1. **定义路由 （Define Route）**: 在 `server/api/` 或 `server/routes/` 创建文件。文件路径即 API 路由。
2. **实现处理器 （Implement Handler）**: 使用 `defineHandler` 定义处理函数，**必须**使用 `try-catch` 包裹。
3. **导入类型约束 （Import Types）**: 从你的类型文件导入 `ApiResponse`（列表接口额外导入 `PageData`）。
4. **查询数据库 （Query Database）**: 导入 `db` 与 schema，使用 Drizzle 查询构建器。
5. **返回数据 （Return Data）**: 确保返回对象严格符合 `ApiResponse<T>` 结构。

### 6.1 纯 Nitro v3 favicon 路由

纯 Nitro API 的 favicon 实现、浏览器 fallback 和配套测试见 [references/favicon.md](references/favicon.md)。核心边界是：图标放在 `public/favicon.svg`，`server/routes/favicon.ico.get.ts` 返回 `redirect("/favicon.svg", 302)`，并在 `tests/favicon-route.test.ts` 锁定重定向契约。

## 7. 时间字段格式化

### 7.1 核心原则

数据库 Schema 中的时间字段使用 Drizzle `timestamp` 类型，TypeScript 推断为 `Date` 类型。前端展示需要 `string` 类型。**API Handler 负责时间字段的格式化转换**。

### 7.2 使用 formatDateTime 工具函数

**必须**使用共享的时间格式化工具函数（参见 [templates/format-date.ts](templates/format-date.ts)），**禁止**在 Handler 内重复定义格式化函数。

```typescript
import { formatDateTime } from "server/utils/format-date"; // 根据你的项目结构调整

const list = data.map((item) => ({
	id: item.id,
	name: item.name,
	createTime: formatDateTime(item.createTime),
	updateTime: formatDateTime(item.updateTime),
}));
```

## 8. 类型回填 （Type Recovery）

当 `readValidatedBody` 的类型推导不足以满足 Drizzle `values()` 的严格类型要求时，必须显式回填 Insert 类型。

```typescript
// 从你的 Schema 文件导入 Insert 类型
import type { NewYourEntity } from "./schema";

const body = (await readValidatedBody(
	event,
	insertSchema.parse,
)) as unknown as NewYourEntity;
const result = await db.insert(table).values(body).returning();
```

## 9. 多平台数据库连接

> **本节基于 Cloudflare Worker 环境下排查真实严重 Bug 后沉淀的核心经验。**

### 9.1 核心原则：永远通过 `useDb(event)` 获取数据库实例

> 上游 `references/features-database.md` 使用 `useDatabase()` 与 db0。数据库仍按本节使用 Drizzle 与 `useDb(event)`。

**严禁**在模块顶层或全局作用域直接创建 Drizzle 数据库连接实例：

```typescript
// ❌ 错误：模块顶层创建，Cloudflare Worker 环境下 process.env 为空
const db = drizzle(neon(process.env.DATABASE_URL!));

// ✅ 正确：在每个 handler 内通过 event 动态获取
export default defineHandler(async (event) => {
	const db = useDb(event); // 内部自动处理多平台环境变量
	return await db.select().from(table);
});
```

### 9.2 Cloudflare Worker 的核心陷阱

在 Nitro v3 + Cloudflare Worker 环境中，**`event.context.cloudflare.env` 不存在**。
正确路径必须是 **`event.req.runtime?.cloudflare?.env`**（Nitro v3 官方确认路径）。

**详细内容请参考**：[references/cloudflare-env-database.md](references/cloudflare-env-database.md)

## 10. Nitro 配置

### 10.1 最短执行路径 [CRITICAL]

先只完成以下路由，再进入目录、接口、数据库或部署章节。不要从 10.5 的 Cloudflare 片段开始新建 `nitro.config.ts`。

1. 读取 `package.json` 的 scripts 与依赖；存在 `vite.config.*` 时，再读取该文件。
2. 按 10.2 的判定表选择唯一分支：Vite 全栈、纯 Nitro API，或停止并向用户确认。
3. **纯 Nitro API**：以 10.3 的完整配置为唯一复制起点；再按需要合并 10.5 的部署片段。
4. **Vite 全栈**：按 10.4 把 `nitro()` 加入已有 Vite 配置；不要误套用纯 API 的 OpenAPI 配置。
5. 仅在纯 Nitro API 分支完成后，执行 10.3 的快速核对。

### 10.2 项目类型判定 [CRITICAL]

配置前必须先判断项目是 **Vite 全栈项目** 还是 **纯 Nitro API 项目**，不能因为仓库中同时出现 `server/` 目录就直接套用其中一种配置。

| 已确认的证据                                                                      | 选择的分支   | 下一步           |
| :-------------------------------------------------------------------------------- | :----------- | :--------------- |
| `vite.config.*` 导入并使用 `nitro/vite` 的 `nitro()`                              | Vite 全栈    | 按 10.4 集成     |
| scripts 以 `nitro dev` / `nitro build` 启动和构建，且不存在上述 `nitro/vite` 集成 | 纯 Nitro API | 按 10.3 完整配置 |
| 同时满足两类证据、只有 `vite` 依赖、或 scripts/配置用途无法确认                   | 不判定       | 停止并向用户确认 |

不要仅凭 `server/` 目录、单独安装了 `vite`，或单独安装了 `nitro` 判定项目类型。

### 10.3 纯 Nitro API 基础配置 [CRITICAL]

> 上游 OpenAPI 默认是 `/_openapi.json` 与 `/_scalar`，production 默认关闭，示例把 version 写成字面量。本节的路径、`prerender` 与 `pkg.version` 保持不变。`compatibilityDate` 保持对象形式。`imports: false` 保留。

纯 Nitro API 项目的 `nitro.config.ts` 必须从 `package.json` 读取版本号，并固定启用 OpenAPI、`/openapi.json` 与 `/scalar`。如果 `package.json` 没有 `version`，先在该文件补充有效的 SemVer 版本（项目没有既有发版约定时使用 `0.1.0`），再使用 `pkg.version`；不得在配置中写死文档版本。`openAPI.meta.title` 与 `description` 必须改为当前项目的名称和接口用途，不能保留示例文本。

`compatibilityDate` **必须**使用包含部署平台的对象形式，并保留每个部署平台官方说明链接的行内注释。禁止退化为单字符串，即使当前只部署一个平台也仍保留 Cloudflare 与 Vercel 两项，以便人类阅读、学习和后续维护。

```typescript
import { defineConfig } from "nitro";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
	serverDir: "server",
	imports: false,
	compatibilityDate: {
		// https://v3.nitro.build/deploy/providers/cloudflare
		cloudflare: "2024-09-19",
		// https://nitro.build/deploy/providers/vercel#observability
		vercel: "2024-09-19",
	},
	experimental: {
		openAPI: true,
	},
	openAPI: {
		meta: {
			title: "your-project API",
			description: "Nitro v3 接口文档",
			version: pkg.version,
		},
		production: "prerender",
		route: "/openapi.json",
		ui: {
			scalar: {
				route: "/scalar",
			},
		},
	},
	devServer: {
		port: 3000,
	},
});
```

完成纯 API 配置后，只做以下两项快速核对，避免引入专用脚本或测试工程：

```bash
node -p "require('./package.json').version"
rg -n "compatibilityDate|cloudflare:|vercel:|openAPI:|version: pkg.version|/openapi.json|/scalar" nitro.config.ts
```

第一条命令必须输出有效版本；第二条命令的输出必须包含上述配置键。命令不替代人工检查 `compatibilityDate` 的两个官方链接注释。

> **CRITICAL：Nitro v3 的 `serverDir` 配置陷阱**
>
> Nitro v3 默认从项目根目录扫描 `routes/`、`plugins/` 和 `middleware/`。当服务端代码放在 `server/` 子目录时，必须在 `nitro.config.ts` 中设置 `serverDir: "server"`；否则这些路由不会被构建打包，构建产物中不包含端点，访问时会全部返回 404。Nitro v2 默认扫描 `server/`，升级到 v3 时尤其容易遗漏此配置。

### 10.4 Vite 集成

```typescript
// vite.config.ts
import { nitro } from "nitro/vite";

export default defineConfig({
	plugins: [
		// 其他插件...
		nitro(),
	],
});
```

### 10.5 Cloudflare 部署配置片段

把下列键**合并到现有的** `defineConfig({ ... })` 内；这不是独立的 `nitro.config.ts`，不能单独复制。纯 Nitro API 项目必须从 10.3 的完整配置开始，再合并本片段，因此不会遗漏 OpenAPI、`pkg.version` 或 `compatibilityDate`。

```typescript
cloudflare: {
	deployConfig: true,
	nodeCompat: true,
	wrangler: {
		name: "your-project-name",
	},
},
// 如果使用 cloudflare:workers 动态导入
rollupConfig: {
	external: ["cloudflare:workers"],
},
```

> 常见陷阱速览与正误对照表逐字下沉至 [`references/common-pitfalls.md`](references/common-pitfalls.md)；排障或 review 时先读取，与正文冲突时以正文 CRITICAL 规则为准。

## 13. 项目初始化检查清单

### 13.1 纯后端项目

- [ ] 按 10.2 的判定表确认这是纯 Nitro API 项目，而非 Vite 全栈项目
- [ ] 安装 `nitro` 依赖包
- [ ] 创建 `server/routes/` 目录结构
- [ ] 创建 `nitro.config.ts` 配置文件
- [ ] 核对 `nitro.config.ts` 已设置 `serverDir: "server"`，确保 `server/` 下的路由、插件和中间件会被构建打包
- [ ] 核对 `compatibilityDate` 是带 Cloudflare、Vercel 平台键和官方链接注释的对象，不是单字符串
- [ ] 确认 `package.json` 具有有效 `version`，并通过 `pkg.version` 设置 `openAPI.meta.version`
- [ ] 启用 `experimental.openAPI`，配置 `/openapi.json` 和 `/scalar`，并为 `openAPI.meta` 填写项目对应的标题和说明
- [ ] 添加开发和构建脚本到 `package.json`
- [ ] 创建 `server/types/` 并复制 [templates/types.ts](templates/types.ts) 中的类型定义

### 13.2 Vite 项目全栈化

- [ ] 按 10.2 的判定表确认由 Vite 负责前端构建，再采用 `nitro/vite` 集成方式
- [ ] 安装 `nitro` 依赖包
- [ ] 在 Vite 插件配置中添加 `nitro()` 插件
- [ ] 创建 `server/` 目录结构
- [ ] 创建 `nitro.config.ts` 配置文件
- [ ] 核对 `nitro.config.ts` 已设置 `serverDir: "server"`，确保 `server/` 下的路由、插件和中间件会被构建打包
- [ ] 创建 `server/types/` 并复制 [templates/types.ts](templates/types.ts) 中的类型定义

### 13.3 数据库集成

- [ ] 安装 `drizzle-orm` 和对应的数据库驱动
- [ ] 安装 `drizzle-kit`（开发依赖）
- [ ] 创建 `server/db/index.ts`（参考 [references/cloudflare-env-database.md](references/cloudflare-env-database.md) 中的 `useDb` 实现）
- [ ] 创建 `server/db/schema/` 目录并定义数据表
- [ ] 复制 [templates/format-date.ts](templates/format-date.ts) 到 `server/utils/`

## 14. 参考文档

详细的代码模板和参考文档请查阅：

- **可复用类型定义**: [templates/types.ts](templates/types.ts) - `ApiResponse<T>`、`PageData<T>` 等通用类型定义，可直接复制使用
- **时间格式化工具**: [templates/format-date.ts](templates/format-date.ts) - `formatDateTime`、`formatDate` 工具函数
- **API 语法速查**: [references/api-reference.md](references/api-reference.md) - H3 常用函数及模式速查
- **代码示例**: [references/examples.md](references/examples.md) - 标准的 CRUD 处理器示例和响应结构
- **参数处理**: [references/request-params-handling.md](references/request-params-handling.md) - `readBody` 使用、参数清洗和 Zod 校验
- **多平台数据库连接**: [references/cloudflare-env-database.md](references/cloudflare-env-database.md) - Cloudflare Worker 与 Vercel 环境变量获取和数据库连接模式
- **迁移指南**: [references/mock-to-database-migration.md](references/mock-to-database-migration.md) - 从 Mock 数据迁移到真实数据库
- **Mock 模式参考** (Legacy): [references/mock-mode.md](references/mock-mode.md) - Legacy Mock 模式的开发规范（仅用于维护现有接口）
- **接口测试**: [references/vitest-testing.md](references/vitest-testing.md) - Vitest + Nitro 接口测试配置和模板
- **目录结构规范**: [references/directory-structure.md](references/directory-structure.md) - 扁平/模块化目录形态与路径映射规则
- **常见陷阱与正误对照**: [references/common-pitfalls.md](references/common-pitfalls.md) - 14 条陷阱速览与错误/正确写法对照表
- **上游 Nitro 技能**: 先读 https://raw.githubusercontent.com/antfu/skills/main/skills/nitro/SKILL.md ，再按「上游技能」为每个碰到的主题读一份 reference。冲突以本技能为准
- **官方文档**: https://v3.nitro.build/
