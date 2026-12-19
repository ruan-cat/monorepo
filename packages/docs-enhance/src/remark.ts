type OffsetPoint = {
	offset?: number;
};

type NodePosition = {
	start?: OffsetPoint;
	end?: OffsetPoint;
};

type HastProperties = Record<string, unknown>;

type MdastData = {
	hProperties?: HastProperties;
};

type MdastNode = {
	type: string;
	children?: MdastNode[];
	position?: NodePosition;
	data?: MdastData;
};

type MdastRoot = {
	type: string;
	children?: MdastNode[];
};

type RemarkFile = {
	value?: unknown;
};

const MDX_SKIP_TYPES = new Set(["mdxFlowExpression", "mdxTextExpression", "mdxJsxFlowElement", "mdxJsxTextElement"]);

function isValidOffset(value: unknown): value is number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function hasMdxExprOrJsx(node: MdastNode): boolean {
	if (MDX_SKIP_TYPES.has(node.type)) {
		return true;
	}
	const children = node.children;
	if (!children) {
		return false;
	}
	for (const child of children) {
		if (hasMdxExprOrJsx(child)) {
			return true;
		}
	}
	return false;
}

export default function docsEnhanceRemark() {
	return function transformer(tree: MdastRoot, file: RemarkFile): void {
		const source = file.value;
		if (typeof source !== "string") {
			return;
		}

		const children = tree.children;
		if (!children) {
			return;
		}

		for (const node of children) {
			if (node.type !== "table") {
				continue;
			}
			if (hasMdxExprOrJsx(node)) {
				continue;
			}

			const start = node.position?.start?.offset;
			const end = node.position?.end?.offset;
			if (!isValidOffset(start) || !isValidOffset(end) || start > end || end > source.length) {
				continue;
			}

			const sliced = source.slice(start, end);
			const data = node.data ?? (node.data = {});
			const hProperties = data.hProperties ?? (data.hProperties = {});
			hProperties["data-rdi-source"] = sliced;
			hProperties["data-rdi-static"] = "";
		}
	};
}
