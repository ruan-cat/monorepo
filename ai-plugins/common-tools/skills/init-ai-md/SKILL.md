---
name: init-ai-md
description: >-
  初始化、迁移和增量更新项目 AI 记忆文件，以 AGENTS.md 作为唯一事实来源。
  通过交互式选择和差异对比，智能补全记忆项内容。触发条件：
  当用户提及初始化记忆文件、更新 AGENTS.md、迁移 CLAUDE.md/GEMINI.md、同步 AI 记忆、
  init-ai-md 等关键词时主动调用。
  Use when initializing, migrating, or incrementally updating project AI memory documents.
  The skill maintains the canonical root AGENTS.md, redirects CLAUDE.md and GEMINI.md,
  and manages the project-level record-bug-fix-memory skill.
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "25.0.1"
---

# init-ai-md 技能说明

本技能用于在项目中快速初始化和增量更新 AI 记忆文件。通过**交互式选择**和**差异对比补全**，帮助用户精确管理 AI 记忆文件内容。

## 核心功能

1. **初始化 AGENTS.md**：检查并创建项目唯一的 AI 记忆文件
2. **交互式选择**：扫描现有内容和可用模板，让用户选择需要的记忆项
3. **差异对比补全**：深度对比文本差异，仅补全缺失内容而非全量替换
4. **旧模式迁移**：将 legacy CLAUDE.md / GEMINI.md 内容恢复到 AGENTS.md，并把两个旧文件清空为重定向；将嵌套目录中的 `record-bug-fix-memory` 压平到 `.agents/skills/record-bug-fix-memory/`
5. **技能表管理**：扫描项目中 `.agents/skills/` 目录下的现有技能，在 AGENTS.md 中创建并维护「本项目的技能表」章节
6. **内置技能初始化**：支持将 `record-bug-fix-memory` 等内置技能模板部署到项目的 `.agents/skills/` 目录中

## 唯一文档与旧模式处理

- `AGENTS.md` 是唯一事实来源；所有模板章节和技能表只写入该文件。
- 根目录存在的 `CLAUDE.md`、`GEMINI.md` 必须删除全部原有内容，只保留：

  ```text
  请阅读本项目根目录内的 AGENTS.md 文档。@AGENTS.md
  ```

- 每次执行都删除 `AGENTS.md` 中「获取技术栈对应的上下文」二级章节及正文。
- `record-bug-fix-memory` 缺失时无条件安装到 `.agents/skills/record-bug-fix-memory/`；只认两个旧嵌套目录（见步骤 5：`` `.agents/skills/` `` + `` `fix-bug/record-bug-fix-memory/` ``；`` `.claude/skills/` `` + `` `fix-bug/record-bug-fix-memory/` ``），将其中的 Markdown 剪切到扁平目录。

## 文档读取策略

- 第一次只读目录/标题结构（grep "^##" file）
- 根据任务需要，用 offset/limit 只读相关章节
- 更新文档时用 Edit 的精准替换，不要 Read 全文再 Write 全文

## 执行流程

### 步骤 1：检查 AGENTS.md 文件

1. 检查项目根目录是否存在 `AGENTS.md`、`CLAUDE.md`、`GEMINI.md` 文件
2. 如果 `AGENTS.md` 不存在：
   - 如果存在非空 `CLAUDE.md` 或 `GEMINI.md`，先将其内容迁移为新的 `AGENTS.md`
   - 如果两个 legacy 文件都存在且内容不同，使用 `AskUserQuestion` 让用户选择需要保留的内容
   - 如果三者都不存在或均为空，创建 `AGENTS.md`，并确保内容以**中文**编写
3. 如果 `AGENTS.md` 已存在：
   - 读取现有内容，准备进行扫描分析
4. 对根目录存在的 `CLAUDE.md`、`GEMINI.md` 删除全部原有内容，只保留：
   - `请阅读本项目根目录内的 AGENTS.md 文档。@AGENTS.md`
5. 从 `AGENTS.md` 中删除「获取技术栈对应的上下文」二级章节及其正文

### 步骤 2：扫描分析

1. **扫描目标文件**：
   - 提取 `AGENTS.md` 中所有的**二级标题**（`## xxx`）
   - 记录每个二级标题下的内容摘要
   - 建立现存记忆项清单

