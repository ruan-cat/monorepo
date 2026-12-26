# #179 首轮验收总表（edf46a79）

[草稿PR](https://github.com/ruan-cat/monorepo/pull/179)：open、54 commits、dev←upgrade/ts71-tsdown-vpx。实际任务 46/142（38/42、8/48、0/52）。12 包均已独立旧新真实 build/pack；8 项仅配置试点勾选，**正式迁移 0/12**。12 个 manifest 均保留 tsup ^8.5.1 及原 build、原配置，未加 tsdown 依赖。

| 包/任务               | 首轮    | 实际范围/未放行原因                                                      |
| --------------------- | ------- | ------------------------------------------------------------------------ |
| Taze 1.1              | ✓       | CLI/DTS/bin；独审 24/24，缺模板既有误报                                  |
| Domains 1.2           | 红/未测 | ESM/CJS 独审 15 进程；IIFE 新 5 未绑定 global、许可缺、真实浏览器未测    |
| skill-check 1.3       | ✓       | 自包含外探针 0、严格声明、许可；独审 24/24                               |
| Commitlint 2.5        | 红      | 运行 32/32；严格正 0/4，pkg-types TS2307、inquirer TS7016                |
| Vite ts-alias 2.8     | ✓       | Vite6/8 运行；TS4.9+Vite8 宿主同 6 错，非全 strict                       |
| Release Toolkit 2.11  | 红      | 安全一次性 24/24；strict 旧 18 新 19，新 watch 23/24 缺 run-tests.d.cts  |
| Notifier 3.1          | ✓       | CJS、外置、素材、候选 watch5/5；旧观测/删除边界保留                      |
| Vercel Tool 3.4       | ✓       | 无可选 vercel 真实导入、严格正负；旧缺模板，未部署                       |
| docs-enhance 3.7      | ✓       | 真实补丁 DiagView、多入口/DTS、许可；视觉未测                            |
| VitePress preset 3.10 | ✓       | 实包配置/源码主题、SSR 旧 63.551s 新 54.943s；宿主 strict 仍红，未验视觉 |
| VuePress preset 3.13  | 红      | 旧新实际宿主缺 getRootLang；22 strict 错，显式 Lodash 后仍 21            |
| utils 3.16            | ✓       | 四目录、yaml 外置、闭包/许可/strict；既有 dereference 未通过             |

## 阻塞及顺序

- Creator 4.1/4.2 隔离 API9/9、状态 9/9、来源 4/4，distribution 7 过 1 跳；两次 579601B 同 SHA。正式脚本、生成/依赖未接线，4.1–4.5 不勾。
- pnpm12.4.1 两次正式候选 lock-only 均 rc0、**闭包审计拒绝**：先 Docus provider 漂移并影响 VitePress；再显式旧 provider 恢复 Docus1592 节点，仍有 VitePress+5/-5 及 components+2/-2(1 同键修改)。原锁 233ec09f 不变；须恢复全部 28 importer 非目标有效图才冻装，勿手拼/全局覆盖。
- Dot 官方浏览器下载 403/连接超时，托管端访问本机拒绝；不得关闭 sandbox。[GitHub 既有tsup基线视觉17/17、单元14/14](https://github.com/ruan-cat/monorepo/actions/runs/51901636646/job/160466231312) 非 Dot tsdown 前后对照，不勾 6.1–6.4。
- 先协调锁/正式运行依赖和 4 包红项，再 12 包完整生命周期/冻结/公开消费、保留旧配置至通过；Creator 正式生成复核、三站 Dot 视觉。阶段 01 尚缺 2.7/2.8 公开入口兼容、4.6/5.2 完整验收；阶段 03 未启动。

依据：[真实任务/检查点与轻量证据](https://github.com/ruan-cat/monorepo/tree/edf46a79982bc6c979069f51a0d56088ca9b1546/openspec/changes/02-26-1225-migrate-tsup-to-tsdown)。

阶段 01 补测：真实冻结 Vitest 三组 15 文件 162 通过、1 强制 skip，独审抽验 28 通过；原 pnpm 隔离布局预检未通过，selector 本地 0/6、cleanup0/11。GitHub 原 PR targeted CI 成功、full tester skipped。最新 54 单亲提交/64 改动文件、可达新增二进制 0、原锁与清单不变。只记录已实测；正式依赖/公开兼容/真实视觉门禁不放宽。
