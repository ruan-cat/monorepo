import { defineRuanCatVuepressConfig } from "@ruan-cat/vuepress-preset-config";

// 注意：这里没有使用 addChangelog2doc ， 反正 vuepress 我后续也不用了

const config: ReturnType<typeof defineRuanCatVuepressConfig> = defineRuanCatVuepressConfig({
	title: "阮喵喵域名文档",
});

export default config;
