---
"@ruan-cat/commitlint-config": minor
"@ruan-cat/release-toolkit": patch
---

提交配置新增可选的 `skillScopes` 和只读 `scopes --json` 查询，让 cz-git、commitlint 与提交工具共用项目范围和暂存文件归属。现有项目保留原行为。启用时请在 `getUserConfig` 中配置技能登记表、各目录及聚合范围，并将单技能提交的旧缩写换成技能原名。

发布日志修复了带 emoji、短横线类型、多范围和破坏性标记的标题解析，保留历史标题的兼容读取和提交链接。
