// Single source for all three playgrounds. Only these generated files are ignored.
import { copyFile, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
const targets = {
	"docs-enhance-docus": "content/docs",
	"docs-enhance-fumadocs": "content",
	"docs-enhance-vitepress": ".",
};
const target = targets[basename(process.cwd())];
if (!target) throw new Error("Run from a docs-enhance playground");
await mkdir(target, { recursive: true });
for (const name of ["index.md", "cases.md", "navigation.md"]) {
	await copyFile(new URL(name, import.meta.url), join(target, name));
}
