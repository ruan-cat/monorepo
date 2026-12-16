# 把逐页重复工作移到建库、每个渲染器或每个分区

以下是 Nuxt Content 3.17.0 与固定展开的文档侧栏案例。示例用合成路径，按实际版本、组件标记和集合结构调整。只共享同一构建快照的公开只读内容。需要用户身份、租户、权限、请求头或实时数据时，保留原路径。服务端跨请求共享会串页，不能直接移入常驻 API。

## ① 正文查询先查执行计划

从页面的 `queryCollection(collection).path(route.path).first()` 追踪实际 SQL。在隔离的构建数据库副本上，对同一批存在、缺失及有别名的路径比较计划。示例表名与列名只代表该版本。

```sql
EXPLAIN QUERY PLAN
SELECT * FROM _content_docs WHERE path = '/guide/a' ORDER BY stem ASC LIMIT 1;
```

如果同时看到 `SCAN` 和 `USE TEMP B-TREE FOR ORDER BY`，在 `content.config.mjs` 的集合定义中增加与查询顺序匹配的非唯一索引。以下片段假定旧集合的 `indexes` 为空。原有索引需保留并去重。

```js
const fast = process.env.DOCS_FAST_PRERENDER === "1";
const docs = {
	...originalDocs,
	indexes: fast ? [{ columns: ["path", "stem"] }] : originalDocs.indexes,
};
```

把 `docs` 放回 `collections`。先等值过滤 path，再在命中范围内按 stem 排序。检查计划是否使用 `SEARCH ... USING INDEX`，比较读取结果、建库时间、数据库体积和导出后的运行时查询。一次 80 条路径的微基准平均从 27.19 ms 降到 0.177 ms。换了过滤列、排序规则或内容模型就重新测，不能把查询倍数当成整站倍数。

## ② 每个渲染器只生成一次上下篇表

