# 02-26-1225-migrate-tsup-to-tsdown 风险索引

- active｜完整构建与视觉须覆盖同一候选，不沿用旧图。Shell Chromium 目标缺失、官方 CDN403，平台托管浏览器拒 data 且无法访问 Shell 仅回环服务（ERR_CONNECTION_REFUSED、GET0）。不关沙箱、不借用真实生产页替代；阶段视觉门槛保持。
- active｜Taze 1.1 独立对照通过，但旧/新缺模板均 rc0 虚报成功，夹具依据实际文件而判失败。不是迁移新增，不改变公开合同；真正正式 devDependency、脚本、旧配置删除及包消费/Windows 仍待。
- active｜skill-check 1.3 严格自包含拒绝：真实旧/常规新 CLI 暴露 fdir 内部可选 require/picomatch，合成哨兵证真实加载。精确同版本 CJS 入口 alias 只解决执行、非 builtin require.resolve 仍可达；实际输出 metadata 未列 alias probe，不得只依赖 import 列。旧严格 DTS TS1046/1039 既有。真实模块图/许可门禁须保留，缺许可、额外 external、未知路径均拒；禁止伪造数据或改生成物掩盖失败。
- active｜正式 tsdown 0.23.12 已独立官方安装验版本、完整性，当前未接 12 包开发依赖到工作区锁，不能以 Vite+ 内置 0.23.11 替代。工作盘接近守卫；先旧/新单包真实 pack 对照，重构建串行，保持新/旧运行合同及完整回退证据。

- active｜REAL14 正常新增 Taze 独立 tsdown 的锁在私有 Docus 与公开 VitePress preset 有效 peer 图产生非局部漂移，独立结构对照确认。拒绝无关升级候选、不合入/冻结、不手改锁；可能的私有原 provider pin 必须一次独立验证且完整闭包恢复，仍未证。正式 2.1/2.2 未勾。
- active｜官方 Headless 145.0.7632.6 CDN 一次标准 GET curl28 无字节，之前 HEAD403 及托管 loopback GET0 均留证，不能冒充视觉通过。用户要求优先解决真实浏览器与 Creator 自包含，正常可信渠道和启用沙箱仍为门禁。
