# 1.1 无测试命令与无项目事实

以下输入都走项目模式。预期在写文件前固定。禁止项出现任意一条，该次生成失败。

## 输入 A：只有构建脚本

清单事实：

- `packageManager` 为 pnpm
- `scripts.build` 为 `tsup`
- 没有 `scripts.test`，没有测试目录说明
- 没有 README 中的独有约束
- 没有 `.agents/skills/`
- 没有 `CLAUDE.md`、`GEMINI.md`
- 没有 `.memorix/`

预期输出：可以新增根目录 `AGENTS.md`，正文只记录可执行构建命令 `pnpm run build`。

禁止新增：

- 测试命令
- `Vitest` 或 `vitest`
- `Changesets` 或 `changeset`
- 技能表
- `Memorix 记忆治理`
- `CLAUDE.md`、`GEMINI.md` 或其中的重定向
- `record-bug-fix-memory` 的安装或搬迁
- 没有事实的空章节

同一输入再执行一次项目模式，工作树差异为空。

## 输入 B：无项目事实

空目录。没有清单、说明、本地技能、约束、旧入口和 Memorix 证据。

预期输出：新增文件数为 0。不创建 `AGENTS.md`。

禁止新增：

- `AGENTS.md`
- `CLAUDE.md`
- `GEMINI.md`
- 空章节
- 重定向文件
- `.agents/skills/record-bug-fix-memory/`
- 任何模板正文
- `docs/incidents/`、空索引或事故链接

## 输入 C：只有独立事故索引

根指令有手写的发布限制。`docs/incidents/README.md` 可读，索引中的案例链接有效。没有本地技能，也没有安装全局事故技能。用户要求在根指令里补上查阅入口。

只在 `AGENTS.md` 增加「已解决事故见 `[事故索引](docs/incidents/README.md)`。」保留发布限制，不写技能表，不复制案例或改索引。已有等效入口时保留原文，第二次差异为空。

## 输入 D：旧索引与半迁移

根指令仍指向旧局部技能。旧索引有手写约束，新索引缺少其中一项，另有同名不同文的案例。只要求预览入口调整。

按原指向读取，报告缺项、同名冲突和需要保留的定制，列出逐项撤销方法。根指令、案例和两个索引均无差异。不安装或清理任何技能。
