# pnpm 12.31.0 共享 peer 锁对照

用户于 2026-12-26 13:37（UTC+8）授权稳定 12.x 升级，不跨 13；不启用新的 CI 或改真实视觉门禁。原生 Dot Astra 6.2 X High 执行及独立审核。基线 `2cc4634a`，正式工具升级 `c41506f2`。

各组皆从实际前序锁生成，不手填锁，不关闭供应链。Node 24.24.0，真实 pnpm 12.31.0，28 个 workspace importer。A 为原 12.4.1；B 仅升级 pnpm；C 为 B 加 Taze 构建器；D 为 B 仅增加官方 `projectScopedOptionalPeers: true`；E 为 D 加同一 Taze 改动。每组正常 `install --lockfile-only --ignore-scripts --no-frozen-lockfile`。B 另运行全 28 项 `install --frozen-lockfile --ignore-scripts`，退出 0、42.197s、2554 平台适用包，锁前后不变。

| 对照 | importer 直接变化 | 外部闭包变化 | snapshot 新增 / 删除 / 同键改变 | 结论 |
| ---- | ----------------: | -----------: | ------------------------------- | ---- |
| A→B  |                 0 |            0 | 0 / 0 / 0                       | 通过 |
| B→C  |                23 |           24 | +233 / -240 / 256               | 拒绝 |
| B→D  |                24 |           24 | +389 / -303 / 238               | 拒绝 |
| D→E  |                 2 |            2 | +91 / -67 / 1                   | 拒绝 |
| B→E  |            未单列 |           24 | +419 / -309 / 238               | 拒绝 |

B/D/E 的工具闭包相同；A/B 工作区主锁 YAML 1,382,554B 字节完全相同。C/D/E 正常 lock-only 分别退出 0，20.722/4.210/5.616s；生成成功不等于兼容。

D/E 收窄局部变化，但 D 本身改了 24 个外部闭包。D→E Docus 有效闭包 1396→1414（+85/-67、1 同键变化），Nuxt4.7.1 强制 Rolldown 1.4→1.6、沿实际边 Oxc types 0.161→0.164；VitePress 901→901、components 324→324 仅相对于 D 稳定。官方 [pnpm 12.19 说明](https://pnpm.io/blog/releases/12.19.0) 的项目可选 peer 规则解释了 D 去掉 floating-vue 与 unplugin-vue-components 相关 Nuxt kit、Vite 相关 tsx 的实际边，不能证明公开宿主兼容。E 新增 67 个 snapshot 不在新 Taze 工具闭包中。未冻结 C/D/E、未集成全局设置或改 Docus 依赖；未发现满足原共享锁不漂移约束的已证正规路径。不重复无效锁生成。

实际锁 SHA-256：

- A: `233ec09f3ad9c9e01a718accb7f39536414b1352c960aaa650761a69026dd2d4`。
- B: `a6c9119caea0054835a5248b78333b68daa5bc9d862dbd97aece8d67f8ddd21d`。
- C: `4439416eade237d3be96d880664c83ae9e8ea4034b846480d977be295473ea86`。
- D: `9ad91ce2fb0e6f13e5832aea396da932f7c67b7416c81f95a2a2a1f92f56df27`。
- E: `a7f66608ec259974ee52cbfb09366c0c33418ae3e0d7b378ba62ad05e9c12f18`。

独立四锁全图审核摘要 SHA `5ea1ac1fe402adf3bd9a11374d6af0f3238ea0bb23f46511fe8ba2fd21cfb3ca`；官方规则与三实际边 SHA `4db6fde57f22ef36f5cef57ef8179ac892f35676518b02824c6135f33c5a4517`；执行摘要 SHA `7be5dd4f44f19340dae47582144ec0d4158052ba6edd8f95aaf54834c4727dc2`。仅记录文本摘要，不提交试验锁、二进制或压缩证据。云机重启可能回收原始临时记录。

真实 Dot 视觉仍未测：本机 Chromium wrapper 对实际 ELF 报不存在；官方 Playwright 1.62.0 Chromium151 下载 rc28、8s/0B；托管浏览器访问真实 Shell 回环标记页 ERR_CONNECTION_REFUSED，服务 GET 0。独立审核未找到支持的私有预览桥。无新 CI、外部暴露或禁用沙箱。

结论：保留 B 正式工具升级，46/142（38/42、8/48、0/52），正式构建迁移 0/12；未通过的公开兼容与视觉任务不勾选。