2. **扫描模板目录**：
   - 读取 `templates/` 目录下的所有模板文件名（不包含已删除的技术栈上下文模板）
   - 按照**数字前缀顺序**排序（如 `01.xxx.md`、`02.xxx.md`）
   - 提取每个模板文件内的二级标题
   - 建立可用记忆项清单
   - 把 `templates/12.memorix-memory-governance.md` 标记为 mandatory：它不进入多选，每次执行都强制增量处理

3. **对比分析**：
   - 对比现存记忆项和可用记忆项
   - 识别三类情况：
     - **缺失**：模板中有但目标文件中没有的记忆项
     - **需更新**：标题相同但内容存在差异的记忆项
     - **已完整**：内容完全一致的记忆项

### 步骤 3：交互选择

**必须**使用 `AskUserQuestion` 工具与用户交互：

1. **展示扫描结果**：
   - 列出当前 AGENTS.md 中已存在的记忆项（二级标题列表）
   - 列出 templates 目录中可用的记忆项

2. **生成选择问题**：
   - 使用 `AskUserQuestion` 工具的 `multiSelect: true` 模式
   - 将每个可用记忆项作为一个选项
   - 生成选项时必须排除 `12.memorix-memory-governance.md`，它不接受用户取消
   - 选项描述中标注该记忆项的当前状态：
     - `[缺失]` - 目标文件中不存在
     - `[需更新]` - 存在但内容不完整
     - `[已完整]` - 内容已完全一致
   - 默认推荐选中状态为`[缺失]`和`[需更新]`的记忆项

3. **询问示例**：

   ```plain
   请选择需要处理的记忆项：

   选项：
   - 主动问询实施细节 [需更新] - 内容存在差异，将补全缺失部分
   - 编写测试用例规范 [缺失] - 将新增此记忆项
   - 报告编写规范 [已完整] - 内容一致，无需更新
   ```

4. **等待用户选择**：
   - 用户可多选需要处理的记忆项
   - 用户可选择"其他"输入自定义需求

### 步骤 4：差异对比与增量补全

对用户选择的每个记忆项，执行**精细的差异对比**：

1. **逐行对比原则**：
   - 深度阅读目标文件中该记忆项的完整内容
   - 深度阅读模板文件中该记忆项的完整内容
   - 逐行/逐段落进行对比

2. **识别差异类型**：
   - **缺失行**：模板中有但目标文件中没有的行
   - **缺失段落**：模板中有但目标文件中没有的完整段落
   - **缺失子标题**：模板中有但目标文件中没有的三级/四级标题及其内容
   - **内容差异**：同一位置但文本不同（需谨慎处理，可能是用户自定义内容）

3. **增量补全策略**：
   - **仅补全缺失内容**，不全量替换
   - 执行要求第 8 条点名的缩短模板除外：那些章节用模板整节替换
   - 保持目标文件中已有的自定义内容
   - 在合适的位置插入缺失的行/段落
   - 保持内容的逻辑顺序和层级结构

4. **示例**：

   假设目标文件 `AGENTS.md` 存在以下内容：

   ```markdown
   ## 编写测试用例规范

   测试文件使用 `*.test.ts`，放在项目的 tests 目录中。

   - 使用 `describe` 和 `test` 组织测试用例
   ```

   对应模板的内容：

   ```markdown
   ## 编写测试用例规范

   测试文件使用 `*.test.ts`，放在项目的 tests 目录中。

   - 使用 `describe` 和 `test` 组织测试用例
   ```

   **正确的处理方式**：
   - 识别缺失内容：
     - 缺失列表项："- 使用 `describe` 和 `test` 组织测试用例"
   - 在原有内容的对应位置补全缺失项
   - **不要**全量替换整个章节

5. **禁止事项**：
   - **禁止**使用任何形式的脚本进行批处理（Python、TypeScript、Shell 等）
   - **禁止**一股脑复制粘贴整个模板内容
   - **禁止**覆盖用户的自定义内容

模板 12 不依赖用户选择：即使选择为空也强制增量处理，只补缺失内容，不覆盖用户自定义内容。同义规则已在目标文件存在时不重复追加。

### 步骤 5：初始化或升级本地技能

在完成 AGENTS.md 内容更新后，检查项目是否需要部署或压平内置技能 `record-bug-fix-memory`。

**唯一部署位置**：`.agents/skills/record-bug-fix-memory/SKILL.md`（扁平目录，无 `fix-bug` 中间层）。

**只认的两个旧嵌套目录**（以下两段路径拼接后即为完整嵌套路径）：

