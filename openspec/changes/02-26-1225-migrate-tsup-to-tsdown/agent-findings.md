# 02-26-1225-migrate-tsup-to-tsdown 风险索引

- 当前｜12 包、浏览器和冻结安装已在本地验证。压缩包类型正例仍有 7 组诊断，详见 [独立装包对照](agent-evidence/26-1226-tar-consumers.md)。VitePress 站内 .html 路径还焦通过；不带后缀的额外深链两版均可复现失焦，另有浏览器自动请求 favicon 的旧 404。以下为历史试点记录。

- 历史｜完整构建与视觉须覆盖同一候选，不沿用旧图。Shell Chromium 目标缺失、官方 CDN403，平台托管浏览器拒 data 且无法访问 Shell 仅回环服务（ERR_CONNECTION_REFUSED、GET0）。不关沙箱、不借用真实生产页替代；阶段视觉门槛保持。
- 历史试点（本地复验见进度快照）｜Taze 1.1 独立对照通过，但旧/新缺模板均 rc0 虚报成功，夹具依据实际文件而判失败。不是迁移新增，不改变公开合同；真正正式 devDependency、脚本、旧配置删除及包消费/Windows 仍待。
- 历史试点（已由本地 4.1–4.6 复验）｜skill-check 1.3 严格自包含拒绝：真实旧/常规新 CLI 暴露 fdir 内部可选 require/picomatch，合成哨兵证真实加载。精确同版本 CJS 入口 alias 只解决执行、非 builtin require.resolve 仍可达；实际输出 metadata 未列 alias probe，不得只依赖 import 列。旧严格 DTS TS1046/1039 既有。真实模块图/许可门禁须保留，缺许可、额外 external、未知路径均拒；禁止伪造数据或改生成物掩盖失败。
- 历史｜正式 tsdown 0.23.12 已独立官方安装验版本、完整性，当前未接 12 包开发依赖到工作区锁，不能以 Vite+ 内置 0.23.11 替代。工作盘接近守卫；先旧/新单包真实 pack 对照，重构建串行，保持新/旧运行合同及完整回退证据。

- 历史｜REAL14 正常新增 Taze 独立 tsdown 的锁在私有 Docus 与公开 VitePress preset 有效 peer 图产生非局部漂移，独立结构对照确认。拒绝无关升级候选、不合入/冻结、不手改锁；可能的私有原 provider pin 必须一次独立验证且完整闭包恢复，仍未证。正式 2.1/2.2 未勾。
- 历史｜官方 Headless 145.0.7632.6 CDN 一次标准 GET curl28 无字节，之前 HEAD403 及托管 loopback GET0 均留证，不能冒充视觉通过。用户要求优先解决真实浏览器与 Creator 自包含，正常可信渠道和启用沙箱仍为门禁。

- 历史试点（已由本地 4.1–4.6 复验）｜REAL15 1.3 独立试点修复实际 picomatch 探针：精确官方冻结依赖局部静态转换，双入口真实外部哨兵零解析/加载，实际许可与负例门禁有效。原生产构建、锁和 Creator 未切换，4.1–4.5 仍需实际复验，不将试点扩大为整个阶段。依赖升级触发精确版校验失败，必须重新验证。
- 历史｜CfT 官方元数据可读但归档 HEAD 超时、APT 已签名索引缺失，当前正常真实浏览器不可行；仍不替代视觉验收。
- pending｜第三阶段预取识别未列出的 ai-plugins/tsconfig.json（既有 noCheck:true）与 ai-plugins/tsconfig.use-memorix.json（严格），两者需按漏项规则补录；旧 TypeDoc peer 不含 TS7.1，必须实证，尚未执行。

- 历史试点（本地复验见进度快照）｜Commitlint-config 2.5：实际旧新运行对照与 tar/真实 Commitlint 通过，严格声明正例均红（公开签名引用 dev-only pkg-types、cz-git/inquirer TS7016）；初次多 runtime chunk 已隔离修复，但 2.5 仍不能签。不得用显式临时补依赖或 skipLibCheck 假装真实公开消费成立。正式新安装/锁未通过，候选保留供最小兼容修复评估。

