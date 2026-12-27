# repository-formatting-rollout Specification

## Purpose

让用户依据真实编辑体验选择哪些仓库切换格式化方案。每个目标都能独立核对保存、提交和批量排版的结果，保留原文、项目检查及并行工作，并能单独撤回。

## Requirements

### Requirement: 推广范围由用户决定

执行者 SHALL 区分既有试点、观察反馈、本轮迁移的仓库及本轮全量改写的仓库。

#### Scenario: 新会话只要求恢复进度

- **WHEN** 用户只要求查看进度、继续观察或记录体验
- **THEN** 只汇报或记录反馈，不切换其他仓库，不改写存量，不自行进入下一阶段

#### Scenario: 仅同意部分仓库迁移

- **WHEN** 本轮只处理指定仓库
- **THEN** 仅处理指定且核实身份的目标，分别报告配置、存量、提交和远端状态，未列入本轮的动作保持待定

### Requirement: 格式化结果可以复现

每个目标 SHALL 优先保证人工保存一次即可排版并落盘。显式保存、命令行、暂存和 PR 共享根配置及项目开发依赖，不为编辑器另设排除策略。

#### Scenario: 包清单字段自动排序

- **WHEN** 目标项目采用 Oxfmt 默认模板，未忽略的 package.json 中 engines 位于 name 之前
- **THEN** 保存、根 format 和暂存入口 SHALL 将 name 排在 engines 之前，保留 scripts 与条件导出的键顺序，不新增清单专用命令
- **AND** 普通 JSON 的键顺序保持不变，重复格式化无新差异

#### Scenario: 手写 Markdown 显式保存

- **WHEN** 用户在长 Markdown、历史报告或其他手写 Markdown 中加入中英混排、标题冗余空格和连续空行并按一次 Ctrl+S
- **THEN** 排版错误被修正，磁盘内容和编辑器一致，任务编号、状态注释与正文含义保留
- **AND** 提示词文件按普通 Markdown 对待，不单列语言，不强制样本。即使延迟自动保存刚落盘，显式保存仍须工作。文件多、历史久或差异大均不能作为忽略理由

#### Scenario: 统一格式化器来源

- **WHEN** 在已安装依赖的迁移仓库打开 VS Code
- **THEN** 工作区显式关闭 Prettier，Oxc 和 rumdl 使用根开发依赖对应的工具，实际来源和版本与 CLI 一致，不改全局自动保存

#### Scenario: 混合文档显式保存

- **WHEN** 普通文档和技能文档包含中文英数、连续空行、表格、链接、代码围栏与前置元数据
- **THEN** 落盘标题、间距和空行符合约定，链接目标、状态注释、围栏示例及元数据保持完整
- **AND** 对照批量、暂存和适用的 PR 输出，重复执行没有新增差异。未实际触发的入口不能记为通过

#### Scenario: 显式指定受保护文件

- **WHEN** 构建产物、锁文件或已核实必须逐字保留的机器数据显式进入保存、命令行或暂存路径
- **THEN** 格式化过程不改变其字节，锁文件仅由包管理器在依赖变更阶段更新

### Requirement: 既有检查和未提交内容不丢失

目标仓库 SHALL 保留原有检查、专用钩子及选择性写回边界。

#### Scenario: 同一文件存在未暂存段落

- **WHEN** 提交部分暂存的中文空格路径文件
- **THEN** 未暂存内容仍留在工作区，提交仅含预期内容，既有检查失败仍阻止提交

#### Scenario: 云端写回

- **WHEN** 已启用同仓 PR 自动排版
- **THEN** 仅写回本轮变更文件，外部来源、机器人自身提交和无差异输入不会产生写回

#### Scenario: 开发分支只读格式检查

- **WHEN** 目标仓没有 `dev` push 的实际 Actions
- **THEN** 新增只读格式检查工作流，仅在 `dev` push 运行最小格式验证
- **AND** 该工作流不写回、不上传、不部署。已有 `dev` CI 的仓库复用现有入口

### Requirement: 全量改写可独立撤回

执行者 MUST 在单仓干净基线和独占写入窗口内进行本轮全量改写，分别保存配置与纯格式变更证据。

#### Scenario: 基线不干净或所有权变化

- **WHEN** 有未确认的写入者、暂存、未暂存、未跟踪改动或基线发生变化
- **THEN** 不启动或暂停该仓全量操作，保护现场，不代提交、收起或回退他人文件

#### Scenario: 完成或发现回归

- **WHEN** 全量处理产生差异
- **THEN** 核对保护路径、语义、项目检查和幂等性。通过后将本批纯格式变化合为一个独立 `style` 提交，失败则中止扩批并给出该仓回退点
- **AND** 成功、失败或中断均清理自建临时产物并解除协调，未完成项目保留真实状态

### Requirement: 统一性收尾保持根入口与扫描边界

本轮收尾 SHALL 保持根 `format` 字面量与已锁定工具版本不变，只调整根配置、保存、暂存和 PR 候选边界。子包保持原样。

#### Scenario: rumdl 目录扫描尊重 Git 文件规则

- **WHEN** 目标仓根 `.rumdl.toml` 进入统一性收尾
- **THEN** 删除会盖掉 Git 文件规则的正向 `include`，保留 MD089 和 `force-exclude = true`
- **AND** 用单条共享 glob 排除 mdx、mdown、mkd、mkdn、mdwn、rmd、qmd，大小写样本均被排除
- **AND** `.gitignore` 负责扫描。已证实生成物和第三方按适用文件类型在 rumdl 与 Oxfmt 两侧显式保护。普通手写文件包括 tsconfig 原则上解除保护；有证据冲突则保留并记录

#### Scenario: 保存动作先验证继承再统一

- **WHEN** 工作区保存配置进入统一性收尾
- **THEN** 先验证 `source.fixAll.rumdl` 的继承结果，再统一为 `explicit`
- **AND** 保留必要业务 lint 与用户导入偏好，不改全局设置

#### Scenario: 暂存与提交消息入口显式且串行

- **WHEN** 根钩子执行暂存格式化或提交消息校验
- **THEN** lint-staged 显式使用 `--config ./lint-staged.config.<实际后缀> --concurrent false`
- **AND** `commit-msg` 的消息文件参数带引号，既有专属门禁保持有效

#### Scenario: Oxfmt PR 使用普通文件候选

- **WHEN** 同仓 PR 自动排版处理变更文件
- **THEN** 候选为普通文件，由 `oxfmt --no-error-on-unmatched-pattern` 判断是否支持
- **AND** Markdown `.md` / `.markdown` 大小写一致且先 rumdl。链接与非普通文件被跳过
- **AND** NUL 路径、坏基线早失败、同仓权限、精确暂存和安全写回保持原边界。旧 Prettier 分支继续可用

#### Scenario: 收尾试点逐仓验收

- **WHEN** 执行第 7 节统一性收尾试点
- **THEN** 先完成技能 `init-prettier-git-hooks`、`init-vscode` 与 `tests/`，再串行 common、learn-nitro-starter-with-vercel、11comm、hzx10
- **AND** 每仓推送 `dev`、确认实际 Actions 并回填回执后，才进入下一仓。本轮新增任务在完成前保持未勾选
