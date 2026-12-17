import fs from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// Ubuntu may permit user namespaces for its packaged Chrome but not Chrome for Testing.
export function linuxLaunch() {
	const policy = "/proc/sys/kernel/apparmor_restrict_unprivileged_userns";
	const executablePath = "/usr/bin/google-chrome";
	if (fs.existsSync(policy) && fs.readFileSync(policy, "utf8").trim() === "1" && fs.existsSync(executablePath)) {
		const file = fs.statSync(executablePath);
		if (file.isFile() && file.uid === 0 && !(file.mode & 0o022) && file.mode & 0o001) return { executablePath };
	}
	return {};
}

function identity(path) {
	const stat = fs.lstatSync(path, { bigint: true });
	if (
		!stat.isDirectory() ||
		stat.uid !== BigInt(process.getuid()) ||
		!stat.ino ||
		stat.mode & 0o077n ||
		fs.realpathSync.native(path) !== path
	) {
		throw Error("Linux 临时目录必须归当前用户独占且不能重定向：" + path);
	}
	return [stat.dev, stat.ino, stat.birthtimeNs].join(":");
}

// A private alias keeps Chromium's SingletonSocket below Linux's sun_path byte limit.
// Only this link and its empty parent live outside the Git project.
export function linuxRuntime(runtime, task) {
	const data = join(runtime, "tmp");
	const owner = join(runtime, "linux-runtime.json");
	const alias = join("/tmp", "uab-" + process.getuid() + "-" + task.slice(-16));
	const link = join(alias, "t");
	const signature = () => JSON.stringify({ task, data: identity(data), alias: identity(alias) });
	const verify = () => {
		const file = fs.lstatSync(owner);
		if (
			!file.isFile() ||
			file.nlink !== 1 ||
			file.size > 4096 ||
			file.uid !== process.getuid() ||
			fs.readFileSync(owner, "utf8") !== signature() ||
			!fs.lstatSync(link).isSymbolicLink() ||
			fs.readlinkSync(link) !== data
		) {
			throw Error("Linux 临时目录或别名已变化，保留现场：" + data);
		}
	};

	const fresh = !fs.lstatSync(owner, { throwIfNoEntry: false });
	if (fresh) {
		if (fs.lstatSync(data, { throwIfNoEntry: false }) || fs.lstatSync(alias, { throwIfNoEntry: false })) {
			throw Error("存在未登记的临时路径，拒绝接管：" + data + " 或 " + alias);
		}
		fs.mkdirSync(data, { mode: 0o700 });
		const dataId = identity(data);
		let aliasId;
		let linked = false;
		try {
			fs.mkdirSync(alias, { mode: 0o700 });
			aliasId = identity(alias);
			fs.symlinkSync(data, link);
			linked = true;
			fs.writeFileSync(owner, signature(), { flag: "wx", mode: 0o600 });
		} catch (error) {
			// Undo only our own successful steps. Never follow a substituted link or empty a directory.
			try {
				if (aliasId && identity(alias) === aliasId) {
					if (linked && fs.readlinkSync(link) === data) fs.unlinkSync(link);
					fs.rmdirSync(alias);
				}
				if (identity(data) === dataId) fs.rmdirSync(data);
			} catch (cleanupError) {
				throw Error("初始化失败，需核查 " + data + " 和 " + alias + "：" + cleanupError.message, { cause: error });
			}
			throw error;
		}
	}
	verify();
	return {
		path: link,
		fresh,
		prepare(env) {
			// sudo/runuser may pass the calling user's inaccessible runtime directory.
			if (env.XDG_RUNTIME_DIR) {
				try {
					identity(env.XDG_RUNTIME_DIR);
				} catch {
					delete env.XDG_RUNTIME_DIR;
				}
			}
		},
		async close() {
			// Chrome cleans up asynchronously. Never recursively remove a profile on its behalf.
			for (let i = 0; i < 20; i++) {
				verify();
				if (!fs.readdirSync(data).length) break;
				await delay(100);
			}
			verify();
			if (fs.readdirSync(data).length || fs.readdirSync(alias).length !== 1) {
				throw Error("Linux 浏览器已关闭但仍有残留，请保留并审计：" + data + " 和 " + alias);
			}
			fs.unlinkSync(link);
			fs.rmdirSync(alias);
			fs.rmdirSync(data);
			fs.unlinkSync(owner);
		},
	};
}