- 历史试点（已由本地 4.1–4.6 复验）｜Creator 4.1/4.2 真实隔离生成、许可与前置拒绝副作用、独立哨兵均通过；现有真实 skills CLI 一项跳过，正式锁和生成物仍未切换。补丁仅为任务证据，不改变现有执行路径，4.1–4.5 不勾。
- 历史试点（本地复验见进度快照）｜Taze 私有 Docus 双 pin 恢复旧 1592 节点，但公开 VitePress 与 components 仍出现实际 peer 闭包漂移，拒绝候选 18bd2808，不 freeze、不继续新增 pin 或手拼锁。
- 历史｜Debian 官方签名 InRelease GET 超时，无法取得已验证浏览器包来源。真实浏览器能力仍未验，未关闭安全机制。

- mitigated-pilot｜Docs-enhance 3.7 真实旧新构建/核心/独立严格声明通过；初版真实缺 Rolldown runtime 许可，精确来源/实际贡献生成额外许可及双 SHA guard 通过，终版完整 tar 完全一致。仅试点，不替代正式锁与三站真实视觉。
- 历史｜固定 Playwright1.58.2 默认可加 --no-sandbox，真实验收需显式 chromiumSandbox:true、核实际启动参数/本地 marker GET；目前二进制/可达性均阻塞。

- mitigated-pilot｜Vercel Deploy Tool 3.4 真实独立旧新 ESM/CLI、缺可选 vercel 安全导入及 strict 声明通过，新继承声明 map 实物不等已窄修。旧/新 init 均缺根 templates、真实 rc1 零写，保留既有缺陷。正式锁/prebuild/部署/Windows 未验。

- mitigated-pilot｜Notifier 3.1 真实初版 watch 误删空 CLI 声明；精确官方 watch-only hook 保留首次 clean，真实正向双入口、既有及新增合成资源和恢复、声明稳定、退出均过，实际许可双入口补齐。旧 watch 无响应、删除 watch 副本残留、新增独立触发与新目录仍未证，普通 clean 通过。仅签试点范围，正式锁/默认/Windows 不勾。

- mitigated-pilot｜Vite alias 2.8 实际独立构建、双宿主真实配置运行、旧 TS4.9+Vite6 严格通过；Vite8+4.9 宿主本身真红，与含插件同六条 TS2691，无新增错误，保留完整 strict 组合红。原 Vite8 宿主自动 fallback 非插件能力。正式 2.9/2.10/全阶段未勾。

- mitigated-pilot｜Utils 3.16 初版源码 map 含临时路径/缺第三方许可，两轮虚拟声明来源红均留；精确实际来源和 map 原件、官方路径转换、四独立许可、实际 hook 负控通过，终版真实两地/三包完全同、严格声明/公开入口通过。旧 dereference 及 TS 源码入口、fdir 动态 probe 保留明确边界；只签 3.16 独立配置，不签正式 3.17/3.18。

- mitigated-pilot｜VitePress preset 3.10 真实旧新独立多入口、样式及实际 VitePress 宿主 SSR 通过；真实宿主 strict 旧新同 32/24 诊断，host-only 独立等同，3 字体缺失旧红。Person Twoslash 轻量 renderer 权限阻塞未验；浏览器、正式锁、3.11/3.12 未签。

- 复验｜VuePress preset 已通过正式锁上的裸导入、SSR 与独立宿主。strict 仍存在旧可选插件与 MathJax 诊断，不能把运行成功当作全量类型检查通过。

- 历史试点（本地复验见进度快照）｜Release Toolkit 2.11 初版真实 CJS 直执行 guard 扩张到实际 runSync，禁止执行；唯一 root CJS 局部官方 define 隔离真实静态恢复旧 guard。旧 18、新 19 严格诊断（@changesets/types 暴露 +2/-1）与真实新 watch 丢 tests/run-tests.d.cts 均阻塞，独立纯插件/runner 正负仅部分通过；不集成、不勾 2.11–2.13，阻塞候选仅任务证据。

- resolved｜Domains 1.2 已在本地 Chrome 验证浏览器目标，消除 5 个未绑定全局并随包保留内联许可。2.3 和 2.4 仍待正式切换。
