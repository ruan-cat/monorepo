# 使用 `npx skills` 安装本仓库技能

如果要安装整套插件，请到 [对应的平台市场](#相关文档) 操作。下面用 [skills CLI](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) 直接管理技能，先在 [技能目录](./skills-catalog.md) 查名称、所属插件和必要依赖。

## 重要原则

只选 `ai-plugins/<插件>/skills` 子目录。对仓库根使用通配符可能混入仓内专用技能。日常工具和工程开发对应 `common-tools`、`dev-skills` 两组，`low-frequency-skill` 按需选装。

以下示例使用公开的 `main` 分支。每组第一条只列出候选，核对后再决定是否执行第二条。第二条用 `--skill '*'` 选择整组，`-g` 表示用户级安装，`-a codex` 指定示例客户端，`-y` 跳过交互确认。按需替换 [客户端名称](https://github.com/vercel-labs/skills/blob/main/docs/agents.md#supported-agents)。已安装 CLI 时可把 `npx skills` 换成 `skills`。

## 批量安装 `common-tools` 全部技能

```bash
npx skills add https://github.com/ruan-cat/monorepo/tree/main/ai-plugins/common-tools/skills --list
npx skills add https://github.com/ruan-cat/monorepo/tree/main/ai-plugins/common-tools/skills --skill '*' -g -y -a codex
```

## 批量安装 `dev-skills` 全部技能

```bash
npx skills add https://github.com/ruan-cat/monorepo/tree/main/ai-plugins/dev-skills/skills --list
npx skills add https://github.com/ruan-cat/monorepo/tree/main/ai-plugins/dev-skills/skills --skill '*' -g -y -a codex
```

## 批量安装 `low-frequency-skill` 全部技能

```bash
npx skills add https://github.com/ruan-cat/monorepo/tree/main/ai-plugins/low-frequency-skill/skills --list
npx skills add https://github.com/ruan-cat/monorepo/tree/main/ai-plugins/low-frequency-skill/skills --skill '*' -g -y -a codex
```

## 单独安装某个技能

例如只给 Codex 安装 [add-favicon](../common-tools/skills/add-favicon/SKILL.md)。换成其他技能时，同时核对来源目录和 `--skill` 后的名称。

```sh
npx skills add https://github.com/ruan-cat/monorepo/tree/main/ai-plugins/common-tools/skills --skill add-favicon -g -y -a codex
```

## 更新已安装的技能

要沿用原来的来源、范围和客户端，重新执行对应的 `skills add` 命令。只更新单款时保留技能名，避免通配符把整组都装上。核对命令的退出码、技能名称与安装位置，再用 `npx skills list -g -a codex` 检查结果。

维护者日常用哪个分支、更新哪些组以及发往哪些客户端，统一见 [个人安装偏好与常用命令](../common-tools/skills/install-skills/references/personal-install-preferences.md)。若还要同步公共指令，按 [分发与回读流程](./ai-instructions.md#全局规则改完后怎样确认生效) 单独核验。

## 卸载单款技能

以下命令以上例的 Codex 用户级安装为目标。先确认清单中的技能和共享目录，再运行移除命令并按提示确认，最后复查清单和客户端实际目录。

```sh
npx skills list -g -a codex
npx skills remove add-favicon -g -a codex
npx skills list -g -a codex
```

若其他客户端仍能发现该技能，按 [全局技能卸载流程](../common-tools/skills/install-skills/SKILL.md#全局技能卸载流程) 核对来源、链接和残留。通过插件市场安装的内容，请回到原平台管理。

## 相关文档

- [AI 插件总览](./README.md)
- [Claude Code 插件市场](../../.claude-plugin/README.md)
- [Cursor 插件市场](../../.cursor-plugin/README.md)
- [Codex 插件市场](../../.agents/plugins/README.md)
