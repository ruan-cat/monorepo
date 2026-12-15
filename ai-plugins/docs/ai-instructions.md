# AI 指令写在哪里

想知道 Agent 会遵循哪些公共约定，先读 [全局指令全文](../../docs/global-ai-instructions.md)。每段上方都注明了来源和适用客户端。查阅时无需安装技能或运行同步命令。

## 按适用范围选择入口

- **全局**。例如「以后所有项目都用中文沟通」。按 [init-ai-md 的全局流程](../common-tools/skills/init-ai-md/references/global.md) 修改 [指令源文件](../common-tools/skills/init-ai-md/instructions/)，在 [分配清单](../common-tools/skills/init-ai-md/distribution.json) 核对哪些客户端应收到这段规则。
- **项目**。例如「记录这个仓库的构建命令」。按 [项目流程](../common-tools/skills/init-ai-md/references/project.md) 核对项目事实，更新仓库根的 `AGENTS.md`。可参考 [本仓的项目指令](../../AGENTS.md)。
- **局部**。例如「只有这个子包需要额外的测试数据」。先按 [局部范围](../common-tools/skills/init-ai-md/references/local-scope.md) 确认 Git 根、适用的上级指令与客户端加载规则，再在指定目录的 `AGENTS.md` 中补充差异。

已有 `CLAUDE.md` 或 `GEMINI.md` 需要整理时，从 [init-ai-md](../common-tools/skills/init-ai-md/SKILL.md) 进入 [迁移预览](../common-tools/skills/init-ai-md/references/migration.md)，保留项目自定义内容。

## 全局规则改完后，怎样确认生效

1. **检查源仓**。修改正文或分配清单后，按全局流程用 `--refresh` 重新生成全文并验证。全文是只读汇总，手改会被覆盖。
2. **核对安装副本**。需要在本机使用新版时，按 [install-skills](../common-tools/skills/install-skills/SKILL.md) 更新目标技能，核对安装位置、版本和文件。源仓里的改动不会自动写入客户端。
3. **按需分发**。Windows 上的 Magpie 关联已安装的各份指令。明确需要同步时，从安装副本按 [Magpie 分发流程](../common-tools/skills/init-ai-md/references/magpie.md) 检查来源和目标，按检查结果决定是否同步。新增客户端另走 [接入流程](../common-tools/skills/install-skills/references/connect-client.md)。
4. **逐端回读**。复查 `--check` 结果，核对各目标文件的受管内容和保留的自定义段。要验证客户端实际加载了哪些规则，还需在对应工作目录开启新会话，检查加载信息或用具体请求验证行为。

返回 [AI 插件总览](./README.md)。
