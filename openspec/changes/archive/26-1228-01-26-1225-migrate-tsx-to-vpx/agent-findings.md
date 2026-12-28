# 01-26-1225-migrate-tsx-to-vpx 风险索引

- superseded｜最初按语音识别的 Extra 名称寻找独立型号，6.3 Astra 在当前账户启动被拒。用户在 TC71-179-ASTRA-XHIGH 更正为 Astra。A04 已以 gpt-6.2-astra/xhigh 启动，A13 与 A18 待各自阶段启动。审核、返工和独立复验由不同执行者承担。
- active｜云机会话附加需要跨轮重建。已验证短时文件回读，18 小时及回收后的本地持久性未测。以任务分支、PR 正文和批次标记恢复。
- active｜Linux 的 chromium 包装器存在，启动退出 127，目标二进制缺失。真实 Windows 及三站视觉均未测。阶段 02 须使用可运行的真实浏览器和相同候选。
- resolved｜环境自带 pnpm 11.25.0，任务工具目录安装并运行了锁定的 12.4.1。匿名及常规 Shell 推送预检退出 128，分支写入改走授权 GitHub 连接器。

- active｜旧 tsx 在云机使用 Unix socket 时被拒，退出 1；停止同类旧 CLI 尝试。Node 预加载对照可复现业务输出。Windows、真实旧 CLI 的等价性仍有缺口。
- active｜Vite+ 1.12.0 的 Node engines 排除 22.17。阶段 01 的独立技能不应在缺少旧消费者证据时改为只支持 vpx。generate-code-workspace 的可选 tsx@4.19.3 暂保留。
- active｜A04 查到 Vitest 4.1.12 的可选 browser-preview 上下文现解析为 5.1.2。已跑的 CLI 与 Node 测试通过；须用实际仓库 Vitest 回归确认影响。
- active｜根 clear 在旧、新运行器下都会掩盖 rimraf 的非零退出码。该行为属于已有清理函数的契约，本批保留并列入 2.1 未通过项。

- active｜REAL-02 保留既有 `--dereference` 负控：Node 24.24.0 递归复制含链接父目录仍保留链接；旧 tsx loader、候选 vpx、未改 dist 同结果；既有 Vitest 8/9，index.test.ts:193（expected true to be false）。旧 CLI EPERM，Windows 未测。迁移与新增文档范围通过，不代表完整 CLI 通过，不扩大修复或改变公开承诺。

- active｜REAL-03 复验时独占 tmpfs 与工作盘目录均曾被平台回收；不能依赖本机文件跨附加持久。每个已验小批尽快推送，恢复先核 SHA。2.4 两次在线冻结均通过，普通离线 lock-only 缺供应链元数据（@ai-sdk/provider-utils、@algolia/client-abtesting 等）；只声明复用现有锁指针 + 冻结核验，不代签 4.3。独审夹具首轮工作区预检失败，纠正夹具后 8/8，产品命令未改。

- active｜REAL-04：原 release-toolkit 测试辅助入口错误信号缺口。simple-test 动态 import、无足够 Git 历史都输出错误但退出 0；test-changelog-plugin 三段无历史后仍输出完成并退出 0，缺静态 import 退出 1。两独立真实合成回归同结果；现有插件错误捕获返回空数组，基线与候选源码一致。2.10/2.11 不勾选，先独立确定内部测试脚本修复边界，不擅自改变共享插件或公开行为。

- resolved（REAL-05 限内部 smoke 入口）｜上批两个失败信号反例在独立返工后修复：缺历史、部分范围、缺模块均退出 1；保留部分成功诊断，合法共享插件空区间仍空串退出 0。24/24 独审，原反例 7/7 重现。两源码不入当前 pack 干跑载荷、不在 tsup entry；未验正式构建 tarball，也未改变共享插件或公开消费者合同。

- active｜REAL-06 真包消费者确认 generate-code-workspace 可选 tsx@4.19.3 保留：未安装 peer 不妨碍装包，但 Node 原生执行未编译 node_modules TS 失败；安装后显式 --import tsx 两新增文档命令通过，真实旧 tsx CLI 启动 IPC EPERM 未执行业务，Windows 未测。公开用法不统一替换为仓内 dev 运行器。冻结的 tar 来自文档更新前同字节实现；不称最终文档包已发布。

