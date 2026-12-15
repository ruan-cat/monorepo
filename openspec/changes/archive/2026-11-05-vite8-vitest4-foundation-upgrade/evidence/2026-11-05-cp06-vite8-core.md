# CP-06 核心非文档包 Vite 8 试运行证据（2026-11-05）

## 1. 版本升级（插件 peer 先行确认）

| 包                           | peer 调查结果                                 | 前 → 后                                              |
| ---------------------------- | --------------------------------------------- | ---------------------------------------------------- |
| vite                         | 最新 8.3.5                                    | 根/dobang/test-app/ts-alias/fork `^6.3.5` → `^8.3.5` |
| @vitejs/plugin-vue@6.0.10    | peer `vite ^5\|\|^6\|\|^7\|\|^8` ✅           | components/test-app/fork `^5.2.4` → `^6.0.10`        |
| vite-plugin-dts@5.1.2        | peer `vite >=3` ✅                            | components/test-app/fork `^4.5.4` → `^5.1.2`         |
| vite-plugin-ts-alias（自有） | peer `vite >=6`（含 8）✅，devDep 同步 ^8.3.5 | peer 未动                                            |

```log
$ pnpm install
- vite 6.4.3
+ vite 8.3.5
Done in 10.7s（无 peer 冲突警告）
$ pnpm exec vite --version
vite/8.3.5 win32-x64 node-v22.23.1
```

## 2. 核心构建验证（Vite 8 = Rolldown/Oxc 引擎）

| 构建入口                                                 | 内容                                                      | 结果                                                                                                              |
| -------------------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `components build:vite`                                  | 库构建 + `rollupOptions.output.preserveModules` + **dts** | ✅ 1.95s；`es/` 模块结构保留（Input/index.js、installs.js、_virtual/ 等），`unplugin:dts Declaration files built` |
| `dobang build`                                           | vite 应用构建                                             | ✅ 460ms，dist/assets 产物齐全                                                                                    |
| `ts-alias build`                                         | tsup 构建（构建面不经 vite）                              | ✅ ESM+DTS success                                                                                                |
| `fork/vitepress-demo-plugin`（notuse-build，手动 smoke） | rollupOptions + externals                                 | ✅ 2.76s；`MISSING_GLOBAL_NAME` 为 UMD globals 非致命猜测警告（shiki/path），构建完成                             |
| test-app                                                 | 仓库 scripts 标注 `notuse-build`（有意停用）              | 按仓库自身标注保持停用                                                                                            |

### Rolldown 兼容性检查（spec 要求逐项）

- `rollupOptions`：components 的 preserveModules/preserveModulesRoot 在 Rolldown 兼容层下输出结构正确（产物目录树验证）。
- external/globals：fork 构建通过，globals 缺失仅警告。
- 自有插件 hook（resolveId/load/transform/generateBundle/writeBundle）：ts-alias 全仓**无实际使用点**（grep 零命中）——按 design.md" 仓库没有使用的风险项只记录扫描结果"，不新增兼容层；autogeneration-import-file 为 unplugin 形态，产物构建经 utils tsup 验证。

## 3. vitest4 + vite8 组合回归

```log
$ pnpm exec vitest run --reporter=default    # vite 8.3.5 作为 vitest 底层引擎
Test Files  4 failed | 31 passed (35)
     Tests      18 failed | 326 passed (344)   # 与 CP-04/CP-05 逐项一致，零回归
```

## 4. 版本树与双轨保留（spec：文档轨不混入核心收敛）

```log
$ pnpm why vite   # 三个主版本实例
vite@8.3.5 ← 核心（根/dobang/test-app/ts-alias/fork）
vite@5.4.21 ← vitepress@1.6.4 文档轨（保留）
vite@6.1.6  ← @vuepress/bundler-vite@2.0.0-rc.20 文档轨（保留）
$ pnpm install --frozen-lockfile  # 通过
```

## 5. 已知游离问题（不阻塞本 CP）

- `utils/src/vite-plugin-autogeneration-import-file/tests/`：测试文件仅 console.log 模板（无断言）；同目录 vite.config.ts 是插件使用示例的**应用配置**（含 .vue 组件 autoImport 配置），非 vitest 配置。该组测试游离于所有 project include 之外（CP-01 方案 D 遗留项），与迁移前状态等价，记入 CP-08 既有基线归属。

## 6. 回滚边界

- 本 CP 提交独立；`git revert` 可回到 vite 6.4.3 + CP-05 状态。文档轨 vite 5/6 实例未被触碰。
