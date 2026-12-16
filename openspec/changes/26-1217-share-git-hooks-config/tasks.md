# 共享 Git 钩子实施清单

本清单尚未执行。新会话收到明确实施请求后，先运行 `openspec status --change 26-1217-share-git-hooks-config`，核对 [设计中的基线](design.md) 和 [验收场景](specs/shared-git-hooks/spec.md)。默认仅在 monorepo 工作，消费仓特征用脱敏样例复现。临时仓库置于系统临时目录，禁用外部模板并隔离 Git 环境，完成后清理。每批验证通过才勾选，新增文件或补漏先写回本清单并重新严格校验。

## 1. 试点批次

- [ ] [新增] `configs-package/git-hooks-config/src/lint-staged.mjs` - 1.1 提取普通 Prettier 和 rumdl + Oxfmt 预设。用 Node 导入，确认命令、互斥匹配和顺序与现有两套模板一致。
- [ ] [新增] `configs-package/git-hooks-config/src/hooks.mjs` - 1.2 提取仅暂存、普通和严格预设，支持显式根文件及保留发现模式。核对含空格消息参数、严格级别和默认关闭后置钩子。
- [ ] [新增] `configs-package/git-hooks-config/tests/presets.test.ts` - 1.3 以 drill-docx 和 monorepo 两种输入对照原始任务，断言导入无写入、模板路径只运行根任务、真实子包可独立接管，单文件 Vitest 通过后进入主体。

## 2. 安装与打包

- [ ] [新增] `configs-package/git-hooks-config/src/install.mjs` - 2.1 仅委托目标仓本地安装器，分离只读比较与获准写入。验证路径冲突、未知脚本、缺失工具均不写入，重复运行无差异。
- [ ] [新增] `configs-package/git-hooks-config/tests/install.test.ts` - 2.2 在临时仓验证主工作区安装、linked 跳过、手改保护、未管理钩子保留、版本变化时回读和中断回退。比较脚本内容及权限，重复安装检查修改时间。
- [ ] [新增] `configs-package/git-hooks-config/src/eol.mjs` - 2.3 提供显式选择的行尾处理，验证仅 CR 差异可恢复，同文件未暂存块、并发改写及链接目标保持不变。
- [ ] [新增] `configs-package/git-hooks-config/package.json` - 2.4 按 package-linter 声明名称、导出、bin、文件集和工具依赖。核验所有入口直接可用，无自动写钩子的依赖生命周期。
- [ ] [修改] `pnpm-lock.yaml` - 2.5 获准更新依赖后只生成目标包所需记录，核对无无关升级、无工作区钩子改写，并用冻结锁文件验证。
- [ ] [新增] `configs-package/git-hooks-config/tests/consumer.test.ts` - 2.6 在脱离源码的临时项目加载打包产物，按设计表覆盖 lint-staged 15、16、17 与 hooks 2.13、2.14 的样本。对照合法与非法标题、三种技能来源、临时索引、部分暂存、行尾、含空格中文路径、改名及失败恢复，记录实测平台和版本。
- [ ] [新增] `configs-package/git-hooks-config/README.md` - 2.7 写明两行示例、实际安装步骤、兼容版本、降级与撤回方法。逐条在隔离项目复放，确认无需全局技能或整仓构建。

## 3. 维护技能与消费方回归

只改分发源码。先按 ruancat-skill-creator 留存原行为与调用方依据。继续支持旧模板、窄范围修复和原安装脚本，保留既有模板注释、PR 及链接门禁边界。

- [ ] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/SKILL.md` - 3.1 增加用户选用共享包时的审计、接入、回读和回退分支。确认只读请求不执行配置，未采用包仍可走现有流程，不生成整仓迁移器。
- [ ] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/references/post-commit-repair.md` - 3.2 对照原验证器补充共享导出的识别及保护条件。用仅行尾、含未暂存、危险恢复和人格同步四例核对分流。
- [ ] [修改] `ai-plugins/common-tools/skills/init-prettier-git-hooks/evals/evals.json` - 3.3 加入初次接入、同版重复、回退、只读审计和保留定制题，逐题检查期望出口与禁止动作。
- [ ] [修改] `tests/init-prettier-git-hooks/skill-behavior.test.ts` - 3.4 同时验证原模板和新预设，覆盖无 CLI、其他管理器与受保护命令，保证旧触发和禁止项仍受测。
- [ ] [修改] `tests/init-prettier-git-hooks/root-config.test.ts` - 3.5 复用临时仓验证 common 门禁失败即停及人格同步、Nitro 顺序、Vite+、11comm 分流、示例目录和锁文件反例，核对实际执行次数与暂存 blob。
- [ ] [修改] `docs/agent-maintenance.md` - 3.6 标明本仓实际安装入口与消费方可选路线，验证示例和相对链接，避免把试点写成已部署。

## 4. 集成验收

- [ ] [验证] `configs-package/git-hooks-config/package.json` - 4.1 运行包检查和定向 Vitest，复核打包清单。按设计逐项记录新旧退出码、实际钩子、暂存及未暂存对照，未验证组合不得标为支持。
- [ ] [验证] `ai-plugins/common-tools/skills/init-prettier-git-hooks/SKILL.md` - 4.2 运行 `pnpm exec vitest run tests/init-prettier-git-hooks`、`python -X utf8 -B tests/ruancat-skill-creator/review_changes.py` 和 `python -X utf8 -B -m unittest discover -s tests/ruancat-skill-creator`，检查旧能力和关联入口无回归。
- [ ] [验证] `openspec/changes/26-1217-share-git-hooks-config/tasks.md` - 4.3 逐项核对证据、未测平台和授权范围，运行 `openspec validate 26-1217-share-git-hooks-config --strict`。失败项保持未完成。

包发布、真实消费仓试点和后续扩围按 [迁移顺序](design.md#migration-plan) 分别取得授权。不得因本清单完成而自动执行。
