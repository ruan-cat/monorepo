import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";

const [directory, ...extraArgs] = process.argv.slice(2);
if (!directory || !isAbsolute(directory) || extraArgs.length > 0) {
	console.error('Usage: node scripts/inspect-context.mjs "<absolute command working directory>"');
	process.exit(2);
}

const requestedDirectory = resolve(directory);
let workingDirectory;
try {
	workingDirectory = realpathSync(requestedDirectory);
	if (!statSync(workingDirectory).isDirectory()) {
		throw new Error("NOT_DIRECTORY");
	}
} catch (error) {
	console.error(`Cannot inspect working directory: ${error.code ?? error.message}`);
	process.exit(2);
}

const workspaceFiles = [];
const declarations = [];
const issues = [];

for (let current = workingDirectory; ; current = dirname(current)) {
	const workspacePath = join(current, "pnpm-workspace.yaml");
	try {
		if (statSync(workspacePath).isFile()) {
			workspaceFiles.push(workspacePath);
		} else {
			issues.push({ path: workspacePath, code: "NOT_FILE" });
		}
	} catch (error) {
		if (error.code !== "ENOENT") {
			issues.push({ path: workspacePath, code: error.code ?? "READ_FAILED" });
		}
	}

	const manifestPath = join(current, "package.json");
	try {
		const manifest = JSON.parse(readFileSync(manifestPath, "utf8").replace(/^\uFEFF/, ""));
		if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
			issues.push({ path: manifestPath, code: "INVALID_MANIFEST" });
		} else {
			const { packageManager } = manifest;
			const devPackageManager = manifest.devEngines?.packageManager;
			if (packageManager !== undefined || devPackageManager !== undefined) {
				declarations.push({ path: manifestPath, packageManager, devEnginesPackageManager: devPackageManager });
			}
		}
	} catch (error) {
		if (error.code !== "ENOENT") {
			issues.push({
				path: manifestPath,
				code: error instanceof SyntaxError ? "INVALID_JSON" : (error.code ?? "READ_FAILED"),
			});
		}
	}

	if (dirname(current) === current) {
		break;
	}
}

console.log(JSON.stringify({ requestedDirectory, workingDirectory, workspaceFiles, declarations, issues }, null, 2));
if (issues.length > 0) {
	process.exitCode = 1;
}
