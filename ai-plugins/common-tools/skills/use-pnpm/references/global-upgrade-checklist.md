# 全局 pnpm 升级与审批清单

本清单是可执行模板。执行前把 `<packages>` 替换为经过用途确认的包名；不要把历史机器版本或路径当作当前事实。

## 执行合同（低等级模型必读）

- 严格按章节顺序执行，一次只运行一个代码块；不要合并批次或跳过盘点。
- 每一步写入执行账本：`步骤 | 命令 | 退出码 | 关键输出 | 下一步`。退出码非零、路径为空、输出矛盾或命令无新输出时立即标记 `STOP`。
- 交互审批只选已确认用途的候选包；不确定就不选。禁止运行 `pnpm approve-builds -g --all`。
- 任何原生编译错误、超时或中断都保留日志和策略文件，停止整批重试；完成状态必须分别给出四项结论。

### 授权与前置条件

1. 用户未明确授权全局写操作时，只执行第 1 节；盘点完成后报告结果并请求授权，不得自行进入第 2 节。
2. 进入下一节前，账本中上一节的退出码必须是 `0`；否则保持 `STOP`。
3. `pnpm approve-builds -g` 出现交互选择时，暂停并把待选包列表交给用户确认；模型不得猜选、代选或声称“已审批”。
4. `<packages>`、`<package>` 只是占位符，不能原样运行。必须从本清单的已列包中选定具体名称，并把选定名称写入账本。

执行账本示例：

```text
1 | pnpm -v | 0 | 10.x | 继续第 1 节
2 | pnpm update -g --latest agent-browser | ? | 待记录 | 非零则 STOP
```

## 1. 运行时与全局区盘点

```powershell
where.exe node
where.exe pnpm
where.exe corepack
node -v
pnpm -v
corepack --version
pnpm config get registry
pnpm config get global-dir
pnpm config get store-dir
pnpm config get virtual-store-dir
pnpm store path
pnpm root -g
pnpm bin -g
pnpm list -g --depth 0
```

备份 `pnpm root -g` 返回目录的父目录中的 `package.json`、`pnpm-lock.yaml`，以及全局 `node_modules\.modules.yaml`，再进行写操作。

## 2. 高频包分组升级

每批单独执行并记录退出码、实际版本、deprecated/peer 警告和 bin shim 警告：

```powershell
pnpm update -g --latest @openai/codex @anthropic-ai/claude-code @google/gemini-cli @qwen-code/qwen-code
pnpm update -g --latest opencode-ai @kilocode/cli @deepseek-ai/dsh @mimo-ai/cli
pnpm update -g --latest @musistudio/claude-code-router agent-browser skills
```

不要使用 `pnpm up -L -g` 扫描式升级；批次无进展时只进行两次状态检查，随后停止该批并保留日志。

<a id="memorix-group"></a>

### 个人习惯：Memorix 四包同组

整体升级已装全局包时主动盘点 Memorix，将已有安装单列一批。点名安装、升级或修复 Memorix 时也按此组处理。只读诊断止于第 1 节，可按查询范围读取下方扩展状态。无关单包、明确排除、仅升级 pnpm 自身或项目操作跳过。授权仅限主包且不允许联动扩展时，说明影响并停在写入前。

先核对实际 shim、全局分组清单、已装四包版本和目标版本的 SETUP，记录现有配置和记忆位置，保留原数据。版本不明或冲突先停。Windows pnpm 12.31.0 分装会漏扩展，仅逗号同组仍用全局虚拟存储时三项均为 false。使用一个逗号连接的参数，只在一次性安装子进程设置 hoisted 和 local，不改持久配置。以下 PowerShell 为复现实例，升级时按核实结果替换四个版本：

```powershell
pwsh -NoProfile -Command {
    $env:PNPM_CONFIG_NODE_LINKER = 'hoisted'
    $env:PNPM_CONFIG_VIRTUAL_STORE_TYPE = 'local'
    pnpm add -g 'memorix@2.7.1,@lancedb/lancedb@0.40.0,@huggingface/transformers@3.0.2,fastembed@3.0.0'
    exit $LASTEXITCODE
}
```

