# 任务封包模板

主代理在启动外部模型或独立执行器前填写本封包。它定义范围、身份、验收和状态所有权；如果封包本身冲突，先修封包，不启动真实任务。

这份模板是 **Master Contract**。中/强 execution agent 可以直接接收；弱 execution agent 不直接接收本模板，必须由强主代理进一步编译成 `weak-executor-contract.md` 定义的 Weak Executor Packet。

## 标准模板

```markdown
# Task Packet

## Role

- Role: `execution` / `diagnostic` / `audit`
- Model tier: `weak` / `medium` / `strong`
- Final decision owner: 主代理

## Working directory

- Repository root: `<absolute-task-root>`
- Expected branch: `<branch-or-n/a>`
- Do not switch workspaces or branches unless explicitly authorized.

## Read first

- `<path>`
- `<path>`

## Goal

- `<goal-item>`
- `<goal-item>`

## Read allowlist

- `<path-or-glob>`

## Write allowlist

- `<path-or-glob>`

## Expected changed files

- `<exact-path>`

## Forbidden paths

- `<path-or-glob>`

## Forbidden actions

- Do not access files outside the declared scope.
- Do not install dependencies unless explicitly authorized.
- Do not modify tests/evaluations/scoring/verifier/CI/acceptance rules to make the task pass unless those files are the explicit task target.
- Do not git commit/push, publish, deploy, migrate production data, write long-term memory, or change external task status unless explicitly authorized.

## Model identity

- Provider: `<provider-or-default>`
- Model: `<model-or-default>`
- Variant: `<variant-or-none>`
- Session: `<session-or-none>`
- Permission mode: `<actual-mode>`

## Tool / skill scope

- Tool allowlist: `<tool-or-recorded-limitation>`
- Skill allowlist: `<skill-or-recorded-limitation>`
- For a bounded task, state which inputs are already supplied in full, which reads are still needed, and how to proceed if a tool is unavailable.
- If the CLI cannot enforce an allowlist, record that limitation instead of pretending it is enforced.

## Verification commands

- `<frozen-command>`

## Expected artifacts

- `<path-or-output>`

## Budgets

- Time: `<limit>`
- Agent turns, when supported: `<limit including tool calls and the final reply>`
- Token: `<limit-or-unavailable>`
- Retry limit: `1`

## Result fields

The execution agent may write only:

- `agent_proposed_status`
- `changed_files`
- `commands_run`
- `evidence`
- `remaining_risks`

The execution agent must not write:

- `verifier_status`
- `human_accepted`

## Browser verification

- Required: `yes` / `no`
- URL: `<url-or-n/a>`
- If required, attach `frontend-browser-verification-template.md`.

## Completion rule

The execution role is finished only when:

1. the assigned actions are complete or explicitly blocked;
2. frozen verification commands were run where applicable;
3. changed files and evidence were reported;
4. remaining risks were reported;
5. the agent exits without assigning verifier or human acceptance status.
```

## Preflight

主代理在模型调用前检查：

1. `working_directory` 是否真实存在且是任务根目录。
2. read/write allowlist、expected changed files、forbidden paths 是否无冲突。
3. 跨工作区路径是否显式列入读白名单且可达。
4. 显式 provider 路径是否记录完整 `provider/model`。
5. 认证配置是否存在；不要读取或打印秘密值。
6. permission/tool/skill scope 是否按当前 CLI 的真实能力记录。
7. verification commands / tests / verifier / CI / acceptance 是否已经冻结。
8. time/token budget 是否填写；拿不到 token 数据写 `unavailable`。
9. retry limit 是否为 1。
10. 报告中期望的 CLI 参数是否由当前 `--help` 证明存在。

任一硬门失败：

`PREFLIGHT_BLOCKED`

不要先调用真实任务 prompt 再等待模型发现问题。

## 弱模型编译门

当 `Model tier: weak` 时，主代理还必须完成下面的编译检查：

