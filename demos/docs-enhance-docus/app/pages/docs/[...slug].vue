<script setup>
import { enhanceDocs } from "@ruan-cat/docs-enhance";

definePageMeta({ layout: "docs", key: (route) => route.path });
const { path } = useRoute();
const { data: page } = await useAsyncData("article:" + path, () => queryCollection("docs").path(path).first());
if (!page.value) throw createError({ statusCode: 404 });
useSeoMeta({ title: page.value.title });

// Keep data attributes on the table and avoid a second image zoom controller.
const components = {
	table: {
		render() {
			return h("table", { class: "w-full" }, this.$slots.default?.());
		},
	},
	img: {
		render() {
			return h("img");
		},
	},
};
const article = ref();
let dispose;
onMounted(() => {
	dispose = enhanceDocs(article.value, { theme: "docus" });
});
onBeforeUnmount(() => dispose?.());
</script>

<template>
	<UPage>
		<UPageHeader :title="page.title" />
		<UPageBody>
			<article ref="article">
				<ContentRenderer :value="page" :components="components" />
			</article>
		</UPageBody>
	</UPage>
</template>
