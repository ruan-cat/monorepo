## 1. 试点

- [x] [新增] `tests/cleanup-agent-resources/temp-resources.test.mjs` - 覆盖成功回收、命令失败、链接、保护数据、历史路径和容量阈值，核对平台跳过项
- [x] [新增] `ai-plugins/common-tools/skills/cleanup-agent-resources/scripts/temp-resources.mjs` - 用标准库实现 audit 与 run 两个入口，校验身份、占用、挂载并验证回收回执

## 2. 临时资源与公共约束

- [x] [修改] `ai-plugins/common-tools/skills/cleanup-agent-resources/SKILL.md` - 区分临时资源、Windows 进程和 Git 工作树入口，保留各自授权边界
- [x] [新增] `ai-plugins/common-tools/skills/cleanup-agent-resources/references/temporary-resources.md` - 说明只读审计、独占命令、保留原因及适用平台
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/instructions/common/05-engineering.md` - 写明独占、回收、规模阈值和定时授权条件
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/distribution.json` - 同步工程正文 SHA256，保持客户端列表
- [x] [修改] `tests/init-ai-md/fixtures/instruction-delivery-manifest.json` - 独立核对正文长度和 SHA256
- [x] [修改] `tests/init-ai-md/modes.test.ts` - 断言回收时机、失败证据和定时条件
- [x] [修改] `docs/global-ai-instructions.md` - 从正文刷新全文页并比对生成结果
- [x] [修改] `ai-plugins/common-tools/skills/use-pnpm/SKILL.md` - 区分硬链接内容与目录联接的删除边界
- [x] [修改] `ai-plugins/dev-skills/skills/use-openspec/SKILL.md` - 按交付目标拆分，统一首日和依赖编号，保留单目标试点
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md` - 链接改名回归规则并区分源码与行为验证
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/references/evaluation.md` - 补旧名自然语言、显式命令、热安装冲突与真实低成本模型验证

## 3. 题集维护

- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/evals/evals.json` - 追加临时资源阈值与授权执行题，核对历史题保留
- [x] [修改] `ai-plugins/common-tools/skills/init-ai-md/evals/triggers.json` - 补充临时资源阈值与授权触发正反例并检查结构
- [x] [修改] `ai-plugins/common-tools/skills/use-pnpm/evals/evals.json` - 追加 Windows 链接边界执行题，核对历史题保留
- [x] [修改] `ai-plugins/common-tools/skills/use-pnpm/evals/triggers.json` - 补充 Windows 链接边界触发正反例并检查结构
- [x] [修改] `ai-plugins/dev-skills/skills/use-openspec/evals/evals.json` - 追加跨日编号与单目标分批执行题，核对历史题保留
- [x] [修改] `ai-plugins/dev-skills/skills/use-openspec/evals/triggers.json` - 补充跨日编号与单目标分批触发正反例并检查结构
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/evals/evals.json` - 追加旧名迁移与安装冲突执行题，核对历史题保留
- [x] [修改] `ai-plugins/common-tools/skills/ruancat-skill-creator/evals/triggers.json` - 补充旧名迁移与安装冲突触发正反例并检查结构

## 4. 仅限莱卡云日本主力机

下列 common/ 前缀表示独立的通用工作区。模板存在不代表已部署。

- [x] [修改] `common/.agents/skills/use-vps/SKILL.md` - 仅在主力机任务封存场景引导到专用模板
- [x] [修改] `common/.agents/skills/use-vps/evals/evals.json` - 覆盖成功封存、占用保护与禁止外扩
- [x] [新增] `common/.agents/skills/use-vps/templates/codex/task-scratch/README.md` - 说明创建、成功封存、预览、定时回收与停用方法
- [x] [修改] `common/.agents/skills/use-vps/servers/jp-vps-ser562902015887/README.md` - 链接本机专用资源维护入口
- [x] [新增] `common/.agents/skills/use-vps/servers/jp-vps-ser562902015887/task-scratch/status.md` - 分开记录模板测试和实际部署状态
- [x] [新增] `common/.agents/skills/use-vps/templates/codex/task-scratch/codex-task-scratch` - 限定专用封存区和结束超过 7 天的任务，排除活动或未知状态
- [x] [新增] `common/.agents/skills/use-vps/templates/codex/task-scratch/test.py` - 验证时间边界、范围外目录及占用保护
- [x] [新增] `common/.agents/skills/use-vps/templates/codex/task-scratch/systemd/codex-task-scratch.service` - 核对调用入口与专用范围
- [x] [新增] `common/.agents/skills/use-vps/templates/codex/task-scratch/systemd/codex-task-scratch.timer` - 核对定时器只关联专用服务

题集勾选只表示结构与历史检查通过。真实模型、跨平台执行和服务器实际状态按设计分别验收。