- `` `.agents/skills/` `` + `` `fix-bug/record-bug-fix-memory/` ``
- `` `.claude/skills/` `` + `` `fix-bug/record-bug-fix-memory/` ``

1. **检查技能模板目录**：
   - 读取 `templates/record-bug-fix-memory/` 目录，确认内置技能模板可用
   - 模板的 `template-version` 当前为 `2.0.0`（仅作参考；**不再**因项目副本的 `template-version` 缺失或低于 `2.0.0` 而整篇替换 `SKILL.md` 正文）

2. **正文来源判断顺序**（确定以哪份 `SKILL.md` 为正文，再决定是否从模板复制）：
   1. 扁平目录 `.agents/skills/record-bug-fix-memory/SKILL.md` 已存在 → 以它为正文来源
   2. 否则，`` `.agents/skills/` `` + `` `fix-bug/record-bug-fix-memory/SKILL.md` `` 存在 → 以它为正文来源
   3. 否则，`` `.claude/skills/` `` + `` `fix-bug/record-bug-fix-memory/SKILL.md` `` 存在 → 以它为正文来源
   4. 三处都没有 → **情况 A**：将 `templates/record-bug-fix-memory/SKILL.md` 复制到扁平目录

3. **压平搬迁（无论 `template-version` 高低，只要存在旧嵌套目录就必须执行）**：
   - 若正文来源不在扁平目录，将对应 `SKILL.md` 放到扁平目录（不整篇换成模板）
   - 将两个旧嵌套目录中的 **Markdown 文件剪切**到 `.agents/skills/record-bug-fix-memory/`；**同名文件不覆盖**（扁平目录已有则保留）
   - 两个旧目录同时存在、扁平目录尚无对应文件时：以 `.agents` 嵌套目录中的文件为准，再从 `.claude` 嵌套目录补缺失的 Markdown
   - `` `.claude/skills/` `` + `` `fix-bug/record-bug-fix-memory/` `` 内**只剪切该技能目录下的 Markdown**；其余 `.claude` 下文件不动
   - 旧嵌套路径若是**软链接**：停下来单独报告，不搬迁
   - **非 Markdown** 留在原目录并写入报告，**不删除**含非 Markdown 的旧目录
   - 仅删除**已变空**的 `record-bug-fix-memory` 目录与**已变空**的上一层 `fix-bug` 目录；`.claude` 与 `.claude/skills` **即使变空也保留**
   - 旧嵌套路径**不留**跳转说明或重定向 stub

4. **内嵌案例拆分（情况 C）**：
   - 检查扁平目录内 `SKILL.md` 是否仍内嵌大段事故记录正文
   - 判断方法：检测 `###` 三级标题下是否存在超过 10 行的内容块
   - 若存在：提取每条事故记录（`###` 三级标题 + 正文），在扁平目录创建 `YYYY-MM-DD-{slug}.md`（日期从标题提取或使用当前日期；slug 从标题关键词生成）
   - 在 `SKILL.md` 的「案例索引」章节为每条拆分案例生成摘要索引；**不**因 `template-version` 用模板整篇替换正文

5. **路径字符串收敛**（`init-ai-md` **仅**修改以下两处，不在全仓库批量替换）：
   - 扁平目录 `.agents/skills/record-bug-fix-memory/SKILL.md` 内的四段完整旧路径前缀
   - `AGENTS.md`「本项目的技能表」中 `record-bug-fix-memory` **那一行**内的四段完整旧路径前缀

   四段「原文」前缀与对应「替换为」见发版规格 `docs/prompts/release-ai-plugins/2026-11-7-init-ai-md-with-new-local-skills/spec.md` 的「文本」表（含 `.agents` / `.claude` 与正斜杠、反斜杠共四行）。执行时仅替换前缀，后缀如 `/SKILL.md`、`\SKILL.md`、具体案例文件名保持不动。

6. **执行分支摘要**（不再询问是否安装或搬迁）：

   **情况 A：全新部署** — 三处均无 `SKILL.md`，复制模板到扁平目录；「案例索引」初始为空。

   **情况 C：内嵌案例拆分** — 见上文第 4 步；案例文件落在扁平目录。

   **情况 E：`template-version` ≥ 2.0.0 或缺失/偏低** — **不**按版本号整篇替换 `SKILL.md` 正文；**仍执行**第 3 步压平搬迁与第 5 步路径收敛。情况 E「已是最新」仅表示跳过版本驱动的正文替换，**不表示**可保留嵌套目录不搬迁。

