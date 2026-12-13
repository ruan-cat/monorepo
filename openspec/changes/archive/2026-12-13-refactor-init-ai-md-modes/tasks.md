# Tasks

## 全程执行要求

执行前阅读 [调度、预算、验证矩阵与接力格式](design.md#执行治理)。主代理登记任务包、真实写集和预算。每项经过自检、工具验证、独立审核、主代理核验四步，未经审核或证据过期不得勾选。最多两次自动返工。补漏先更新本清单，再运行 `openspec validate refactor-init-ai-md-modes --strict`。

先固定试点及负例。2.9 完成候选后先执行 3 组，再准备 5.1～5.3 的验证并审核承接关系，随后才允许第 4 组退役；最后复跑 5 组并交接。

- [x] [新增] `openspec/changes/refactor-init-ai-md-modes/checkpoint.md` - G.1 首次派发前建档，每批、阻塞和交接时更新实际用量、尝试与证据。阶段末演练中断恢复并独立核账，确认无失效放行或未决项后才勾选。

本仓执行第一阶段。先审阅 [设计与模板差异](design.md)，再按顺序实施。试点不修改入口或用户目录。删除旧模板前需确认替代文件、引用和恢复点，未获授权时保留原件并排除自动扫描。补漏先更新本清单，再执行 `openspec validate refactor-init-ai-md-modes --strict`。

## 1. 试点批次

- [x] [新增] `tests/init-ai-md/fixtures/minimal-project.md` - 1.1 给出无测试命令和无项目事实两组输入、预期输出及禁止新增项。
- [x] [新增] `tests/init-ai-md/fixtures/mixed-policy.md` - 1.2 固定同节混合个人偏好、推送例外、旧入口冲突的样例，列出不可删原文。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/references/project.md` - 1.3 用两组样例试写按事实生成流程，核对空输入零写入、第二次无差异。

## 2. 主体任务 · 模式边界与项目产物

- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/references/global.md` - 2.1 限定授权源仓和指令集组合，列出报告、superpowers 与发版流程的按需入口。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/references/migration.md` - 2.2 规定按段预览、等价证据、用户确认、文件漂移中止、逐项恢复与二次初始化。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/templates/project-overview.md` - 2.3 只输出可核对的项目用途、关键路径、权限和例外，跳过空节。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/templates/project-commands.md` - 2.4 从清单提取开发、测试、发布命令，禁止推断 Vitest 或 Changesets。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/templates/project-skills.md` - 2.5 按本地技能名、触发条件和入口去重，缺少事故技能时仅提示可选安装。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/templates/12.memorix-memory-governance.md` - 2.6 仅对适用项目保留黄金集、hooks 与数据目录约束，保留自定义 retention。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/step-details.md` - 2.7 移除强制补写、整节覆盖、自动删节及强装分支，定义旧入口迁回与按需导航。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/execution-examples.md` - 2.8 补齐三模式、模糊请求、空选项、独有内容迁回、同名例外和重复执行的预期差异。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/SKILL.md` - 2.9 保留名称，按意图只加载对应流程，声明只读问答和写入界限，移除旧编号扫描、默认清空及批处理。

## 3. 公共指令源与交付约定

- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/instructions/common/01-language.md` - 3.1 合并中文沟通和问询节奏，排除产品私有约定。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/instructions/capabilities/02-codegraph.md` - 3.2 保留索引存在性判断和工具回退，禁止隐式建索引。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/instructions/common/03-git.md` - 3.3 只保留通用提交边界与凭据纪律，不传播仓库推送授权。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/instructions/capabilities/04-memorix.md` - 3.4 只提取发现与授权共识，保留各产品自己的启动流程。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/instructions/common/05-engineering.md` - 3.5 合并简单任务、按需读取和验证纪律，剔除项目命令。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/instructions/harnesses/06-workbuddy.md` - 3.6 提取双版本会话偏好，避免复制个人档案。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/instructions/platforms/windows.md` - 3.7 提取 PowerShell 路径、超时与进程纪律，限定 Windows。
- [x] [新增] `ai-plugins/common-tools/skills/init-ai-md/references/magpie.md` - 3.8 列出七份正文的目标、顺序、摘要生成方式、不可关联文件及上游交付证据格式。

## 4. 替代项验收后退役旧模板

- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/01.主动问询实施细节.md` - 4.1 确认 01-language 承接有效内容，核对旧文件名引用后退役。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/02.编写测试用例规范.md` - 4.2 确认 project-commands 的测试入口承接有效内容，核对旧文件名引用后退役。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/03.报告编写规范.md` - 4.3 确认项目流程的报告约定承接有效内容，核对旧文件名引用后退役。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/04.生成发版日志的操作规范.md` - 4.4 确认发版专项入口承接有效内容，核对旧文件名引用后退役。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/06.终端操作注意事项（防卡住）.md` - 4.5 确认 Windows 指令承接有效内容，核对旧文件名引用后退役。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/07.简单任务的高效执行原则.md` - 4.6 确认 05-engineering 中的两个原章节承接有效内容，核对旧文件名引用后退役。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/08.本项目的技能表.md` - 4.7 确认 project-skills 承接有效内容，核对旧文件名引用后退役。
- [x] [删除] `ai-plugins/common-tools/skills/init-ai-md/templates/10.使用superpower技能的个人偏好.md` - 4.8 确认 global 中的按需约定承接有效内容，核对旧文件名引用后退役。

## 5. 回归与交接

- [x] [修改] `tests/init-ai-md/memorix-governance.test.ts` - 5.1 经确认后把 INIT-01 改为条件治理正反例，保留 INIT-02/03 对自定义内容和路径的保护。
- [x] [新增] `tests/init-ai-md/modes.test.ts` - 5.2 验证路由、流程引用、模板清单和旧规则不回流。另在隔离副本执行设计中的五组对话，区分静态测试与行为验收。
- [x] [新增] `tests/init-ai-md/package.test.ts` - 5.3 检查交付包七份指令均非空且可独立定位，排除说明页，验证缺失、漂移和错误目录被拒绝。
- [x] [修改] `ai-plugins/common-tools/README.md` - 5.4 更新技能入口与兼容性说明，检索旧路径。运行 pnpm exec vitest run tests/init-ai-md 和严格校验，向 common 交接候选版本、摘要、样例差异和未验证项，不自动发布。

## 6. 审核整改

独立审核判定先前放行失效。下面这些未取得新证据前保持未勾选。

- [x] [修改] `ai-plugins/skill-registry.json` - 6.1 用注册表生成器同步 init-ai-md 的 26.0.0 与描述，并用 version-coherence 测试验收。不因此发布插件。
- [x] [新增] `tests/init-ai-md/fixtures/instruction-delivery-manifest.json` - 6.2 冻结七份正文的路径、字节、SHA256 和适用目标。
- [x] [修改] `tests/init-ai-md/package.test.ts` - 6.3 真实文件对照独立摘要。递归拒绝额外文件、说明页、正文漂移、重复路径和错误目录。隔离副本注入负例。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/migration.md` - 6.4 等价覆盖和生效证据放在编辑前。写明替代来源、版本、漂移中止和逐项恢复。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/execution-examples.md` - 6.5 补全局只写授权源、混合意图、只读问答、证据缺失、预览漂移、迁移后两轮和逐项恢复。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/templates/12.memorix-memory-governance.md` - 6.6 按证据逐条选入。仅有 retention 时不写入黄金集或 hooks 条款。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/SKILL.md` - 6.7 项目模式默认只写根指令。事故技能安装单独展示路径并取得确认。
- [x] [修改] `ai-plugins/common-tools/CHANGELOG.md` - 6.8 Unreleased 改为 26.0.0 的当前行为，不再把 22.0.0 的清空和无条件安装当作待发布行为。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/project.md` - 6.9 模板 12 按证据逐条选入。事故技能安装不属于默认写集。
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/references/step-details.md` - 6.10 安装事故技能前单独列出路径并确认，核对扁平副本和嵌套副本。