回读全局清单确认四包同组、版本和实际布局，核对入口与配置、记忆仍在。第 5 节逐项验收，任何缺失立即停止并保留证据，禁止清库或扩大重装。

## 3. 选择性审批

先运行交互命令，只有确认实际用途后才选择白名单包：

```powershell
pnpm approve-builds -g
```

候选白名单：`agent-browser`、`opencode-ai`、`workerd`、`@deepseek-ai/dsh-subprocess-local`、`@kaitranntt/ccs`、`@kilocode/cli`、`@larksuite/cli`、`@mimo-ai/cli`、`koffi`。

默认暂缓：`node-pty`、`bun`、`@qwen-code/audio-capture`、`@google/genai`、`@fission-ai/openspec`。禁止使用 `pnpm approve-builds -g --all` 兜底。

## 4. 策略与构建验收

无论审批命令成功、失败还是被中断，都检查策略是否已写入：

```powershell
$globalDir = Split-Path -Parent (pnpm root -g)
Get-Content (Join-Path $globalDir 'pnpm-workspace.yaml')
```

确认构建审批策略已持久化，字段按运行中的 pnpm 大版本核对（见 [`pnpm12-migration.md`](pnpm12-migration.md) 第 1 节）：

- pnpm ≥12：授权表是全局区 `pnpm-workspace.yaml` 的 `allowBuilds`（map 语法），`onlyBuiltDependencies` 在 12 下不再授予构建权限。
- pnpm ≤11：授权表是 `onlyBuiltDependencies`（仅含明确批准项），`ignoredBuiltDependencies` 保留暂缓项。

策略写入成功不等于构建成功；遇到 `MSB8040`、node-gyp 或 MSBuild 错误，记录缺失组件并停止扩大审批范围。

## 5. 最小运行验证

```powershell
pnpm list -g --depth 0
pnpm root -g
pnpm bin -g
pnpm store path
pnpm config get virtual-store-dir
```

对已升级 CLI 按其 `bin` 字段执行版本检查，例如：

```powershell
codex --version
claude --version
gemini --version
opencode --version
agent-browser --version
skills --version
```

涉及 Memorix 时单独运行 `memorix --version`，再运行 `memorix resources --installation --json`，要求 `extensions.lanceDB`、`extensions.transformers`、`extensions.fastembed` 全为布尔值 `true`。获准功能测试时，分别用独立进程验证两个本地推理后端输出（复现模型为 384 维），用本轮临时库写入并检索命中测试记录，回收临时库。Windows 同进程加载 ONNX 1.19.2/1.21.0 可发生 DLL 冲突，分进程结果单列，同进程失败如实记录。未实测项标待验证。

分别输出：包升级成功、审批策略写入成功、构建脚本执行成功、CLI 可运行。不要用单一“全流程成功”替代四项结论。

### 个人习惯：整体升级后顺带维护 Vite+

仅在用户已约定顺带升级 Vite+、要求整体升级全局包且上述验收通过后执行一次。指定包、只读、仅升级 pnpm 或明确限制范围时跳过。主流程中断或失败时遵守原停止条件。

1. 在项目外核对 `vp` 的实际路径（PowerShell 用 `Get-Command vp -All`）和 `vp --version`。仅使用官方独立安装的全局入口。缺失、来源不明或被其他入口遮蔽时报告跳过原因，不补装、不改 PATH。
2. 单独运行 [`vp upgrade`](https://viteplus.dev/guide/upgrade)。不要把 `vite-plus` 加入 pnpm 升级批次，也不改项目依赖。
3. 记录退出码，成功后用 `vp --version` 回读。单列 Vite+ 升级前后版本或已是最新。失败时报告错误，回读失败时标为未验证，保留 pnpm 的四项结论，不重跑整批。

## 6. 单包 rebuild 卡点定位

`pnpm rebuild` 不接受 `-g`。进入全局区父目录后，一次只执行一个已批准包：

```powershell
$globalDir = Split-Path -Parent (pnpm root -g)
Push-Location $globalDir
try {
  pnpm rebuild <package> --reporter append-only
}
finally {
  Pop-Location
}
```

单包约 30 秒无新输出就停止并记录为候选卡点；不要继续盲等、扩大审批或把问题归因给最后显示的包。
