# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-179-REAL-07`，输入 `25b7fa7bb30bc4bc1ee851fd930804045d790cda`。2.6、2.12、2.14、2.15、2.18、4.4、4.5 范围内通过独审，阶段 01 累计 19/42，总 19/142。2.7、2.8 公开分发脚本保留 tsx，不代签。四路原生 GPT-6.2 Astra X High：A `tc71_real01_exec`、B `tc71_real01_review`、C `tc71_real05_rework`、D `tc71_real07_docs_d`，独立输出补丁，对应 A/C、B/D、C/B、D/A 交叉复核，B/C 返工后复验。单写入者、重任务串行。
- A 根仓内同步脚本真实 vpx 在独立本地纯 mock Octokit 下执行 14/14 观察一致，独审另造夹具 16/16；5 查询/1 更新/3 创建、缺令牌/坏 JSON/坏仓库退出 1、空列表 0，旧 403 局部失败继续及非数组静默退出 0、--help 不是参数入口，保持既有语义。2.8 旧脚本直接入口路径编码导致空格/中文静默退出 0，单独 [守卫修复](https://github.com/ruan-cat/monorepo/commit/11e7b323904955ae1df53e504e448fe8b13cedec) 使用 pathToFileURL 后候选离线正负通过且根 import 只执行一次；保留公开 tsx shebang、exports、依赖，2.8 未勾，不宣称真实 GitHub 发布。
- B notifier 文档区分仓内 vpx 与消费者 tsx，明确真实现行 Stop-only hook 的单命令和超时，历史重复通知/删除示例保留且标识不可照搬。冻结安装 8/28、3215 供应链通过、45 秒退出 0，独审独占合成 TMPDIR/HOME 实际 8/8 观察、40/40 断言（绝对中文空格、相对、默认路径正确，仅删合成目标；无匹配/缺状态无副作用，帮助 0）。坏 JSON 与 EACCES 仍错误退出 0，2.7 不勾；未触真实任务或通知，保留公开解释器，仅说明仓内用法。
- C release-toolkit 文档保留公开 tsx 历史，仓内 vpx 实际命令、Git 深度与退出码、构建前置修正。实现岗 6/6；独审初版 9/9 观察发现清洁安装缺 commitlint-config dist，即使历史足仍失败，返工后从无 dist 串行实际 `pnpm --dir packages/utils exec tsup`、`pnpm --dir configs-package/commitlint-config exec tsup` 均退出 0，独立再测 9/9：Emoji 两入口各 16/16，simple 3/4 条历史 rc1/0（0/3 链接），multi 10/11 条 rc1/0（8/18 链接），无构建产物仍明确失败。未验完整 build/watch/prebuild/test:build/Vitest、真实发布。
- D Vercel 文档与两 CI 示例对齐实际包 Node>=24.24.0、三 bin、仓内 vpx/发布包 dist；用户项目 pin pnpm 和本地依赖、先 setup 后冻结安装、无全局 tsx、保留真实部署命令作为示例。执行静态 18/18、真实合成 help/异常 3/3；独审静态 31/31、真实 README 帮助退出 0。4.4/4.5 仅静态 YAML、Bash 和顺序范围，不运行 Actions、登录、真实部署。所有分片 Windows/公开 tar 最终完整矩阵仍未测。
- 已预取后两阶段任务清单 48+52，并核第二阶段 12 包依赖边界，不提前迁移。下一步按未完成独立项推进，公开兼容受阻留证。[输入回退](https://github.com/ruan-cat/monorepo/commit/25b7fa7bb30bc4bc1ee851fd930804045d790cda)。

- 批次 `TC71-179-REAL-06`，输入 `c4e7049da03f0bd71f6994df198855f8a51c7192`。2.5 已证安装兼容契约；2.13 更新真实前置条件与新增 README 运行方式通过独审。阶段 01 累计 12/42，后两阶段 0/48、0/52。
- 原生执行 `tc71_real01_exec`、独审 `tc71_real01_review`，GPT-6.2 Astra X High。Node 24.24.0/pnpm 12.4.1 真实冻结过滤 3/28、3215 条供应链检查通过，44.8 秒、退出 0。首轮 pack 缺 workspace 解析，真实冻结后生成器 0.8.4 与实际已构建 utils4.26.0 分别 pack 退出 0。tgz SHA-256 为 `59976c3f5a811636da8fc38e55d10d77b96cdd55ad5a5aed05cb5dd19ad29926`、`c8bd41070fa340a810d7718964d3a4fe5a67dcb727e4b3bf3531f87eaf9ae92d`；workspace: ^ 正常转为对应版本范围，不用链接工作区或假依赖。
- 两岗各用同一对真实 tar，分离装可选 peer tsx 4.19.3 与不装的消费者，安装均退出 0，实际路径在各自 node_modules，依赖/源字节一致。无 tsx 的原生 Node 两调用均拒绝 node_modules 类型剥离并无产物；独审核两条 --import tsx 也均找不到模块、退出 1。有 tsx 的两种 README 新命令实际运行退出 0，合成中文/空格路径、命名包与设置 JSON 逐字段相等；独审额外缺设置文件场景退出 0。独审运行 7/7、21/21，安装 2/2、peer 探针 2/2；初次纯离线因 agent-base 元数据缺失退出 1，在线复检通过且下载 0、锁不漂移。
- 原 README 两条 tsx CLI 在执行岗实际触发 IPC listen EPERM、退出 1，源未运行；不再重复、保留旧示例，不把加载器等同于旧 CLI 全绿。仅新增已验 Node --import tsx、精确 peer 与工作区前置条件，不更改 exports、peer、engine、源、锁，正式新 README 包未重打、Windows/其他 Node 版本未测。[回退输入](https://github.com/ruan-cat/monorepo/commit/c4e7049da03f0bd71f6994df198855f8a51c7192)。

- 批次 `TC71-179-REAL-05`，输入 `9c101b73b75154d9c357736f8ddafa2a31fa85ff`。2.10、2.11 内部测试入口失败语义修复并通过独审。阶段 01 累计 10/42，后两阶段 0/48、0/52。
- 新原生返工 `tc71_real05_rework` 与独立审核 `tc71_real01_review`，GPT-6.2 Astra X High，复用实际冻结 Node 24.24.0/pnpm 12.4.1 环境。包 files 排除这两测试源码，tsup entry 不包含；两岗 npm pack dry-run 当前未构建载荷 7 文件均无两份源码，清单、公开插件、exports、peer 不变。仅两个内部入口 5 插入/1 删除：simple 捕获失败后设 exitCode=1，multi 保留三段诊断但任一结果缺失即错误退出、不宣称全成功。不改变插件合法空范围返回空串。
- 返工红 13 场 7/13，6 真红；绿 23/23；独审候选 24/24，基线反例 7/7 重现。0/1/3/4/5/6/10/11/12 条独立合成 Git 提交，simple 4 条起 3/3 真实短 SHA、之前均退出 1；multi 11/12 条 18/18 有序短 SHA 退出 0，4/5 条保留 3 链接，6/10 条保留 8 链接、均退出 1。缺导入退出 1，中文空格合成 shebang、原 2.9 runner16/16、合法 HEAD..HEAD 插件空结果退出 0 均通过。真实 Windows、全量构建发布物、真实发布未测。
- 两候选源码 SHA-256：`7e8152abe041211f005144a7ed8fabc7579f066828302aefca99f96235ce358e`、`96ff0e87cf337b742c922c169c4f9bd5aefbc2b88cde4d814b6e6151598aaef5`。锁未改变，未对真实仓库发消息或发布。[回退输入](https://github.com/ruan-cat/monorepo/commit/9c101b73b75154d9c357736f8ddafa2a31fa85ff)。

- 批次 `TC71-179-REAL-04`，输入 `e6da9fbb72151c103170fd65a5ab526077aad09e`。2.9 独审通过，2.10、2.11 失败退出语义保持未勾；阶段 01 累计 8/42，后两阶段 0/48、0/52。复验已有迁移，不改变业务或源码。
- 原生执行 `tc71_real01_exec` 与独立复核 `tc71_real01_review` 均 GPT-6.2 Astra X High。Node 24.24.0/pnpm 12.4.1 冻结安装 4/28、3215 条供应链检查通过，42.4 秒、退出 0、锁 SHA-256 不变。两人分别以独立 12 条合成 Git 提交验证三入口。执行实际 14 场，9 场满足合同（含文档命令）；独审 13/13 观察一致、合同 8/13。
- 2.9：真实 vpx 与仅 chmod 合成副本的 shebang 各 16/16、退出 0，故意改变一项 scope 15/16、退出 1，文档 `pnpm exec vpx ./src/tests/run-tests.ts` 16/16、退出 0。三源码原 Git mode 100644，不声称原文件可直接执行。
- 2.10：原源码及中文空格副本各 3/3 Git 短 SHA 链接、退出 0，但空/仅一提交时 fatal bad revision、缺动态 import 均错误退出 0。2.11：两个入口各 18/18（10+5+3）有序真实 SHA 链接、退出 0，但空/仅一提交时三范围失败 0 链接仍显示测试完成、退出 0；缺静态 import 正确退出 1。与 49f0422 基线相比分别仅 shebang、使用说明及 pathToFileURL guard 改动，插件 blob 一致，缺陷来自既有错误处理。禁止把 13/13 观察当作 13 项验收通过。
- 旧实际 tsx CLI 与 Windows 未测，无远端、无真实发布。可单独研究内部测试失败信号修复及独立复验；其余无依赖项继续。[回退输入](https://github.com/ruan-cat/monorepo/commit/e6da9fbb72151c103170fd65a5ab526077aad09e)。

- 批次 `TC71-179-RESUME-B03`，输入 `40217e1bf30d524b8c14a20411ade2693fb9b8ab`。2.4 独立验收通过，阶段 01 累计 7/42，后两阶段 0/48、0/52。仅包清单两条命令与本地 vite-plus 1.12.0 开发依赖，以及锁中对应既有快照的 3 行指针；公开 bin、exports、Node 下限、运行依赖不变。
- 原生执行 `tc71_real01_exec`、独审 `tc71_real01_review`（GPT-6.2 Astra X High）先后在重建的 Dot Linux 检出中采用 Node 24.24.0/pnpm 12.4.1。两次在线过滤冻结安装均退出 0、4/28 项目，3215 条供应链检查通过；44.9 秒与 61.6 秒，各自 utils tsup 退出 0。锁 SHA-256 `fe2c32569d3322e440cee3a03547015053cfa4cb766513f46af887904e5a2b84`；包清单 SHA-256 `435476489a02a0dfe69702e12a872eeb0418b9df428e17c36584b8528f40d1cf`。锁是最小复用指针且冻结后字节未变，普通离线 lock-only 未成功，不冒称生成。
- 执行 8/8；独审纠正独立夹具脱离 workspace 导致 pnpm 预检未进入产品的首轮 1/8（38/57），保留原记录，再仅在夹具跳过重复依赖确认，使用真实包清单脚本复验 8/8、57/57。合成先后文件优先级、后者补值、进程变量覆盖、反序、第一份文件缺失时默认补值均退出 0；帮助退出 0，非法选项及缺参数退出 1。清洁隔离 HOME、中文空格路径、真实源码、无真实 .env 读取、无部署/发包。真实旧 tsx CLI、Windows、消费者装包未测。
- 两次云机回收（含工作盘）后按远端恢复并重建证据；不把丢失的旧文件视为幸存。下一项按独立依赖选择，2.18/4.4/4.5 不代签。[回退输入](https://github.com/ruan-cat/monorepo/commit/40217e1bf30d524b8c14a20411ade2693fb9b8ab)。

- 批次 `TC71-179-REAL-02`，输入 `df52d83e13c849693d50785ebf63fd749a01e5b2`，2.3、2.17 运行器和新增文档的范围内独审通过；阶段 01 累计 6/42，后两阶段 0/48、0/52。B04 已实现，产品源码不重写。
- 两次原生分工（执行 `tc71_real01_exec`、独审 `tc71_real01_review`，GPT-6.2 Astra X High）串行在相同 Node 24.24.0/pnpm 12.4.1 冻结候选。执行 CLI 14/15，70/71 断言；独审 11/11 迁移判据，另工具 2/2。仓内 pnpm --dir 帮助、中文空格路径、相对 source/target、根目标解析、dry-run 双树不变、正常复制、缺源 dry-run 退出 1 且无变动；两种独立已构建旧 bin 的 dry-run、复制、skip-clean 及参数错误均复验。未发包，Windows 未测。
- 原有解引用承诺并非全绿：源码 vpx、不变 dist bin 及旧版 tsx loader 对含链接目录的复制均退出 0 但目标仍为链接；独立 Node fs.cpSync({ recursive: true, dereference: true }) 对同形父目录也复现。原测试 `index.test.ts:193` 8/9、退出 1；旧 tsx CLI Unix socket EPERM。B04 前后核心实现和 bin 源字节相同，不将原缺陷归因于运行器迁移，也不关闭负控。完整 CLI/跨平台/原旧 CLI 等价性仍有缺口，后续汇总不得抹掉。
- 回退：[输入提交](https://github.com/ruan-cat/monorepo/commit/df52d83e13c849693d50785ebf63fd749a01e5b2)、[B04 原实现](https://github.com/ruan-cat/monorepo/commit/5bd3ba24b09d8dff78e2c12bade983ec6e9227aa)。下一批 2.4 Vercel 包配置，仅模拟环境。

- 批次 `TC71-179-REAL-01`，输入 `4bf2b36a50015dda13fa736cd3cdac1625baab8d`，仅验收 2.2；阶段 01 累计 4/42，后两阶段 0/48、0/52。B03 已迁移，不重写产品代码。
- 当前 Dot 主对话原生分片 `tc71_real01_exec` 与独立复核 `tc71_real01_review` 均实际执行 GPT-6.2 Astra X High；不恢复此前单独云端任务或自动接力。独立复核前使用同一冻结候选，重任务串行。
- Linux Node 24.24.0、pnpm 12.4.1；`pnpm --filter @ruan-cat/release-toolkit... install --frozen-lockfile` 4/28 项目通过，候选锁 SHA-256 `be01e924fa423f325cca97bd47d3962b78c154bea5f2f7d2bcea09c2bf76d4c2`。实际 `pnpm --filter @ruan-cat/release-toolkit run test` 两人各 16/16、退出 0；隔离副本只改预期 scope，各 15/16、退出 1。
- 合成 Git 仓 12 个提交，实际 changelog 插件输出 10+5+3 行，18/18 次序及短 SHA 与 Git 匹配，两人各退出 0。原版本、exports、runtime dependencies、peer、engines 不变；Windows、真实发布和旧 tsx CLI 未测。2.9–2.11 不代签。回退及证据：[输入提交](https://github.com/ruan-cat/monorepo/commit/4bf2b36a50015dda13fa736cd3cdac1625baab8d)、[B03 原实现](https://github.com/ruan-cat/monorepo/commit/f9b3a8db72707ba5562db7aa02b520609055cb34)。

- 批次 `TC71-P1-B05-5bd3ba24-r1`，输入 `5bd3ba24b09d8dff78e2c12bade983ec6e9227aa`。当时阶段 01 已独审通过 3/42。
- 2.1 的 clear、create-code-workspace、原清单漏列的 VS Code Code Runner，以及 2.6 的仓内私有同步入口改用 vpx。保留根 tsx，待范围内依赖迁移收口。Code Runner 上游会为完整文件名添加双引号，中文空格文件已在命令级验证。
- 真实包命令在临时树中清理九类目标并保留哨兵，两个生成器的输出相同；损坏 package.json 均退出 1。故意令 rimraf 返回 7 时，旧新 clear 都将失败吞为 0。私有同步脚本用模拟 GitHub 响应验证查找、新建、更新及异常行为。没有调用真实发布或清理用户文件。
- 已将 Code Runner 纳入既有 2.1 并重新严格验证。项目工具链使用 Node 24.24.0、pnpm 12.4.1。独立分发的公开 Node 22/25 路径保留旧解释器，Windows 未测。
- 后续按未验收项逐批推进。
- 证据：[唯一草稿 PR](https://github.com/ruan-cat/monorepo/pull/179)、[上一批及回退点](https://github.com/ruan-cat/monorepo/commit/5bd3ba24b09d8dff78e2c12bade983ec6e9227aa)。云机附加不跨轮保留，续跑先核对分支 SHA、批次和在途工作。
