# 平台命令参考

> 当工作流程中使用 PowerShell 或 POSIX Shell 时，查阅此文件获取具体命令。

## 只读查询标题范围

零安装 Worktree 先看 [任务指引](task-worktree.md#零安装提交)。在任务根运行下列命令，缺本地工具时只把工具包路径换成同仓主检出已核实的绝对路径，配置和 Git 索引仍取当前任务。禁止为查询范围触发依赖安装。

由主代理或独立执行者在目标 Git 根操作。委托执行者只运行已冻结的命令，不自行加载本页。先确认项目可信且本地普通文件 `commitlint.config.cjs` 明确启用了 `skillScopes`。未启用的项目直接沿用自己的规则。陌生代码、配置链接、越界路径或来源无法核实时停止，不自动执行配置。

1. 只读核对项目已经安装的包。以下示例对应 `@ruan-cat/commitlint-config`，不使用可能自动安装依赖的包管理器探测命令。

   ```sh
   node -e "const fs=require('node:fs'),d='./node_modules/@ruan-cat/commitlint-config',p=JSON.parse(fs.readFileSync(d+'/package.json','utf8')); console.log(p.name,p.version,p.bin?.['@ruan-cat/commitlint-config'],fs.realpathSync(d),fs.realpathSync(d+'/dist/cli.cjs'))"
   ```

2. 核实包名、版本与项目依赖一致，`bin["@ruan-cat/commitlint-config"]` 为 `./dist/cli.cjs`，真实入口是受信包内已构建的文件。若映射不同，先核实该版本自己的入口。不能确认、入口缺失或帮助命令失败即停止，不补装、不执行 `init`。

   ```sh
   node ./node_modules/@ruan-cat/commitlint-config/dist/cli.cjs --help
   ```

   查看根帮助的 `Commands:` 表中是否有匹配 `^\s*scopes\b` 的命令行。已核实旧版只有 `init` 和 `help` 时，沿用本地规则。不要单凭 `scopes --help` 退出 0 判定支持。输出无法识别时停止。

3. 按需选择一条。第一条只列合法值。第二条在分组后预查，输入为 UTF-8 JSON 仓库相对路径数组，例如 `["tests/git-commit/inspect.test.mjs"]`。移动列出新旧路径。第三条在暂存后按实际索引复核。两个输入参数互斥。

   ```sh
   node ./node_modules/@ruan-cat/commitlint-config/dist/cli.cjs scopes --json --config ./commitlint.config.cjs
   node ./node_modules/@ruan-cat/commitlint-config/dist/cli.cjs scopes --json --config ./commitlint.config.cjs --files-from "<路径数组文件>"
   node ./node_modules/@ruan-cat/commitlint-config/dist/cli.cjs scopes --json --config ./commitlint.config.cjs --staged
   ```

   仅拟文案时不写输入或消息文件。实际提交需要临时路径数组时，只在本次系统临时目录创建并清理自己的文件。不要把包含身份、命令的整个计划传给 `--files-from`。

4. 先检查退出码，再把 stdout 整体解析为单份 JSON。核对 `schemaVersion: 1`、`allowed`、`sources`、`recommended`、`matchedFiles`、`unmatchedFiles`、`ambiguous` 和 `diagnostics`。用 `path`、`previousPath`、`source`、`scopes` 对照实际暂存，`skill` 或 `test` 给出原名依据。缺登记时核实新增入口或 HEAD 旧名。空推荐只表示没有推荐，不能据此扩大文件授权。未匹配、歧义或多主体先复核分组。支持的查询一旦失败、结果损坏或证据冲突，停止本组，不猜范围。

## 核对实际索引

从技能根运行。默认忽略调用方的 Git 覆盖。已有完整 JSON 封包时，下面的组号从 1 起。旧包仍可手工核对或逐个传 `--expect`，两种方式不能混用。脚本只接受具体路径和目录边界。含通配规则的委托先由主代理核成精确清单。

```sh
node scripts/inspect.mjs --target "<项目>" --expect-head "<完整哈希或 unborn>" --plan "<封包>" --group 1
node scripts/inspect.mjs --target "<项目>" --expect-head "<完整哈希或 unborn>" --expect "旧路径" --expect "新路径"
```

临时索引仅限已知由本任务在目标工作树 `git rev-parse --absolute-git-dir` 直属目录创建的独立普通文件。每次检查加 `--index-file "<绝对路径>"`，同时为检查、Git、范围查询、预校验、提交及钩子的进程传入完全相同的 `GIT_INDEX_FILE`。不沿用其他仓库的 `GIT_DIR`、`GIT_WORK_TREE` 或全局环境覆盖。不要把共享 `index` 当成临时文件。仅凭路径或对象可读不能确认来源，来源不明时停止。

退出 1 表示实际状态不符，2 表示输入、环境或读取失败。两者都先停止。成功后仍须核对分支和实际 `git diff --cached`，路径相同也可能换了内容。提交前重复核对，本组完成后再为下一组记录新的 HEAD。

## PowerShell

- 读取 emoji/type：打开本技能 `references/commit-types.ts` 全文。不要为查表发起网络请求。
- 使用已确认的项目本地命令预校验提交信息 `commitlint --edit "commit-message.txt" --strict`。
- 删除临时文件：`Remove-Item -LiteralPath commit-message.txt`
- 删除临时文件（别名）：`del commit-message.txt`

## POSIX Shell (Bash / Zsh)

- 读取 emoji/type：打开本技能 `references/commit-types.ts` 全文。不要为查表发起网络请求。
- 使用已确认的项目本地命令预校验提交信息 `commitlint --edit "commit-message.txt" --strict`。
- 删除临时文件：`rm -- commit-message.txt`

## 通用提示

- 对于包含中文的 commit message，始终使用 `git commit -F commit-message.txt`（避免 shell 参数编码问题）
- `--trailer` 参数在 PowerShell 和 POSIX Shell 下均可正常使用
- 本技能的 `--trailer` 只追加 `Assisted-by`，不追加 `Co-authored-by`
