import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const assets = new Map([
	["/vue.html", "text/html; charset=utf-8"],
	["/react.html", "text/html; charset=utf-8"],
	["/client.js", "text/javascript; charset=utf-8"],
	["/styles.css", "text/css; charset=utf-8"],
	["/fixture.css", "text/css; charset=utf-8"],
]);

export async function startServer(port = 0) {
	const server = createServer(async (req, res) => {
		const path = (req.url ?? "").split("?")[0];
		const type = assets.get(path);
		if (!type) return res.writeHead(404).end();
		try {
			const data = await readFile(new URL("./dist" + path, import.meta.url));
			res.writeHead(200, { "content-type": type, "cache-control": "no-store" }).end(data);
		} catch {
			res.writeHead(404).end();
		}
	});
	await new Promise((resolve, reject) => {
		server.once("error", reject);
		server.listen(port, "127.0.0.1", resolve);
	});
	return { server, url: "http://127.0.0.1:" + server.address().port };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
	console.log((await startServer(Number(process.env.PORT ?? 4173))).url);
}