1. Role 必须是 `execution`；`diagnostic` / `audit` 不允许使用 weak。
2. `expected_changed_files` 必须是精确集合，不能只给宽目录。
3. Goal 必须能转换成逐条 `EXACT_ACTIONS`，且不需要执行者选择实现方案。
4. 每个可能阻断执行的意外情况必须转换成 `STOP_IF`。
5. 验证命令必须完全冻结。
6. 不允许依赖弱模型自行选择 reference、A-E 路线、provider/model、工具或失败恢复。
7. 生成的 Weak Executor Packet 必须包含 `DECISION_BUDGET: 0`。

任一项做不到：提高模型层级或主代理接管，不要把完整 Master Contract 原样丢给弱模型。

固定 Weak Executor Packet 见 `weak-executor-contract.md`。

## Role boundaries

### execution

只改允许范围，执行明确动作和冻结验证；不扩需求、不做最终根因/架构/安全签字。

弱 execution 额外要求：只执行主代理生成的 `EXACT_ACTIONS`；未预定义情况直接 `BLOCKED`。

### diagnostic

只提供原始证据、复现、候选假设和排除链；主代理定案。

### audit

工作树冻结后只读检查；不修改实现，不复用执行者结论作为独立证据。

## Git 提交类附加字段

仅在获准实际提交时追加计划。以下为合成项目示例。主代理按当次证据核对路径、授权、命令、真实身份与 trailer 结论，禁止照抄。仅拟文案或仅暂存不走提交委托。

```json
{
	"git_commit_plan": {
		"allowedPaths": ["tests/git-commit/inspect.test.mjs"],
		"exclude": ["notes.md"],
		"groups": [
			{
				"type": "test",
				"commitScopes": ["git-commit"],
				"emoji": "🧪",
				"files": ["tests/git-commit/inspect.test.mjs"],
				"summary": "核对临时索引"
			}
		],
		"verification": [
			"git diff --cached",
			"node --test tests/git-commit/inspect.test.mjs",
			"git log -1 --format=%B --stat",
			"git status --short --branch"
		],
		"identityCheck": {
			"client": "ExampleClient",
			"model": "ExampleModel",
			"trailer": "Assisted-by: ExampleClient / ExampleModel"
		}
	}
}
```

按 `git-commit` 的「预解析任务包」核对。授权只来自 `allowedPaths` 与外层写白名单的交集，`exclude` 和禁止路径始终优先。`groups[].commitScopes` 只写标题。每组 `files` 列出确切路径和移动双边，验证命令逐组执行，不能自行追加文件。

完整旧包的顶层 `scope` 路径列表对应 `allowedPaths`，`groups[].scope` 按英文逗号拆成 `commitScopes`。同层新旧字段冲突、缺授权、缺排除项、验证或身份结论，均返回 `BLOCKED` 并退回主代理。仅有旧模板的 `identity_check` 摘要不足以补全计划。

主代理把已核实的分支、HEAD、索引、查询与停止条件编入执行步骤。子代理只读封包文件、`git-commit` 的 `SKILL.md` 和 `scripts/inspect.mjs`，禁止自行加载 references。遇到查询失败、暂存内容或 HEAD 漂移，立即停下并交回。

普通委托不要为了复用 git-commit 模板强行加入这些字段。

弱模型默认不执行 Git commit/push；如果确实要委托 Git 提交，应优先使用中等以上模型，并由 `git-commit` 技能产生完整提交计划。

## 输出日志

Execution log 至少包含：

1. 实际 CLI / provider / model / variant / session
2. working directory
3. files read
4. files changed
5. commands run
6. raw evidence path
7. verification output summary
8. permission/tool errors
9. remaining risks
10. `agent_proposed_status`

Verifier 输出单独记录，不能覆盖 execution log。

弱执行模型可以使用 `weak-executor-contract.md` 的固定 RETURN schema 代替自由格式 execution log；主代理负责把该返回映射回 Master Contract 的 evidence 结构。

## 相关文档

- `weak-executor-contract.md`：弱执行模型固定合同、EXACT_ACTIONS、STOP_IF、RETURN
- `delegation-contract.md`：任务合同和 preflight 解释
- `evidence-verification.md`：状态所有权和独立验证
- `failure-routing.md`：失败分层和重试
- `frontend-browser-verification-template.md`：前端浏览器验收
