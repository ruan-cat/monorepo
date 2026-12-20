<script setup>
import { mergeProps } from "vue";
import { useDocsEnhance } from "@ruan-cat/docs-enhance/vue";

definePageMeta({ layout: "docs", key: (route) => route.path });
const { path } = useRoute();
const { data: page } = await useAsyncData("article:" + path, () => queryCollection("docs").path(path).first());
if (!page.value) throw createError({ statusCode: 404 });
useSeoMeta({ title: page.value.title });

// Keep data attributes on the table and avoid a second image zoom controller.
const components = {
	table: {
		inheritAttrs: false,
		render() {
			return h("div", { class: "overflow-x-auto", tabindex: 0 }, [
				h("table", mergeProps({ class: "w-full" }, this.$attrs), this.$slots.default?.()),
			]);
		},
	},
	img: {
		render() {
			return h("img");
		},
	},
};
const article = ref();
useDocsEnhance(article);
</script>

<template>
	<UPage>
		<UPageHeader :title="page.title" />
		<UPageBody>
			<article ref="article" data-rdi-root="" data-rdi-theme="docus">
				<ContentRenderer :value="page" :components="components" />
			</article>
		</UPageBody>
	</UPage>
</template>
