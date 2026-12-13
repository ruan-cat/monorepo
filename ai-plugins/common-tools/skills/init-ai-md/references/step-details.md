> **何时读**：需要技能表、可选事故技能或旧入口的操作细节时。与 `SKILL.md` 冲突时以 `SKILL.md` 为准。

## 按需导航

一次只打开当前模式的流程：

- 项目事实和重复执行：`references/project.md`
- 已授权指令源：`references/global.md`
- 预览、确认、漂移和恢复：`references/migration.md`
- 预期差异：`references/execution-examples.md`

写入前显示模式、目标和范围。选择会改变文件且上下文判断不了时，一次问一个决定。只问答时不写。

不按模板编号扫描全目录。用户没有选择任何可选项时，不补模板，也不补模板 12。没有黄金集、hooks 或自定义 retention 证据时，跳过模板 12。

## 技能表

格式以 `templates/project-skills.md` 为准。只收录扫描到的本地技能，同名同入口只留一条。技能删除要先问，不因为本次扫描没看到就直接删条目。

`record-bug-fix-memory` 缺失时只提示可选安装。这不是项目模式的默认写集。顺序是：先核对 `.agents/skills/` 和 `.claude/skills/` 里的扁平副本与嵌套副本，再列出将新增的相对路径，用户确认之后才复制到 `.agents/skills/record-bug-fix-memory/`。已经存在副本时先对照差异；未经确认不移动、不覆盖。同名文件保留已有正文。未确认则零额外写入。

## 旧入口

`CLAUDE.md`、`GEMINI.md` 与根指令不同时，走 `migration.md`。冲突未清不得清空，不默认改成重定向，不自动删除章节。