- resolved｜REAL-07 的坏 JSON 和写入失败假成功由 `f4914be2d` 修正，中文及空格路径由 `11e7b3239` 修正。2.7、2.8 的源码仍随包分发。两份脚本均为 0644，未注册为 bin。首行切至 vpx，调用方可继续显式用 tsx，vite-plus 仍为开发依赖。自行赋予执行权限后直接运行需要 PATH 可找到 vpx。模拟 403 仍按原行为记录错误后继续，详见 [本地复验](agent-progress.md#本地复验)。
- resolved（文档范围）｜release-toolkit 真实冒烟在清洁安装缺 dist 时失败；C 补先 utils 后 commitlint-config 本地 tsup 前置，实际无 dist 串行重建与独审正反验证通过。原全面 build/watch/Vitest 与发布未验。Vercel 两个 CI 示例仅静态语法/顺序验收，未执行线上工作流。

- active｜REAL-08 保留公开独立技能 tsx/Node 旧契约（Vite+1.12.0 最低范围排除旧 Node18、22.17、25），仅可用已准备的 vpx 替代，不以已安装技能等于已安装 runner。3.1 坏 JSON 空行退出 0；3.3 历史批 PR 模板 help/缺 workdir 读取与写报告仍 0；3.4 缺参数吞下一 flag；3.6 可能吞 dry-run 保护，双 dry-run 安全负控证实误解析，危险组合未执行；3.7 独立 CJS 顶层 await 及 help 先凭据。未勾这些失败项，真实账号/操作未触。2.1 根私有 clear 退出状态已窄修，root tsx 仍保留。4.1 合成预加载两岗通过；4.2/4.6 仅静态命中分类，不代签清洁 PATH 全矩阵。

- resolved（已证参数/独立用法范围）｜REAL-09 3.3 帮助与参数错误、3.4 审计路径缺值、3.6 安装参数吞 dry-run、3.7 独立 CJS 顶层 await 和 help 先凭据被窄修并真实红绿独审。有效公开参数与旧 tsx/Node 契约不变；真实旧 CLI、Windows、生产写/发布未验，不能宣称全部运行环境通过。3.1 既有坏输入空行 0、2.7/2.8 公开路径契约仍待处理；4.2/4.3/4.6/5.2 不得凭静态扫描/已有部分冻结签收。

- active｜REAL-10 正常 pnpm 12.4.1 lock-only 两次实际失败（离线 @vitest/ui 元数据缺、官方线上 metadata fetch error），锁原字节不变，两处 tsx 移除候选未合入；独审证实未关闭供链策略、未生成冻结锁。相应 2.1/4.2/4.3/4.6 保持未勾，不反复盲重试。独立官方 tsdown 0.23.12 metadata 连接超时 rc28、Chromium 实际二进制缺失 rc127，阶段 02 准确工具/视觉受阻；旧配置准备单列。
- resolved（2.7 限错误信号修复）｜CLI 私有严格读取/记录校验/写入错误报告改进，独审 66/66；原公开 root API 宽容行为不变，额外字段与无操作路径保留。公开 tsx 契约、2.8 局部失败、3.1 空行 0 仍须保持，Windows、真实 CLI 及完整阶段审签未验。

- resolved（依赖与自有入口范围）｜REAL-11/12 通过正常批准网络配置恢复官方 npm 和 pnpm 供链元数据：固定独立 tsdown0.23.12 已可用；根锁正常生成且全 28 冻结无漂移，root direct/global tsx 移除的清洁 PATH17 自有入口样本真实验证通过（旧 dereference 负控保留）。4.6 全 CI、正常 lifecycle/corepack、Windows/旧公开 CLI 未验，不代签。
- active｜Chrome for Testing v1208 官方下载 HEAD403；Playwright 默认会加入 --no-sandbox，真实视觉须取得正常二进制并显式开启沙箱，不以关闭保护或假 DOM 通过。工作盘逼近 0.4GiB，重活前清除仅自己无用副本或使用独占 tmp，不冒进。

- resolved（3.1 限定用法范围）｜按实际 spec 保留退出语义，parse-hook-data 主动处理坏 JSON/错误 cwd 的空行 0 是历史 Bash 消费者约定，不等于未捕获异常应退出 0，既有 vpx/tsx loader 等价已证；不改变公开容错。通用未捕获错误、实际旧 IPC CLI 及 Windows/全 CI 不代签。2.7/2.8 公开解释器与有效合同仍需明确接受范围或另行授权。
