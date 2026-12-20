import { describe, expect, it } from "vitest";
import MarkdownIt from "markdown-it";
import { setUserConfig } from "@ruan-cat/vitepress-preset-config/config";

const staticTable = `| 左对齐 | 居中 | 右对齐 |
| :--- | :---: | ---: |
| [流程图](./mermaid.md) | \`code\` | a \\| b |
`;

const dynamicTable = `| 操作 | 说明 |
| --- | --- |
| <button type="button">复制行</button> | 只复制不放大 |
`;

const flowchart = `\`\`\`mermaid
flowchart LR
  install["安装依赖"] --> site["配置站点"] --> docs["编写文档"]
\`\`\`
`;

const sequenceDiagram = `\`\`\`mermaid
sequenceDiagram
  participant Reader as 读者
  participant Site as 文档站
  Reader->>Site: "打开流程图页"
  Site-->>Reader: "返回渲染结果"
\`\`\`
`;

const timeline = `\`\`\`mermaid
timeline
  title "文档站点搭建"
  "准备" : "安装依赖"
  "配置" : "编写文档"
\`\`\`
`;

const plainFence = `\`\`\`ts
const ready = true
\`\`\`
`;

function renderer(...args: Parameters<typeof setUserConfig>) {
	const md = new MarkdownIt({ html: true });
	const { markdown } = setUserConfig(...args);
	if (!markdown || typeof markdown !== "object" || !markdown.config) throw new Error("缺少 Markdown 配置");
	markdown.config(md as unknown as Parameters<typeof markdown.config>[0]);
	return md;
}

describe("预设文档增强", () => {
	it("静态表保留对齐和转义原文，动态表只复制", () => {
		const md = renderer();
		const html = md.render(staticTable);
		expect(html).toContain('class="rdi-table-scroll"');
		expect(html).toContain('data-rdi-source="' + md.utils.escapeHtml(staticTable.trimEnd()) + '"');
		expect(html).toContain("data-rdi-static");
		expect(html).toContain("text-align:center");
		const live = md.render(dynamicTable);
		expect(live).toContain("<button");
		expect(live).toContain("data-rdi-source");
		expect(live).not.toContain("data-rdi-static");
	});

	it("支持的图只输出一个双色图，timeline 交给旧组件，普通围栏保持原样", () => {
		const md = renderer();
		for (const source of [flowchart, sequenceDiagram]) {
			const html = md.render(source);
			expect(html.match(/<figure data-rdi-diagram/g)).toHaveLength(1);
			expect(html).toContain('data-rdi-diagram-image="dark"');
			expect(html).not.toContain("<Mermaid");
		}
		const legacy = md.render(timeline);
		expect(legacy.match(/<Mermaid/g)).toHaveLength(1);
		expect(legacy).not.toContain("data-rdi-diagram");
		expect(md.render(plainFence)).toBe(new MarkdownIt().render(plainFence));
	});

	it("自定义 config 只执行一次，用户可接管围栏且表格仍可用", () => {
		let calls = 0;
		const md = renderer({
			markdown: {
				config(markdown) {
					calls++;
					markdown.renderer.rules.fence = () => "<pre>user-fence</pre>";
				},
			},
		});
		expect(calls).toBe(1);
		expect(md.render(flowchart)).toBe("<pre>user-fence</pre>");
		expect(md.render(staticTable)).toContain("data-rdi-source");
	});

	it("可单独回退或关闭，互不影响其他站点", () => {
		const legacy = renderer({}, { docsEnhance: { mermaid: "legacy", table: false } });
		expect(legacy.render(flowchart)).toContain("<Mermaid");
		expect(legacy.render(staticTable)).not.toContain("data-rdi-source");
		const disabled = renderer({}, { docsEnhance: { mermaid: false } });
		expect(disabled.render(flowchart)).toBe(new MarkdownIt().render(flowchart));
		expect(disabled.render(staticTable)).toContain("data-rdi-static");
		expect(renderer({}, { docsEnhance: false }).render(flowchart)).toContain("<Mermaid");
		expect(renderer().render(flowchart)).toContain("data-rdi-diagram");
	});
});
