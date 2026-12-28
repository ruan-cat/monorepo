# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 阶段 01 收口 42/42。实际回退点 2f763234，源脚本提交 2bf62550。Commitlint 严格预检及实际消息回验通过。GitHub PR 与 refs/heads/upgrade/ts71-tsdown-vpx 已核对一致，四个文件与独立审核副本逐项相同。历史脚本组 31 条消息回验通过，另用 Git Bash 对两个新 shebang 直接启动 2/2。两个文件以 0644 分发，外部用户若自行加执行权限，需提供 vpx，显式 tsx 调用仍可用。

## 集成候选的脚本复验

`86d23fb2` 在隔离目录通过四组测试。两个公开脚本及包装入口 64/64，七个独立技能入口 42/42，工作区 22/22，可选 peer 11/11。本轮旧脚本对照用 2f763234 的源码和 tsx 4.21.0。同步、通知和清理场景使用临时数据与模拟外部接口。

首次 peer 夹具只复制 utils 的 CJS 产物和清单，遗漏 ESM 导入需要的源码，5/11 通过。改为按本批完整 tar 解包，核实 74 个成员与实际解析路径后 11/11 通过。保留可选 peer 4.19.3。活跃自有入口没有直接 tsx 命令。

## 本地复验

- 2026-12-26，代码基准及回退点为 [2f763234](https://github.com/ruan-cat/monorepo/commit/2f76323425098d507e5a7c0d45b6db4d5b22755f)。Windows Node 24.24.0、pnpm 12.31.0。新旧 `pnpm pack` 的两份入口均为 0644、非 bin，包的 `./src/*` 和 Node 范围未变。按 [Vite+ 解释器说明](https://viteplus.dev/guide/vpx#shebang-scripts) 切换首行，包外继续支持显式 tsx。
- 2.7、2.8 共 56/56。中文及空格路径下，旧包 tsx 4.23.15、新包显式 tsx、新包 vpx 1.12.0、仓内目录布局 vpx 各 14 项。删除入口使用真实计时器和合成状态，验证默认目录、选择性删除、旧格式及坏 JSON、坏结构、模拟 EACCES，后三项退出 1。通知器与 Octokit 使用离线替身。同步入口覆盖无令牌、空输入、坏 JSON、仓库名错误、空列表、模拟新建和更新及单项 403。未操作真实任务、发送通知或发布。
- 4.6 的 [Ubuntu PR 脚本任务](https://github.com/ruan-cat/monorepo/actions/runs/51957941474/job/160644526596) 以 `2f763234` 的测试合并 `036bd7a5` 为输入。提交校验 112 通过，钩子与委托 51 通过、1 跳过，Git 检查 9、临时资源 11、日志解析 20、vpx 样本 16 均通过。本地 Git Bash 按原工作流运行路径选择器，6 组合成 NUL 路径和真实 `85e824b5...2f763234` 差异均符合预期。仅 push dev 触发的 `tester` 未运行。上面两条新首行用本地隔离样本验证。
- 活跃工作区命令和自动化配置已无 tsx 运行调用。保留 `generate-code-workspace` 的可选 peer 4.19.3 及传递锁、7 个独立脚本和示例的外部调用、VS Code 技能模板、两份公开源码的包外用法。旧变更日志和历史证据保留原命令。
- [历史跨平台检查](https://github.com/ruan-cat/monorepo/actions/runs/51957136087) 在 `876ceec2` 的 Linux、Windows、PowerShell 5.1/7 均通过。[2f763234 的独立登记检查](https://github.com/ruan-cat/monorepo/actions/runs/51957941517) 因 use-memorix 版本及描述不一致失败。该工作流不验证上述两个脚本。

## 历史记录

- `TC71-179-REAL-30/31`（用户已授权证据历史改写，当前任务实际源仍同前）：4.6 有限安全 Linux 补测真实通过。隔离全旧产物 utils35/commitlint4/release24 逐 SHA 原样复制到独占工作区（不构建、不修改共享/锁），私有 HOME/XDG/CODEX_HOME、正常非特权无路由；实际原 pnpm 包装预检试图执行全 28 安装，安全守卫主动终止 -15，无安装/外网请求，保留失败。随后直接真实冻结 Vitest4.1.12 执行原参数/用例：PR 钩子及委托封包 8 文件 51 通过/1 真实安装 LIVE_SMOKE 强制跳过 rc0/27.055 秒；原 changelog-parsing 20/20 rc0/2.626 秒；剩余 6 commitlint 文件 91/91 rc0/5.439 秒。合计 15 文件 162 通过/1 跳过/0 失败；不冒称原 pnpm 包装成功或真实 Codex 执行。独立 B 实抽三组 28 通过/0 失败，1 强制 skip、58 未选择；真实本地 bare push、alternate index/worktree、原 changelog 与配置，全部隔离、无真实 GitHub/用户目录。A 原始汇总 SHA `bb6fdd7655bb7e01210caa9dd6ab2b5c24f61a77e7cb64c9bfddf29bec3cd014`，B 独审 `ba8d23d10f4b4ba02bb0738eaf63f304cbac44ccc34bfea32129b825e45be531`。实际 PR selector 前置标准非特权 unshare 已进入 Python，但真实 `socket.if_nameindex` EPERM rc1/0.202 秒，0/6 合成 Git 未启动。按安全约束未启动 cleanup namespace 或测试（0/11 未测、无 rc），不绕过/重试。只读核四源 SHA、自造 fixture 已清、共享不变；摘要 `2fd9a4ca0a996a6e77068995c8a3201de37f3f4ffebc7a31c30b3fa812c8aa1f`。4.6 完整 CI/原生命周期/cleanup 私有 PID+proc/Windows 未证、4.6 与 5.2 不勾，2.7/2.8 公开解释器兼容冲突仍保留。
- 已发生的 GitHub PR CI [51901636617](https://github.com/ruan-cat/monorepo/actions/runs/51901636617) 真实 `pr-paths`、`skill-commit-scopes`、`skill-router-mcp/verify` 均 success，full `tester` skipped。该 run 对测试合并 head 而非 Dot 独立候选，也非要求的本地六组选择器/Windows、普通完整 CI 生命周期，不以远端结果抵消上述未验。

- 批次 `TC71-179-REAL-13`，输入 `2622038fc3a233f404c7d7c442337b9149ec3853`。独立审查真实规范的“保留退出语义”与“脚本抛出已知错误非零”，3.1 已验证的错误是源码主动捕获并公开约定的 stderr+ 空行 0，非向调用方抛出异常；历史 Bash fallback 依赖该语义。依据“解释器或用法”，原生 Astra X High 独审确认仅用法迁移及既有容错一致可签，明确不证明通用错误非零、源码栈、Windows 或完整 CI。REAL08 两岗原位真实 vpx/旧 loader 合成输入对照及文档命令通过，REAL12 新冻结候选抽样再证旧边界，不改任何业务源码、shebang 或公开合同。阶段 01 累计 38/42，剩 2.7/2.8（任务同时要求解释器/用法但公开兼容保留）、4.6、5.2 不勾。
- 按用户单项受阻继续无依赖项的指示，保留上述门禁，开始阶段 02 独立 Taze 试点的实际构建/装包对照，不宣称阶段 01 整体关闭。详情见 [阶段02交接](../26-1228-02-26-1225-migrate-tsup-to-tsdown/agent-progress.md)。

- 批次 `TC71-179-REAL-11/12`，输入 `eaa97ffd5738eaa6ae8e423b0ec1ad3648417604`。2.1、4.2、4.3 限 Linux 清洁 PATH、当前自有活跃入口与实际锁范围通过；阶段 01 累计 37/42，总 37/142。4.6、5.2 与公开错误合同待处理项仍未勾；Windows/实际 VS Code、完整 GHA、普通生命周期另列。四路 GPT-6.2 Astra X High 原生执行与交叉独审，重安装/构建串行。
- 真实官方 npm 正常网络配置取 tsdown0.23.12 元数据与 install --ignore-scripts 均 0；目标 SRI 与 package-lock 匹配，Rolldown 及 Linux binding1.6.0，351 项工具树（33,178,820 字节）SHA `2aa816aa8153adebf4b064a847dce796d8e895b8b1cc256baf928b88ff648a81`，独审重算一致，版本/帮助 0。旧 release-toolkit 与 claude-notifier 真实 tsup8.5.1 build/pack0，35dist、62tar 正则成员独审；四入口格式、旧内部 runner 包权限 0644、7 通知资产同源、真实外置 node-notifier 保留。未跑完整 prebuild 或正式发布，不算 02 阶段通过。
- 真实 pnpm12.4.1 正常 lock-only 41.29 秒/3215 供应链通过；双文档结构独审：28 importer/3215 packages/3296 snapshots 仅根直接 tsx 移除与 4.23.15 实例 optional:true，0 无关版本变化，公开 generator 4.19.3 optional peer 和传递版本保持。旧锁 `fe2c32569d3322e440cee3a03547015053cfa4cb766513f46af887904e5a2b84`；新锁 `233ec09f3ad9c9e01a718accb7f39536414b1352c960aaa650761a69026dd2d4`。清洁全 28 冻结 --ignore-scripts 26.51 秒退出 0，2558 包、锁前后相同，root tsx 链接/bin 实际无、generator4.19.3 链接在。供链正常未关闭；原完整 preinstall corepack 可能修改系统，未运行正常生命周期，不代签。
- 真实清洁 PATH 外部无 tsx，root 本地 vpx1.12、dotenvx1.75、turbo2.11、vitest4.1、tsc5.9 路径和版本均 0。候选无 dist utils 与 commitlint 串行重建均 0；A 根真命令 13/13，独审 6/6，合成清理九项及 7/127/143 退出、生成 JSON 中文路径/设置/缺参数、CodeRunner 按原配置引号/退出码正确；真实 VSCode UI/Windows 及用户文件清理未验。B 28 场 27 过、155/156，旧 dereference 唯一红保留（独审 5/5 观察复现该红）；Vercel8/8，根 sync mock7/7。C 14/14，notifier 6 argv 帮助 +2 严格 CLI、真实 release test16/16、错误断言 15/16、历史 4 例；D 中央 10/10、inspect9/9、7 独立技能抽样 15/15。C/D 交叉复核 58 项散列与 3 项独立子命令 0/0/0；报告包装器末尾缺 import sys 退出 1，原记录保留，不能当作全绿 shell。
- 清洁 PATH 执行覆盖根 2+notifier6+release1+utils1+Vercel2 及根 sync、两预加载、inspect、CodeRunner 共 17 自有直接入口的真实合成/帮助/退出样本，独立公开/peer/模板及传递 tsx 明确留存；对应 9 处 setup 调用/7 workflow 静态扫描不需要全局 tsx，只移除 setup 的该全局包，非真实 GHA 或全 build/docs/browser 验证，4.6 尚未勾。真实外部通知、API、发布、部署、生产与用户数据零访问，普通 lifecycle 未验。
- 官方 Chromium v1208/145.0.7632.6 Playwright1.58.2 真实 dry-run0，HEAD 官方 CDN403，shell Chromium binary 缺失，视觉未验；正常沙箱必须显式 chromiumSandbox:true，未关闭保护。磁盘最小 work435871744B 接近 0.4GiB 守卫，暂只保留必需证据、串行构建。[输入回退](https://github.com/ruan-cat/monorepo/commit/eaa97ffd5738eaa6ae8e423b0ec1ad3648417604)。

- 批次 `TC71-179-REAL-10`，输入 `43536b090cb7628eae346bc706451c2caaede0d1`，阶段 01 仍 34/42（总 34/142）。四路实际原生 GPT-6.2 Astra X High，真实阻塞不跳门禁，继续独立准备。
- 2.1/4.2/4.3/4.6：候选仅删 root dev tsx 与 setup GLOBAL_TOOLS tsx，独占源码；正常 pnpm12.4.1 lock-only 先离线退出 1（3215 条供应链校验失败、缺 @vitest/ui 官方镜像元数据），唯一实际官方线上重试退出 1/70.43 秒（metadata fetch error）。另一次不支持 CLI 旗标的参数预检退出 2、未请求网络。旧锁仍 `fe2c32569d3322e440cee3a03547015053cfa4cb766513f46af887904e5a2b84`，执行与独审逐字核对，两候选未合入。未找到可供 pnpm 原生复用的该官方元数据；不手改/关策略/反复重试，不声称生成锁或全冻结。根 check-pnpm.mjs 三合成 UA 1/1/0，系统 corepack lifecycle 未执行。
- 2.7：窄修公开默认容错不变，新增严格 CLI 路径，解析/状态错误或 EACCES 退出 1，ENOENT/无匹配/legacy sessions 退出 0 无需写。独审初版发现四种结构或 cwd 歧义误删，返工 v2 79/79、独审 66/66 及 430/430，四红均 1 且文件不变；合法精确 cwd、额外字段、有限数字保留其他记录，公共 root API 行为同旧。合成私有 HOME/TMPDIR，通知桩零调用，无真实任务/网络；不保证并发、任意写故障原子性或 fsync。公开 tsx/Windows/正式包未充分验收，2.7 保持未勾。
- 2.8 单包失败继续与非数组旧容错，3.1 坏 JSON/错误 cwd 类型原、候选均 stderr+ 空行并退出 0，与历史消费者 Bash fallback 有公开兼容关系。保留已有合同，不擅自强制改变错误出口；用户未授权兼容性破坏。5.2 截至输入 28/28 远端单父链、所有 51 最终 blob 与本地一致，最新 5 提交 strict/scope 实查 0，早期公开回执不等同原始逐提交钩子证据；待阶段全量最终审核，未勾。
- 阶段 02 独立固定工具探针：官方 tsdown 0.23.12 元数据连接超时 10.002 秒、curl rc28/HTTP000，无响应、未安装，不能以内置 0.23.11 代替目标。Chromium 包装器 --version rc127、目标二进制悬空，两个 Playwright 版本期望路径均无浏览器；未启动真实 Chrome、更未关闭沙箱。优先复用已校验依赖准备旧产物与静态测试，不提前声称阶段 02 候选通过。[唯一PR与输入回退](https://github.com/ruan-cat/monorepo/commit/43536b090cb7628eae346bc706451c2caaede0d1)。

- 更早批次见 [REAL-12 快照](https://github.com/ruan-cat/monorepo/blob/2622038fc3a233f404c7d7c442337b9149ec3853/openspec/changes/01-26-1225-migrate-tsx-to-vpx/agent-progress.md)。
