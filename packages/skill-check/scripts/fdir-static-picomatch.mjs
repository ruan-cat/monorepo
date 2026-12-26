import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join } from "node:path";

// skill-check 的单文件产物不能探测消费方 node_modules。只允许已复核的
// tinyglobby -> fdir 6.5.0 ESM 模块把同一真实 picomatch 4.0.7 静态内联。
const require = createRequire(import.meta.url);
const sourceSha = "4a0266bf60373bc08bcac35a813587ead767864b3a80b5dca10bff999e05e32d";
const picoHashes = {
	"package.json": "479b70b87aa7b44344d62c8a459ae7e53dd2bca6c61f1396bd55e63e9de73fc6",
	LICENSE: "d0cd141b0c322fded5dfad1d4645bb2fedfc05b7321fe1009469638190d59ef9",
	"index.js": "02ae26406508e28f9ba0865be16cf77f0b33de6c4d4d49c212c4176df1d5625a",
	"posix.js": "5695ff5dfcd5a338a40630bd506056f2950bcb08fe1cc068519cbbfe60add480",
	"lib/constants.js": "c28f952d2758261fe5428a121add485cc25b03e0193633f649de903dc0e5e222",
	"lib/parse.js": "4e1e05447668aa1e94366c5516a2bcd8f5fff800cc92b1d0cd7d77703b8618c4",
	"lib/picomatch.js": "fdd249d7ffff853f3bb1c77eafc8baa1a437bea85a94c35877b83c6a40d9ca94",
	"lib/scan.js": "6457a1764e5c2e543cc3a0c00ce12ebb3764097628868198370b64d4e642aaae",
	"lib/utils.js": "f04604f70cd1a3f6ace80b84766468674ff38b4bb83818d2ef1d81fc6355f935",
};
const sha = (value) => createHash("sha256").update(value).digest("hex");
function checked(root, relative, digest) {
	const file = join(root, relative);
	if (
		!existsSync(file) ||
		!lstatSync(file).isFile() ||
		realpathSync(file) !== file ||
		sha(readFileSync(file)) !== digest
	) {
		throw new Error(`skill-check pinned dependency mismatch: ${relative}`);
	}
	return file;
}
function packageRoot(resolver, name, version, digest) {
	const file = realpathSync(resolver.resolve(`${name}/package.json`));
	const root = dirname(file);
	checked(root, "package.json", digest);
	const pkg = JSON.parse(readFileSync(file, "utf8"));
	if (pkg.name !== name || pkg.version !== version) throw new Error(`skill-check unexpected ${name} version`);
	return { file, root, pkg, resolver: createRequire(file) };
}
function dependencyInputs() {
	const tiny = packageRoot(
		require,
		"tinyglobby",
		"0.2.17",
		"bd2b2af3c9ba0580f1acfb22c55d0b6d29abf683af5cac8a2efe82fa7c943f23",
	);
	checked(tiny.root, "dist/index.mjs", "fc1bed0d5da56d4638002af7deaf6d179e183a85de648c180839ca36b21b3b50");
	const fdir = packageRoot(
		tiny.resolver,
		"fdir",
		"6.5.0",
		"aca49395d61ef383a09f74555c66ed45817ca2b5724e710a4dc9e0471b83d8f5",
	);
	if (fdir.pkg.exports["."].import !== "./dist/index.mjs") throw new Error("skill-check unexpected fdir ESM entry");
	const fdirFile = checked(fdir.root, "dist/index.mjs", sourceSha);
	checked(fdir.root, "LICENSE", "9a39f2aadab11a3697edd668ff2d8ad885b649737b7ab4d3bf12b34e5ada0c86");
	const pico = packageRoot(fdir.resolver, "picomatch", "4.0.7", picoHashes["package.json"]);
	const tinyPico = packageRoot(tiny.resolver, "picomatch", "4.0.7", picoHashes["package.json"]);
	if (pico.root !== tinyPico.root) throw new Error("skill-check picomatch resolved to different packages");
	for (const [name, digest] of Object.entries(picoHashes)) checked(pico.root, name, digest);
	const picoFile = checked(pico.root, "index.js", picoHashes["index.js"]);
	if (
		realpathSync(fdir.resolver.resolve("picomatch")) !== picoFile ||
		realpathSync(tiny.resolver.resolve("picomatch")) !== picoFile
	) {
		throw new Error("skill-check unexpected picomatch entry");
	}
	return { fdirFile, picoFile };
}
function replaceUnique(code, from, to) {
	if (!code.includes(from) || code.indexOf(from) !== code.lastIndexOf(from))
		throw new Error("skill-check pinned fdir fragment mismatch");
	return code.replace(from, to);
}
const realFile = (id) => (isAbsolute(id) && existsSync(id) ? realpathSync(id) : null);

/** @returns {import('tsdown').Rolldown.Plugin} */
export function staticFdirPicomatch(entryName) {
	if (entryName !== "index" && entryName !== "cli") throw new Error("skill-check unexpected entry selection");
	const expectedEntry = `${entryName}.js`;
	const { fdirFile, picoFile } = dependencyInputs();
	let transformed = false;
	return {
		name: "skill-check:static-fdir-picomatch",
		buildStart() {
			transformed = false;
		},
		transform: {
			order: "pre",
			async handler(code, id) {
				if (realFile(id) !== fdirFile) return null;
				// Repeat verification at the actual transform boundary; never rewrite arbitrary paths or contents.
				const current = dependencyInputs();
				if (current.fdirFile !== fdirFile || current.picoFile !== picoFile || sha(code) !== sourceSha) {
					throw new Error("skill-check pinned fdir source changed before transform");
				}
				const resolved = await this.resolve("picomatch", id, { skipSelf: true });
				if (!resolved || resolved.external || realFile(resolved.id) !== picoFile) {
					throw new Error("skill-check picomatch must resolve to the verified inline entry");
				}
				let patched = replaceUnique(code, 'import { createRequire } from "module";\n', "");
				patched = replaceUnique(patched, "var __require = /* @__PURE__ */ createRequire(import.meta.url);\n", "");
				patched = replaceUnique(
					patched,
					'let pm = null;\n/* c8 ignore next 6 */\ntry {\n\t__require.resolve("picomatch");\n\tpm = __require("picomatch");\n} catch {}',
					'import pm from "picomatch";',
				);
				if (patched.includes("__require") || patched.includes("createRequire"))
					throw new Error("skill-check fdir still has runtime require");
				transformed = true;
				return { code: patched, map: null };
			},
		},
		generateBundle: {
			order: "post",
			handler(_options, bundle) {
				// Declarations are not substitute runtime entries. Any extra runtime chunk is also invalid.
				const runtime = Object.values(bundle).filter(
					(item) => item.type === "chunk" && !/\.d\.[cm]?ts$/.test(item.fileName),
				);
				if (runtime.length !== 1 || !runtime[0].isEntry || runtime[0].fileName !== expectedEntry) {
					throw new Error(`skill-check expected exactly one runtime entry: ${expectedEntry}`);
				}
				const modules = runtime[0].moduleIds.map(realFile);
				if (!transformed || !modules.includes(fdirFile) || !modules.includes(picoFile)) {
					throw new Error("skill-check verified fdir/picomatch transform missing from entry");
				}
				if (modules.some((file) => file && /[/\\]fdir[/\\]dist[/\\]index\.[cm]js$/.test(file) && file !== fdirFile)) {
					throw new Error("skill-check unexpected alternate fdir runtime entry");
				}
			},
		},
	};
}
