import { pathToFileURL } from "node:url";

/** 仅识别本机指定端口的 Chrome 调试协议，不列出用户标签、不输出调试 WebSocket 地址。 */
export async function browserEndpoint(port = "9222", request = fetch) {
	if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535) throw new Error("请输入一个有效的本机调试端口。");
	const origin = "http://127.0.0.1:" + port;
	try {
		const response = await request(origin + "/json/version", {
			redirect: "error",
			signal: AbortSignal.timeout(1500),
		});
		if (response.ok) {
			const info = await response.json();
			const endpoint = new URL(info.webSocketDebuggerUrl);
			if (
				/^Chrome\/\d/.test(info.Browser) &&
				info["Protocol-Version"] &&
				endpoint.origin === new URL(origin.replace("http:", "ws:")).origin &&
				!endpoint.username &&
				!endpoint.password &&
				/^\/devtools\/browser\/[\w-]+$/.test(endpoint.pathname)
			)
				return endpoint.href;
		}
	} catch {
		// 拒绝连接、超时或协议不匹配时不尝试其他端口。
	}
	return null;
}

export async function browserRoute(port = "9222", request = fetch) {
	return (await browserEndpoint(port, request)) ? { mode: "background-cdp", port: Number(port) } : { mode: "headless" };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	console.log(JSON.stringify(await browserRoute(process.argv[2])));
}
