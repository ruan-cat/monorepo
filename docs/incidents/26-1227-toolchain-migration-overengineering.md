---
date: "2026-12-27"
status: resolved
tags: ["人机协作", "OpenSpec", "框架迁移", "过度工程化", "tsdown", "Nitro", "TypeScript"]
related_skills: ["openspec", "use-openspec", "use-other-model"]
---

# 2026-12-27 工具链迁移过度工程化与 Nitro 接口语义退化

## 症状

[PR #179](https://github.com/ruan-cat/monorepo/pull/179) 升级到 TypeScript 7.1.2 和 tsdown 0.23.12，用户要求保留业务行为和代码可读性。代理为消除 TS2883，在 Nitro 路由手写 `EventHandlerWithFetch` 泛型，读者得先理解框架类型才能看懂一次重定向。多个包还重复实现了许可归属扫描、文件复制和 watch 钩子。

## 误导信号与首条可信线索

报错指向处理器，容易让人怀疑回调签名。保留 `packages/cf-build-notifier/server.ts` 原写法，包内检查通过，仅根复合项目生成声明时触发 TS2883。单改 `moduleDetection` 无效。只把 `defineHandler` 的导入来源换成 `nitro/h3`，声明就能引用可命名的类型。这个对照把问题缩小到该入口的声明导出。

## 根因

代理把类型检查通过和防御所有极端情况当成迁移目标，忽略了框架已有的类型推断和构建器已有的复制能力。另一个独立问题出在 utils 的生产编译范围。测试引入 Vitest，再经 optional-types 引入 happy-dom，指定 `types` 仍会沿依赖链加载这些声明。

### 人机协作漏掉了哪一步

规划时讨论过升级范围、Vite+ 接管哪些脚本、版本与标签，也约定公开包出现不兼容时停下来讨论。主代理没有在拆成三份长计划前，拿普通包和独立检查器各走一遍，说明每条验收条件会让维护者多写什么、今后每次升级还要维护什么。用户确认了迁移方向，主代理却把自己的防御性假设也写成硬要求。执行和审核沿用同一套假设，最后只能靠用户逐个文件发现问题。

**责任更正。** 上次复盘汇报凭 `Assisted-by` 把规划归给了 Terra。回查原会话，主线程已写好三阶段工件，首轮只读子代理核对的是标签和 CI。Terra 接手时 21 个文件已经存在，受托校验、提交、推送并创建 [规划 PR #178](https://github.com/ruan-cat/monorepo/pull/178)。原提交 `17d97c27` 与合入点 `a23ff0d4` 的这 21 个文件逐一比对无差异。主代理承担目标取舍、验收尺度和推广决定的责任。提交署名本身无法证明谁起草了条款。

### tsdown 配置为何反复返工

**规划把独立检查器的失败条件写得过宽，执行又把验收手段写进了每次构建。** 以 `packages/claude-notifier/tsdown.config.ts` 为例，沿合入后的 Git 历史可以区分三处决策。

1. **规划。** 初版 [02 设计](https://github.com/ruan-cat/monorepo/blob/a23ff0d442bdd272647049509bc75331b5a9427c/openspec/changes/02-26-1225-migrate-tsup-to-tsdown/design.md#L13-L15) 要求逐包翻译选项，12 个包的任务都写了“显式配置”。其中只有 skill-check 明确要求从模块清单追溯许可，但 [缺失许可场景](https://github.com/ruan-cat/monorepo/blob/a23ff0d442bdd272647049509bc75331b5a9427c/openspec/changes/02-26-1225-migrate-tsup-to-tsdown/specs/package-build-outputs/spec.md#L21-L33) 把来源不明就拒绝生成、保护旧产物写成了通用要求。普通包和独立检查器的边界在这里丢失了。
2. **执行。** [通知包任务 3.1](https://github.com/ruan-cat/monorepo/blob/a23ff0d442bdd272647049509bc75331b5a9427c/openspec/changes/02-26-1225-migrate-tsup-to-tsdown/tasks.md#L33) 要求保留 CJS、node-notifier 外置、素材和监听。[试点记录](https://github.com/ruan-cat/monorepo/blob/deb65746365f760481a57da9568e1c968a03b1f1/openspec/changes/02-26-1225-migrate-tsup-to-tsdown/agent-progress.md#L3) 确认两个入口各内联了 1,010 字节的 Rolldown 运行时代码，值得核对随包说明。实现又在构建时 [锁死两份许可文件的哈希](https://github.com/ruan-cat/monorepo/blob/73217220d887f6b85720547d9d878a4cf8869438/packages/claude-notifier/tsdown.config.ts#L61-L72)，并 [重列四项依赖](https://github.com/ruan-cat/monorepo/blob/73217220d887f6b85720547d9d878a4cf8869438/packages/claude-notifier/tsdown.config.ts#L145-L148)。初版工件没有指定这两种做法。
3. **复核。** 试点记录了独立复核和产物通过，未给出默认外置或静态随包说明无法满足要求的对照。后续 [改用内置复制](https://github.com/ruan-cat/monorepo/commit/12ad9fe1d34f0bc315fdd920972094eb2a26b177) 时仍保留许可处理和依赖表，直到两轮人工复审才分别移除。主代理在推广前漏查了这些例外是否必要。

类型问题另有证据。[03 初版设计](https://github.com/ruan-cat/monorepo/blob/a23ff0d442bdd272647049509bc75331b5a9427c/openspec/changes/03-26-1225-upgrade-typescript-7-1/design.md#L14-L15) 已要求区分存量与新增，保留原检查范围。手写 Nitro 泛型和修补第三方声明是实现选择。把已运行的核查全部勾选、仅在复验段落保留失败结果，又让未解决的诊断从待办中消失。

## 有效修复

[合入历史中的修复快照](https://github.com/ruan-cat/monorepo/commit/be5ef8c8f4a933f512b9eb34a4472456c8af249b) 保留通知服务的回调写法，将 `packages/skill-router-mcp` 下的 `server/routes/favicon.ico.get.ts` 和 `server/api/mcp.post.ts` 恢复到 dev 原文。图标路由直接表达跳转语义。

```ts
export default defineHandler(() => redirect("/favicon.svg", 302));
```

`packages/utils/tsconfig.build.json` 分离生产编译和测试环境后，移除了 `happy-dom@20.14.6` 的声明补丁。19 个测试文件及 Vitest 配置仍由根项目按严格模式检查。

把普通资源复制交还给 tsdown 的 `copy`，删除重复的许可扫描和构建钩子。六份配置从 369 行降至 203 行，没有把逻辑搬到新的辅助文件。通知素材的链接检查仍保留，因为直接复制会把指向素材树外的链接带入产物。

第一轮仍复制内联依赖的许可文件。实测 pnpm 12.31.0 将 `dist` 子目录中名为 `LICENSE` 的第三方文件当成包自身的许可，导致 `docs-enhance` 和 `utils` 的压缩包漏掉仓根 `LICENSE.md`。当时给第三方文件名加上包名前缀，重新装包即同时保留两者。

后续 [七包删除构建期许可收集](https://github.com/ruan-cat/monorepo/commit/6435b5a871e0c5a8e6c6ce3d4ddfd2d27ba02143)，保留必要的静态说明，直接核对压缩包。再 [删除重复依赖表](https://github.com/ruan-cat/monorepo/commit/7d759e2a7e9237940ef31c458a491f9d127db6cf)。通知包首版试点 157 行，改用内置复制后 39 行，去掉许可处理后 31 行，去掉重复依赖表后 30 行。

## 复验实证

在 Node 24.24.0 新进程中运行 `pnpm run ci`，代码构建 23/23、文档构建 13/13 通过。用 `pnpm pack` 打出 12 个包并独立安装，逐包比对根许可原文，验证 11 个 CLI 和 37 个运行时及源码入口。MCP 单测 41 项、Worker 测试 2 项、集成测试 4 项通过。健康检查返回 200，图标请求返回 302，目标为 `/favicon.svg`。

[后两轮复验](https://github.com/ruan-cat/monorepo/blob/4364e0ef6e66067c6f2ee61de9491cd1c29898ae/openspec/changes/02-26-1225-migrate-tsup-to-tsdown/tasks.md#L122-L141) 分开比较。七包移除许可处理后，压缩包根许可与仓库原文一致，离线安装验证 16 个 ESM 入口、7 个 CJS 入口和 3 个 CLI。随后精简依赖配置，四包重建的 77 个文件与该轮基线逐字节一致。反例是 Domains 浏览器脚本，去掉内联会报 `ReferenceError: consola is not defined`，因此仅该 IIFE 保留整体内联。

本次修复解决了迁移引入的额外复杂度和接口可读性问题。[当时的验收快照](https://github.com/ruan-cat/monorepo/blob/9ca9cbd156482281a309470d791a5a80564a2871/openspec/changes/03-26-1225-upgrade-typescript-7-1/tasks.md#L156-L177) 还留有 9 条测试诊断和 5 组装包类型失败。后续已修复 9 条测试诊断，普通布局下根检查与强制检查均通过，详见 [Nitro 与 TSConfig 复验](./26-1228-nitro-tsconfig-boundaries.md#复验实证)。

### 装包检查失败时怎样决定是否继续

在工作区外用相同的编译器和宿主分别安装基线包与候选包。两轮正例均通过 28/33，5 组失败的位置和错误码一致。33 个负例均在错误调用处命中预期诊断。正例本来就可能退出非零，不能只看退出码判断错误参数是否仍会被拒绝。

- **先去掉自己的封装。** TS 5.0.4 只导入 Vue Router 的 `RouteRecordRaw` 仍报同样 9 条。单独导入 Vue 已报 6 条，加入 `useAxios` 封装才多出 TS2383。忽略这一行无法消除前 6 条。
- **只换编译器验证。** 同一份 `useAxios` 封装在 TS 5.5.4 只剩 TS2383，在 5.6.2 通过。仅当旧编译器确实阻塞用户且只剩这一处时，才评估单行 `@ts-ignore`，注明受影响版本、上游缺陷及移除条件。原有错误请求字段仍须触发 TS2322。
- **补依赖前先做隔离对照。** VuePress 预设原有 22 条诊断，试装 14 个可选包消除了原先 15 条缺模块错误，却引入更多声明冲突，总数增至 82。不能据此要求所有消费者安装这些包。
- **按实际影响收尾。** 公开入口新增失败、负例失效或正常构建受阻时立即排查。存量问题保留 [原始结果](../../openspec/changes/archive/26-1229-03-26-1225-upgrade-typescript-7-1/agent-evidence/26-1228-type-consumers.md) 和 [重启条件](../../openspec/changes/archive/26-1229-03-26-1225-upgrade-typescript-7-1/agent-findings.md#有条件重启的类型问题)。非公开产物仅作定位对照，接受现状或延期都不能记作修复通过。

## 长计划怎样和维护者预演

复杂长计划由强模型主代理主笔，亲自把关核心目标、验收边界和最终复核。清点文件、执行已明确的检查和提交可以委托给低成本模型。

遇到会改变交付范围或长期维护成本的取舍，写长清单前先讲清目标、保持不变的行为和本轮暂不处理的旧问题。拿一个普通用例和一个例外，演示默认方案、失败后果和建议。只请维护者决定尚有分歧的取舍。以这次许可处理为例，当时可以这样预演。

> 这次要换构建器，保留现有入口和使用方式。通知包照常构建，装包时验证 CLI、素材和随附说明。Creator 检查器要复制到仓库外独立运行，已有生成规则要求来源不明时保留旧副本。若给普通包也加上逐次校验并固定文件哈希，升级打包器时，许可文本的变化就可能阻塞日常构建。我建议把拒绝生成的规则只留给独立检查器，普通包继续在装包时核对。

**写入 OpenSpec 时，先说清一条限制保护了谁的什么用法。** 标明哪些来自用户目标或现有契约，哪些是代理提出的建议。确认迁移方向不能替代对新增代价的讨论。

| 预演结果                                           | 工件怎么写                                                                              |
| -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 新版导致已承诺的公开入口失效、丢产物或漏掉原有检查 | 在 spec 中写清受影响的用法和可观察结果。暂停受影响的迁移，按原约定讨论兼容性。          |
| 原版本和候选版本都能复现同一组诊断                 | 保留真实退出码和严格检查。把证据与新增回归分开，已同意延期的部分在 tasks 中保持未勾选。 |
| 只是担心将来可能失败，尚未观察到损害               | 先用默认行为试验。必要时把假设和对照写入 design，避免把猜测变成所有包的日常构建条件。   |

试点若开始要求改写框架惯用接口、补第三方声明、增加扫描脚本或手工维护依赖表，先回看是哪条要求逼出了这些改动。主代理先尝试删去多余限制并验证原用法，仍涉及公开承诺或新增长期负担时再与维护者讨论。已经明确的决定直接沿用，普通小改无需增加审批或新工件。

## 后续约束

1. 保留惯用的框架入口，先用原业务代码复现。分别跑包级检查、根项目声明生成和实际请求，判断在哪一步失效。
2. 每次只改一个变量。先查公开类型入口、编译范围与测试依赖引入链，再决定是否需要显式类型或补丁。生产和测试分开时核对原文件仍受检。
3. 先试工具自带能力。审查配置和辅助脚本的总复杂度。每个特殊分支都应能回答「删掉它，哪个真实用例会失败」。确实要保留的补丁应记录触发条件、复验方法和移除条件。
4. 解开压缩包核对许可、静态资源和导出，再独立安装并调用真实入口。构建成功只能证明构建步骤通过。
5. 写迁移工件时，分清普通包要交付的结果和独立工具才需要的失败处理。试点通过后先用默认配置做对照，再决定哪些例外值得推广。已复现但延期的故障保留为未勾选任务。
