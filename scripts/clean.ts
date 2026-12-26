import { generateSpawnSync } from "@ruan-cat/utils/node-cjs";
import { defaultCleanTargets } from "@ruan-cat/utils/node-esm";

// 根工作区命令需要传播子进程退出状态，不改变对外 clean() 的返回契约。
console.log(" 当前运行地址 process.cwd() ", process.cwd());
const doClean = generateSpawnSync({
	command: "rimraf",
	parameters: ["-g", `**/{${defaultCleanTargets.join()}}`],
});
const result = await doClean();
if (result.status !== 0) {
	process.exitCode = result.status ?? 1;
}
