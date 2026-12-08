# 2026-12-08 dsh 与喜鹊委托的计划

任务合同以 `spec.md` 为准。状态以 `handoff.md` 为准。调研正文以 `2026-12-08-dsh-headless-magpie-research.md` 为准。

## 1. 本包文件

只写这四个路径：

1. `docs/plan/2026-12-4-use-other-model-with-dsh/2026-12-08-dsh-headless-magpie-research.md`
2. `docs/plan/2026-12-4-use-other-model-with-dsh/spec.md`
3. `docs/plan/2026-12-4-use-other-model-with-dsh/plan.md`
4. `docs/plan/2026-12-4-use-other-model-with-dsh/handoff.md`

## 2. 本包任务

- [x] 核对仓库里的 `use-other-model` 路由、方案 B 的喜鹊拼法、2026-11-15 的委托冲突案例。
- [x] 读 DeepSeek Harness `da0d984` 的 CLI、headless、桌面命令、pi-ai 适配器、默认模型说明，并对照 npm `0.2.2-rc.5` 包说明里的 headless 一行。
- [x] 读 `pi` main 上的 `--print` 和 `--model` 参数解析。
- [x] 把「能写进技能」和「必须先冒烟」分开，写入报告和 spec。
- [x] 确认技能目录无改动。

本包不做 Windows 冒烟，不做技能补丁。

## 3. 本包验证

在仓库根执行：

```sh
git diff --name-only dev -- docs/plan/2026-12-4-use-other-model-with-dsh
git diff --name-only dev -- ai-plugins/common-tools/skills/use-other-model
git diff --check -- docs/plan/2026-12-4-use-other-model-with-dsh
```

期望：第一列只含本目录四个文件；第二列为空；第三列无空白错误。

另外用搜索确认报告没有密钥字段的赋值。不要把搜索 pattern 写进会匹配占位说明的过宽表达式；只找真实赋值形态。

## 4. 冒烟仍未开工

用户已授权把硬门写进技能。可执行的喜鹊地址仍然要等 `spec.md` 第 6 节的其余三条。没有冒烟记录时，不要在技能里补地址，也不要写启动脚本。

建议顺序：

1. 用户在 Windows 桌面用 **Manage dsh Command……** 执行 Install。新开终端。
2. 记录 `where dsh`、`dsh --version`、About 里的版本。确认进程退出且没有打开桌面窗口。若 PATH 上还有 npm 全局 `dsh`，两条都记录，并写明冒烟用的是哪一条。
3. 先跑 `dsh --profile headless --help`，以本机帮助为准，不要用 master 文档覆盖本机没有的旗标。
4. 用和方案 B 相同的当次密钥注入方式，做一次最小提示。提示只要求回复一个词，并回显模型 id。密钥不进文件、不进 handoff。
5. base URL 一次只试一种拼法。失败就停，把状态码和请求路径的形状记下来，不要连试多种再挑一个看起来能用的。
6. 若 dsh 失败，再用 `pi -p` 做同文提示，仍然一次一种 `baseUrl`。两条都失败就保持技能不动，把失败记进 handoff。
7. 只有成功的那一条才允许按 spec 第 6 节改技能。改完跑 registry 生成脚本的检查，并按 `release-ai-plugins` 补版本记录。

## 5. 验收口径

本包验收看第 3 节的 diff，不看有没有打到喜鹊。

下一包验收看冒烟原文加上技能路由仍以方案 B 为默认。退出码单独通过不算完成。
