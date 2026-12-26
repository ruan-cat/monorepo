#!/usr/bin/env vpx
/**
 * 删除任务脚本
 *
 * 删除指定 cwd 的任务。仓内用 vpx，包外仍可显式调用已有的 tsx。
 *
 * 仓库内使用（已安装工作区依赖、从仓库根目录执行，建议传入目标项目的绝对路径）：
 *   pnpm --dir packages/claude-notifier exec vpx ./src/scripts/remove-task.ts "/path/to/project"
 *
 * 包外使用方式（调用方自行准备 tsx）：
 *   tsx remove-task.ts [cwd]
 *
 * 参数：
 *   cwd - 当前工作目录（可选，默认使用 process.cwd()）
 *
 * 示例：
 *   tsx remove-task.ts /path/to/project
 *   tsx remove-task.ts  # 使用当前目录
 */

import { removeTaskStrict } from "../core/timer.ts";
import path from "node:path";

// 获取 cwd 参数
const cwdArg = process.argv[2];
const cwd = cwdArg ? path.resolve(cwdArg) : process.cwd();

try {
	// 删除任务
	removeTaskStrict(cwd);
	console.log(`✅ Task removed successfully for: ${cwd}`);
	process.exit(0);
} catch (error) {
	console.error(`❌ Failed to remove task for: ${cwd}`);
	console.error(error);
	process.exit(1);
}
