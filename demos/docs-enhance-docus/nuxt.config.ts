import remark from "@ruan-cat/docs-enhance/remark";
import mermaid from "@ruan-cat/docs-enhance/remark-mermaid";

export default defineNuxtConfig({
	extends: ["docus"],
	$production: {
		mcp: { enabled: false },
	},
	compatibilityDate: "2026-01-01",
	css: ["@ruan-cat/docs-enhance/style.css"],
	content: {
		build: {
			markdown: {
				remarkPlugins: {
					"@ruan-cat/docs-enhance/remark": { instance: remark },
					"@ruan-cat/docs-enhance/remark-mermaid": { instance: mermaid },
				},
			},
		},
	},
	fonts: { providers: { google: false, googleicons: false, bunny: false, fontshare: false, fontsource: false } },
	site: {
		url:
			process.env.NUXT_PUBLIC_SITE_URL ||
			(process.env.NODE_ENV === "production" ? "https://docs-enhance-docus.ruan-cat.com" : "http://localhost:3000"),
	},
	ogImage: { enabled: false },
	routeRules: { "/": { redirect: "/docs" } },
	nitro: { prerender: { routes: ["/docs", "/docs/cases", "/docs/navigation"] } },
});
