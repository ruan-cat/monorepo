# 预渲染基线、产物验收与回退

## 实施前先保存对照

1. 在用户允许的执行环境核对 CPU 配额、内存、磁盘、目标提交、依赖锁、Node 版本和构建脚本。只读咨询使用已有日志。禁止本地重负载时，必须确认远端与本机资源独立，不能回退到本机容器、后台或 WSL。没有授权不部署、不修改生产变量。
2. 固定输入、环境、缓存策略、并发、爬链和内容语言，先保留基线的完整静态产物、路由及状态、耗时和峰值内存。基线与候选放在互不覆盖的独立目录，用完核对归属再清理。若副本很大，先缩小样本或分批比对，报告实际覆盖范围。
3. 优先分别对照联合索引、上下篇表、侧栏片段、线程数和资源打包。组合开关只能证明组合效果。进程内单线程与经消息传输的单 worker 也有差异。每组交替多轮，披露所有样本、中位数与波动。一轮测量只记为一次观察。

## 覆盖两类路径

使用 `prerender:routes` 把本次内容库中最终的合法路径加入集合，保留应用原入口、响应头提示和 `crawlLinks: true`。从文件名反推可能漏掉带点号的路径，只有清单又可能漏掉大小写别名和重定向。一版关闭爬链后报告零失败，却丢失了 51 个别名与 1 个跳转页，仍有 170 个引用。总数相近不能证明路径相同。

下面是构建模块在 `nitro:init` 里的示意。`listPagePaths` 由应用按当前 schema 读取已生成的只读内容库，排除目录元数据。`requiredRoutes` 由目标项目给出每页真实产物规则，例如只在启用 payload 提取且存在该格式时检查 `/_payload.json`。不要假定其他项目也提供 raw。

```js
function registerChecks(nitro, listPagePaths, requiredRoutes) {
	const expected = new Set();
	nitro.hooks.hook("prerender:routes", async (routes) => {
		for (const path of await listPagePaths()) {
			if (typeof path !== "string" || !path.startsWith("/") || expected.has(path)) {
				throw new Error("Invalid or duplicate content path " + path);
			}
			expected.add(path);
			routes.add(path);
		}
		if (!expected.size) throw new Error("Empty content inventory");
	});
	nitro.hooks.hook("prerender:done", ({ prerenderedRoutes }) => {
		const written = new Set(prerenderedRoutes.map(({ route }) => route));
		const missing = [...expected].flatMap(requiredRoutes).filter((key) => !written.has(key));
		if (missing.length) throw new Error("Missing output " + missing.slice(0, 5).join(", "));
	});
}
```

先核对对应 Nitro 版本钩子和路由字段。另查磁盘上的实际文件，基线减候选定位丢失，候选减基线定位新增，交集检查内容。大小写敏感的产物在支持相应语义的文件系统上比对。单独记录尾斜杠、重定向目标和例外，不允许静默跳过。

## 对照通过才能谈速度

| 对象          | 核对方法                                                               | 不通过时                                         |
| :------------ | :--------------------------------------------------------------------- | :----------------------------------------------- |
| HTML 和旧路径 | 状态、标题、正文、链接、导航顺序、激活项、重定向                       | 先恢复爬链和原组件，查分母变化                   |
| 数据与原文    | 使用对应版本解码器比较 payload 的键、正文和前后页，raw 做字节对照      | 查别名、路径键及数据序列化                       |
| 样式和交互    | 禁用 JS 看静态输出，再启用 JS 查水合、控制台和交互；比较两种主题和窄屏 | 保留严格差异，再用计算样式定位，不能直接忽略哈希 |
| 资源和稳定性  | 图标样式、超时、失败路径与状态集合、线程退出、RSS                      | 补资源清单，降低线程数，验证失败能传到构建       |

## 回退与交付

先将自定义线程数降至 1，核对临时入口是否绕过。仍有差异时关掉快速模式，恢复原查询与组件，保留原生爬链，独立核对图标配置。仅修改运行时环境变量不会重写静态产物。对照基线与候选，报告执行位置、输入与路由数、计时边界、产物差异、未验证部分和可回退开关。未跑构建、只通过模拟或有未解释的差异时，明确写出限制。