### 步骤 6：生成/更新「本项目的技能表」

在步骤 5 完成后（无论是否部署了新技能），都需要生成或更新技能表：

1. **扫描项目技能**：
   - 扫描项目 `.agents/skills/` 目录下的所有 `SKILL.md` 文件
   - 如果 `.agents/skills/` 不存在，回退检查 `.claude/skills/`（旧格式遗留），若存在旧格式则提示用户先执行步骤 5 的迁移操作
   - 读取每个技能的 `name` 和 `description`（从 YAML frontmatter 中提取）
   - 记录每个技能的相对路径

2. **生成技能表内容**：
   - 参考 `templates/08.本项目的技能表.md` 的格式
   - 为每个扫描到的技能生成一条条目，格式如下：
     ```markdown
     - `{技能名称}`
       - 路径：`{技能相对路径}`
       - 用途：{技能描述}
       - 触发时机：{从技能 SKILL.md 中提取的使用场景}
       - 参考作用：{从技能 SKILL.md 中提取的参考信息}
       - 约束：{从技能 SKILL.md 中提取的边界约束}
     ```
   - **特殊处理 `record-bug-fix-memory`**：该技能采用双层存储架构，技能表条目必须额外包含存储架构说明和阅读指引，格式如下：
     ```markdown
     - `record-bug-fix-memory` — `.agents/skills/record-bug-fix-memory/SKILL.md` — bug 修复后的经验与事故记录沉淀（非调试流程本身）。
       - **存储架构**：双层存储。SKILL.md 只放流程指导和摘要索引，详细案例存储在同目录下的独立 `YYYY-MM-DD-{slug}.md` 文件中。
       - **阅读方式**：使用此技能前，先读 SKILL.md 了解流程，再根据「案例索引」章节按需读取相关的独立案例文件。
       - **写入方式**：新增经验时，创建独立案例文件，同时在 SKILL.md 的「案例索引」追加摘要。禁止将完整事故正文写入 SKILL.md。
     ```

3. **插入或更新 AGENTS.md**：
   - 如果 AGENTS.md 中已存在「## 本项目的技能表」章节：执行差异对比，仅补全新增或变更的技能条目
   - 如果不存在：将技能表章节插入到 AGENTS.md 的**一级标题之后、其他二级标题之前**（即紧跟在文件开头的项目描述之后）

4. **技能表位置要求**：
   - 技能表**必须**位于所有其他二级标题之前
   - 这确保 agent 在读取 AGENTS.md 时最先看到可用的技能清单

### 步骤 7：收敛旧 AI 记忆文件

1. 检查项目根目录是否存在 `CLAUDE.md` 或 `GEMINI.md` 文件
2. 如果存在这些文件，删除全部原有内容（包括 frontmatter、标题和项目规则）
3. 仅写入：`请阅读本项目根目录内的 AGENTS.md 文档。@AGENTS.md`
4. 回读并确认两个文件内容逐字一致；此固定迁移动作不需要询问用户

## 模板文件规范

### 目录结构

```plain
init-ai-md/
├── SKILL.md              # 技能说明文件
└── templates/            # 模板文件目录
    ├── 01.主动问询实施细节.md
    ├── 02.编写测试用例规范.md
    ├── 03.报告编写规范.md
    ├── 04.生成发版日志的操作规范.md
    ├── 06.终端操作注意事项（防卡住）.md
    ├── 07.简单任务的高效执行原则.md
    ├── 08.本项目的技能表.md          # 技能表章节模板
    ├── 10.使用superpower技能的个人偏好.md
    ├── 12.memorix-memory-governance.md  # 必选模板：不进入多选，每次强制增量合并
    └── record-bug-fix-memory/       # 内置技能模板
        └── SKILL.md                 # record-bug-fix-memory 技能模板
```

### 模板文件命名规范

- **前缀**：两位数字（01-99），决定插入顺序
- **分隔符**：使用英文句点 `.`
- **名称**：中文描述性名称
- **后缀**：`.md`

### 模板内容规范

1. 模板文件**只包含二级目录**，不包含一级目录
2. 单个模板可包含多个二级目录
3. 二级目录标题即为插入后的章节标题
4. 内容使用简体中文编写

### 内置技能模板规范

