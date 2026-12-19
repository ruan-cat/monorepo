"use client";
import { useEffect, type RefObject } from "react";
import { enhanceDocs, type Options } from "./index";

export function useDocsEnhance(root: RefObject<HTMLElement | null>, page: string, options?: Options) {
	useEffect(() => {
		if (root.current) return enhanceDocs(root.current, options);
	}, [root, page, options]);
}
