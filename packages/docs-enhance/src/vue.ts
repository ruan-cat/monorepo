import { onMounted, onBeforeUnmount, type Ref } from "vue";
import { enhanceDocs, type Options } from "./index";

export function useDocsEnhance(root: Ref<HTMLElement | null>, options?: Options) {
	let dispose: (() => void) | undefined;
	function refresh() {
		dispose?.();
		dispose = root.value ? enhanceDocs(root.value, options) : undefined;
	}
	onMounted(refresh);
	onBeforeUnmount(() => dispose?.());
	return refresh;
}
