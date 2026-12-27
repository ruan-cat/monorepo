---
name: init-ai-md
description: >-
  按意图维护 AI 记忆。全局模式只改已授权的指令源，项目模式按事实维护项目根或明确指定的局部 AGENTS.md，
  迁移模式先预览再逐项确认。只问答时不写文件。
  触发：初始化记忆文件、更新 AGENTS.md、迁移 CLAUDE.md/GEMINI.md、同步 AI 记忆、init-ai-md。
  Use when initializing or updating project AI memory, editing an authorized instruction source,
  or previewing a migration. Read-only questions do not write.
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "27.10.0"
  # install-skills 调用本技能的分发脚本。反向仅提供接入入口，不是运行依赖。
---

# init-ai-md

用法举例：「修改所有项目的沟通习惯」走全局模式，「给这个项目补构建命令」走项目模式，「精简旧指令」走迁移模式。要新增客户端或更新已安装技能并分发，请用 `install-skills`。

需要接入时，从宿主技能清单查找 [install-skills](../install-skills/SKILL.md)。找不到时说明接入尚未执行，仍可独立维护指令、刷新全文页和核验已有分发。

拿不准用哪个技能时，先看 [可以直接复制的问法](references/execution-examples.md#按结果选入口)。仅查询当前规则不执行分发；修改来源不等于安装后的客户端已经生效。

单入口。写入前先说明模式、目标和范围。一次只打开对应流程。

查看全部公共正文用技能根的 `node scripts/sync-instructions.mjs --read`。明确要求分发已安装版本时，按 `references/magpie.md` 执行。只改源文件、问答、项目和迁移模式不自动分发。

## 选择模式

| 意图                                               | 打开                      | 可写范围                                     |
| -------------------------------------------------- | ------------------------- | -------------------------------------------- |
| 调整个人跨项目习惯                                 | `references/global.md`    | 授权源仓的正文、清单、测试与自动生成的全文页 |
| 初始化或增量维护项目；未指定模式的「初始化本项目」 | `references/project.md`   | 项目根或明确指定的局部 `AGENTS.md`           |
| 清理、拆分、恢复旧入口                             | `references/migration.md` | 默认只读；确认后只改选中段                   |
| 只问做法，不要求改文件                             | 只读相关流程              | 零写入                                       |

混合请求先拆开。同时要求改全局并删除项目旧段时，先交付全局版本，等下游实测。没说清顺序之前零写入。

没有已授权的全局源仓时可以继续项目模式。禁止把项目内容写回技能安装副本。

## 写入界限

- 已有项目只补有证据的缺失内容，不覆盖用户自定义内容。
- 不按模板编号扫描全目录，不默认补齐。
- 不默认清空 `CLAUDE.md` 或 `GEMINI.md`。
- 不用脚本批处理记忆文件。
- 不因为用户没选模板就补写模板 12。
- 项目模式默认只写根目录 `AGENTS.md`。明确指定子包、普通子目录或嵌套仓库时，按 [局部范围](references/local-scope.md) 判断是否需要写入。
- 「给项目指令补上事故入口」按 [事故入口](references/project.md#事故入口) 核对已有索引。旧副本只读，先保留原指向。迁移指令不包含搬迁事故数据、复制模板或安装技能。
- 「记录这次修复」或「预览旧事故迁移」交给 `common-tools` 正式分发的 `record-bug-fix-memory`。未安装仍可读项目索引。仅在明确要求安装时交给 `install-skills` 核对来源和目标，选装全局 `record-bug-fix-memory`，发现同名冲突先停止。

细节、示例和分发约定用到才读：

- `references/step-details.md`
- `references/execution-examples.md`
- `references/magpie.md`
- `templates/` 里的项目模板
- `instructions/` 里的公共正文及 `distribution.json` 中的目标分配
