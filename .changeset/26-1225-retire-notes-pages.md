---
"@ruan-cat/domains": major
---

1. 个人笔记彻底退役 Cloudflare Pages。删除 Pages 项目 `notes` 和旧域名 `ruan-cat-notes.ruan-cat.com`，旧链接不再提供服务或重定向。请将链接的主机名替换为 `notes.ruan-cat.com`，保留原路径、查询参数和锚点。
2. 移除 `notesCloudflare` 配置及旧版 `domains.notesCloudflare` 属性。请改用 `domains.notesWorkers` 或 `getDomains({ projectName: "ruan-cat-notes", projectAlias: "notesWorkers" })`。旧别名按未知别名处理，会警告并返回全部地址。
3. `getDomains("ruan-cat-notes")` 将 Workers 正式入口排在首位。原 Pages 地址已移除，`notesVercel` 仅指向已暂停的 Vercel 默认地址。请按别名选择正式入口，避免依赖数组下标。