先确认 [该版本的导航拍平规则](https://github.com/nuxt/content/blob/v3.17.0/src/runtime/internal/surround.ts)。对目录占位符要保留其子页，同路径首页只计一次。保留原查询的排序和字段。将下面的工厂放在 `prerender-surround.ts` 一类只负责预计算的模块里。

```js
function flatten(items) {
	return items.flatMap((item) => {
		const children = flatten(item.children ?? []);
		if (item.page === false || children.some((child) => child.path === item.path)) return children;
		return [{ ...item, children: undefined }, ...children];
	});
}

function createLookup(loadNavigation) {
	let ready;
	return async (path) => {
		ready ??= loadNavigation().then((tree) => {
			const pages = flatten(tree);
			const index = new Map();
			for (const [i, page] of pages.entries()) {
				if (!index.has(page.path)) index.set(page.path, [pages[i - 1] ?? null, pages[i + 1] ?? null]);
			}
			return index;
		});
		return (await ready).get(path);
	};
}
```

在模块顶层创建一次查询函数。`loadNavigation` 异步返回有序树。第一批请求在任何 `await` 之前拿到同一 Promise，异常向构建传播。不要在每个组件的 setup 中重新创建它。每个实际参与的独立线程仍会各建一次。

```ts
// prerender-surround.ts，复用本项目已有的 Content 导入
export const lookup = createLookup(() => queryCollectionNavigation("docs", ["description"]));
```

页面原有 `useAsyncData` 的键、正文查询、返回类型及客户端逻辑不变。只替换原上下篇回调。下面的 `fast` 来自 `nuxt.config.ts` 中的布尔常量替换，例如 `vite.define` 的键 `"import.meta.env.DOCS_FAST_PRERENDER"`，值为 `JSON.stringify(process.env.DOCS_FAST_PRERENDER === "1")`。不要把字符串 `"0"` 当布尔值。

```ts
async function readNeighbors() {
	const collection = collectionName.value;
	if (import.meta.prerender && import.meta.env.DOCS_FAST_PRERENDER && collection === "docs") {
		const pair = await lookup(route.path);
		if (pair) return pair;
	}
	return queryCollectionItemSurroundings(collection, route.path, { fields: ["description"] });
}
```

合成顺序 A、B、C 应得 `[null,B]`、`[A,C]`、`[B,null]`。原案例统一处理尾斜杠且未命中返回两个空值。上面采用更保守的未命中回退，先验证目标项目的路径约定。语言、集合、排序、可见性任一维度改变都要分表或禁用复用。

## ③ 用真实侧栏样板替代重复组件树

适用于静态、全展开、结构稳定的同栏页面。用 `app:rendered` 从分区入口的真实输出中提取包含 Vue 片段注释的导航，按分区存入当前渲染器的 Map。每个链接记录 class 值在原串内的起止偏移。下面用简化的固定标记说明索引和验证，模板变动就放弃复用。生产适配还需验证外围标记、链接总数与唯一性。

```js
function indexNavigation(html) {
	const links = new Map();
	const pattern = /<a href="(\/[^"]*)" data-slot="link" class="([^"]+)">/g;
	for (const match of html.matchAll(pattern)) {
		const [, href, inactive] = match;
		if (links.has(href)) return;
		const end = match.index + match[0].length - 2;
		links.set(href, { start: end - inactive.length, end, inactive });
	}
	if (!links.size || links.size !== (html.match(/<a\b/g) ?? []).length) return;
	return { html, links, active: new Map() };
}

function learn(template, path, sample) {
	const link = template.links.get(path);
	if (!link) return;
	const before = template.html.slice(0, link.start);
	const after = template.html.slice(link.end);
	if (!sample.startsWith(before) || !sample.endsWith(after)) return;
	const value = sample.slice(before.length, sample.length - after.length);
	if (value !== link.inactive && /^[^"<>]+$/.test(value)) template.active.set(link.inactive, value);
}

function reuse(template, path) {
	const link = template?.links.get(path);
	const value = link && template.active.get(link.inactive);
	if (!value) return;
	const html = template.html.slice(0, link.start) + value + template.html.slice(link.end);
	return () => createStaticVNode(html, 1);
}
```

在 `prerender-navigation.ts` 中从 Vue 导入 `createStaticVNode`，只接收当前构建的可信 SSR 输出。`extractNavigation` 是目标组件专属的提取函数，必须保留片段标记，结构不确定时返回空值。下面是调用关系，`sections` 放在模块级。

```ts
const sections = new Map();
// 仅对应样本中的 Docus 标记。缺失、重复或嵌套结构不明时交回原组件。
function extractNavigation(html = "") {
	const asides = [...html.matchAll(/<aside\b[^>]*>([\s\S]*?)<\/aside>/g)];
	if (asides.length !== 1) return;
	const inner = asides[0][1];
	if ((inner.match(/<nav\b/g) ?? []).length !== 1 || /<aside\b/.test(inner)) return;
	return inner.match(/<!--\[--><!----><nav data-slot="root">[\s\S]*?<\/nav><!--\]-->/)?.[0];
}

function usePrerenderNavigation(section, path) {
	if (!import.meta.prerender || !import.meta.env.DOCS_FAST_PRERENDER || !section) return;
	const template = sections.get(section);
	const cached = path !== section && reuse(template, path);
	if (cached) return cached;
	useNuxtApp().hook("app:rendered", ({ renderResult }) => {
		const nav = extractNavigation(renderResult?.html);
		if (!nav) return;
		if (path === section) {
			const entry = indexNavigation(nav);
			if (entry) sections.set(section, entry);
		} else if (template) {
			learn(template, path, nav);
		}
	});
}
```

在侧栏组件 setup 中取得 `cached`，模板用 `<component v-if="cached" :is="cached" />`，`v-else` 保留原导航组件与其全部属性。入口先实渲染，子页 A 实渲染学习，子页 B 才可能命中。B 从原始样板生成，不从 A 生成。并发时顺序不保证，冷页面走原组件。

若样本多出 `aria-current`、祖先展开或计数变化，前后缀检查应失败。已经命中的页面不会再走完整 SSR 验证，异构页面可能逃过抽样。因此必须离线逐页对照侧栏、head 样式、链接、激活状态和客户端水合。一次七个分区的 1,065 个子页符合单 class 差异条件，这个数字不代表实际命中率。结构易变或含个性化内容时停用该项。

## 配套处理：提前打包可枚举资源

若图标名由 TypeScript 配置生成，模板扫描可能漏项。在 `nuxt.config.ts` 的 Nuxt Icon 配置中合并原有图标列表，按实际图标集转换名字。

```js
const names = sections.map(({ icon }) => icon.replace(/^i-(simple-icons|lucide)-/, "$1:"));
const icons = [...new Set([...existingIcons, ...names])];
```

把 `icons` 赋给 `icon.clientBundle.icons`。验证断网时服务端和浏览器的图标样式、加载失败次数、超时和包体。只枚举有限集合，不能让用户输入决定打包范围。独立于线程开关管理，关闭线程后仍要检查。下一步见 [验收与回退](prerender-validation.md)。
