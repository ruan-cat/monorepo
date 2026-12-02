/**
 * init-prettier-git-hooks 自带的安装入口。
 * 在目标项目根目录执行。linked worktree 默认不写共享钩子。
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const linkedWorktreeMessage =
	"[simple-git-hooks] 当前目录是 linked worktree，.git 是指针文件。在这里安装会把钩子写进所有 worktree 共享的主仓 hooks。请到主工作区运行 pnpm exec simple-git-hooks。没有主工作区时，只允许一个安装任务设置 INSTALL_SIMPLE_GIT_HOOKS=1。本次已跳过。";

/**
 * @param {string} directory 要判断的工作区根目录
 * @returns {boolean} `.git` 是否为 linked worktree 指针文件
 */
export function isLinkedWorktree(directory) {
	const gitEntry = path.join(directory, ".git");
	if (!fs.existsSync(gitEntry) || !fs.lstatSync(gitEntry).isFile()) {
		return false;
	}
	return fs.readFileSync(gitEntry, "utf8").startsWith("gitdir:");
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
	const target = process.cwd();
	if (isLinkedWorktree(target) && process.env.INSTALL_SIMPLE_GIT_HOOKS !== "1") {
		console.error(linkedWorktreeMessage);
		process.exit(0);
	}
	const cli = path.join(target, "node_modules", "simple-git-hooks", "cli.js");
	const result = spawnSync(process.execPath, [cli], { cwd: target, stdio: "inherit" });
	process.exit(result.status ?? 1);
}