`templates/` 目录下除了序号前缀的记忆项模板外，还可以包含子目录形式的**内置技能模板**：

1. 内置技能模板以独立子目录存放（如 `templates/record-bug-fix-memory/`）
2. 每个内置技能模板目录中必须包含 `SKILL.md` 文件
3. 内置技能模板的 `SKILL.md` 遵循 Claude Code Skills 的 YAML frontmatter 规范
4. 内置技能模板中不应包含项目特有的内容（如具体的仓库级事故记录），这些内容应在部署后由项目积累
5. 内置技能模板部署到项目时，目标路径为 `.agents/skills/{类别}/{技能名}/SKILL.md`

> 以下内容已逐字下沉至 references/：五个执行场景示例见 [`references/execution-examples.md`](references/execution-examples.md)；「技能表管理详细说明」「内置技能部署详细说明」「交互选择详细说明」见 [`references/step-details.md`](references/step-details.md)。执行对应步骤需要示例或实现细节时按需读取。

## 触发场景

本技能应在以下场景**主动调用**：

### 明确触发

1. 用户提及 "init-ai-md"
2. 用户提及 "初始化记忆文件"
3. 用户提及 "更新 AGENTS.md"
4. 用户提及 "同步 AI 记忆"

### 上下文触发

5. 用户新建项目时（建议初始化）
6. 用户克隆项目后首次使用 Claude Code
7. 用户询问如何规范化 AI 记忆文件
8. 用户抱怨 AI 记忆文件内容混乱或缺失

## 注意事项

### 核心原则

1. **交互优先**：在处理前必须与用户交互确认，不得自动全量处理
2. **增量补全**：仅补全缺失内容，不全量替换
3. **保护自定义**：用户的自定义内容不得被覆盖
4. **禁止脚本**：不得使用任何脚本进行批处理

### 执行要求

1. **中文优先**：所有生成和更新的内容必须使用简体中文
2. **顺序插入**：严格按照模板文件的数字前缀顺序插入
3. **标题来源**：使用模板内的二级目录标题，而非文件名
4. **前置插入**：新增记忆项插入到原有二级目录**之前**
5. **询问确认**：技能删除时必须询问用户；`CLAUDE.md`/`GEMINI.md` 重定向属于固定迁移动作，不需要询问
6. **强制模板**：`12.memorix-memory-governance.md` 不进入多选，每次执行都强制增量合并；只补缺失内容，不覆盖用户自定义段落
7. **已删除的 05**：`05.沟通协作要求.md` 已并入 `01.主动问询实施细节.md` 的「工作区边界」。目标文件里若仍有「## 沟通协作要求」且正文是计划模式和避免越权，删掉该节。不要和 01 并存
8. **缩短后整节替换**：`02` `03` `04` `06` `07` `10` 用模板正文替换同名二级标题下的全部内容，不要把旧段落留在后面。`07` 里有两个二级标题：「简单任务的高效执行原则」和「文档读取策略」，两节都整节替换。若「简单任务」下面还留着「### 读文档」，删掉那一小节。已删除 `09.Karpathy Guidelines.md`：删掉「## 编码前思考、简洁优先、精准修改与目标驱动执行」整节，改代码规则在 `07`。`04` 不再有「## 术语说明」；该节若只解释两个发版词是同义词，删掉

### 格式保持

1. 保持原有文档的一级标题不变
2. 保持原有文档的项目特定内容不变
3. 仅更新/插入通用提示词部分

### 差异对比判断

判断内容需要更新的依据：

- 二级目录标题相同但内容不完整
- 模板中存在目标文件缺少的行或段落
- 模板中存在目标文件缺少的子标题或列表项

### 禁止事项清单

- **禁止**未经用户选择直接处理所有记忆项
- **禁止**使用 Python/TypeScript/Shell 等脚本批量处理
- **禁止**一股脑复制粘贴整个模板文件内容
- **禁止**覆盖用户在 AGENTS.md 中的自定义内容
- **禁止**跳过交互选择步骤直接执行更新
- **禁止**把模板 12 放进多选，或因为用户未选择任何可选模板就跳过它

## 模板内容参考

详细的模板内容请查看 [templates/](templates/) 目录下的各个模板文件。

---

## 参考资源

- **Claude Code 文档**: https://code.claude.com/docs/zh-CN/skills
- **技能最佳实践**: https://platform.claude.com/docs/zh-CN/agents-and-tools/agent-skills/best-practices
