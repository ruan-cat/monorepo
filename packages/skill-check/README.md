# @ruan-cat/skill-check

这是 monorepo 内部的私有工作区包，使用 Node.js 24.24.0+ 只读检查技能和题集。`private: true` 防止 npm 发布。保留版本号用于识别检查规则与生成物，不为此包创建发包 Changeset 或配置 npm OIDC。

## 两个使用入口

- [中央工作流](../../.github/workflows/skill-check.yml) 检出 monorepo，执行 `pnpm install --frozen-lockfile`。根清单的 `workspace:^` 将包链接到本目录，第三方依赖照常从缓存或 registry 获取。构建与测试通过后，工作流使用根工作区安装的 `vite-plus`，用 `node --import vite-plus/register packages/skill-check/src/central.ts` 加上 `public` 或 `private` 参数，直接运行检出的源码，不依赖全局 tsx。
- [Creator](../../ai-plugins/common-tools/skills/ruancat-skill-creator/SKILL.md) 随技能分发内联运行依赖的 [独立脚本](../../ai-plugins/common-tools/skills/ruancat-skill-creator/scripts/skill-check.mjs)。从已安装的 Creator 目录执行 `node scripts/skill-check.mjs <目标仓库或技能目录> --json`。业务仓无需安装本包、复制脚本或新增工作流。

修改检查逻辑后，在 monorepo 根执行 `pnpm --filter @ruan-cat/skill-check run creator:bundle`，再用 `pnpm --filter @ruan-cat/skill-check run creator:check` 检查生成物。普通构建只生成包内的 `dist/`。

## 本地检查

生成 Creator 独立脚本时，Rolldown 关闭模块路径注释，依赖名称、版本和许可仍保留在文件头。普通 pnpm 和 Worktree 全局虚拟存储应生成相同字节。发现差异时检查打包器输出，不手改分发副本或放宽字节比较。

在 monorepo 根目录运行以下命令。业务仓的维护者使用上面的 Creator 入口即可。

```sh
pnpm --filter @ruan-cat/skill-check run build
node packages/skill-check/dist/cli.js . --json
node packages/skill-check/dist/cli.js .agents/skills/package-linter --base HEAD
```

在完整仓库内开发源码时，使用 Node.js 24.24.0，pnpm 版本以仓库根 `package.json` 的 `packageManager` 为准。安装工作区依赖后，可从仓库根目录运行本地 vpx，无需先生成 dist。

```sh
pnpm exec vpx packages/skill-check/src/cli.ts --help
pnpm exec vpx packages/skill-check/src/cli.ts "./path/to/skill" --json
```

其中第二条路径应替换为需要检查的技能目录。上述 vpx 与中央工作流预加载均为本仓库的开发/执行入口；已构建的内部 `dist/cli.js` 和 Creator 随技能分发的独立脚本仍可按原方式运行。Creator 消费者无需安装 vite-plus 或 tsx。

构建后也可以在已声明 workspace 依赖的模块中调用 API。

```js
import { checkSkills } from "@ruan-cat/skill-check";
const report = await checkSkills({ root: ".", base: "HEAD" });
console.log(report.history, report.findings);
```

默认对照目标仓 HEAD 与当前文件（含未跟踪技能）。批量发现 `.agents/skills/*` 和 `ai-plugins/*/skills/*`，按 Git 边界、模板和 skills 锁记录识别归属。单款可直接传目录。无 Git 或首个提交前仅验结构。返回 0 表示静态检查没有硬错误，1 表示结构或历史违规，2 表示执行或明确要求的对照不完整。2 优先。复核项（如版本缺失、描述变化）本身不导致失败。静态结果始终标注 `behavior=not_run`。

## 跨技能依赖与改名

在 monorepo 根完成上面的构建后，先查整仓，再对照单款结果。提供方已提交改名时，将 `HEAD` 换成改名前的提交。

```sh
node packages/skill-check/dist/cli.js . --distribution --base HEAD --json
node packages/skill-check/dist/cli.js ai-plugins/common-tools/skills/install-skills --base HEAD --json
pnpm --filter @ruan-cat/skill-check exec vitest run tests/dependency-pilot.test.ts tests/installation-contract.test.ts
lychee --offline --include-fragments=anchor-only ai-plugins/common-tools/skills/init-ai-md/SKILL.md ai-plugins/common-tools/skills/install-skills/SKILL.md ai-plugins/common-tools/skills/release-ai-plugins/SKILL.md
```

- **查调用方。** `impacts[].sources` 标明触发复查的基线或当前引用。沿两版依赖关系追到未编辑的间接调用方，再看 `findings` 里的来源路径、行号、目标和原因。只有当前引用决定断链是否仍在。例如 `init-ai-md/scripts/optional-clients.mjs` 改名后，若 `install-skills/scripts/connect-client.mjs` 仍导入旧路径，会报 `missing-module`。试点测试在内存中同时验证漏改和修正两种结果。
- **确认范围。** `metadata.dependencies` 以空白分隔必需技能名和外部 URL，支持折叠字符串。在本仓根目录显式加 `--distribution`（API 为 `distribution: true`），从 `ai-plugins/{common-tools,dev-skills,low-frequency-skill}/skills` 枚举直接子目录。每个根须有可检查项，项目局部同名项不能补位。检查通过返回 0，明确断链、重复名称或残留附件缺入口返回 1，缺根、读取不全、基线不可用或与单款选项冲突返回 2。中央仅对核实的 `ruan-cat/monorepo` 启用，公开检查点使用 `<版本>-distribution-v1` 触发一次同树复核。工作区和历史各自读取对应的入口。任一版本仍含 `ai-plugins/skill-registry.json` 时继续核对该版本的登记，损坏或漏登返回 2。正式范围允许退出清单，普通仓的基线清单消失仍提示复核。单款不读相邻技能，缺少清单的普通仓或局部技能无法确认外部安装时也只提示复核。可选说明和 Markdown 互链不建立必需依赖。上面的 Lychee 命令只检查三个入口的本地链接和锚点，不验证外部 URL。
- **验证接口。** 静态检查解析 `scripts/` 和 `src/` 下 JS/MJS 的相对导入、再导出和字符串字面量动态导入。动态表达式或无法解析的脚本需人工复核。路径拼接依靠声明追到调用方，例如 `install-skills` 和 `release-ai-plugins` 都会调用 `init-ai-md/scripts/sync-instructions.mjs`。安装契约测试在隔离的同级目录核对 `optionalClients` 命名导出、`--check` 与 `--sync` 参数及退出码，不执行真实安装、发布或客户端同步。静态检查通过后仍需独立验证这些接口。

## 维护旧题

执行题存于 `evals/evals.json` 的 evals 数组，触发题存于 `evals/triggers.json` 的 cases 数组。旧题默认有效。保留原字段、顺序及附件，末尾追加新题。需求调整时只给旧题补充如 `"lifecycle":{"status":"superseded","superseded_by":12,"reason":"默认改为只读"}` 的信息。替代编号必须同类型、同题集且指向更后的题目。下线时用 `retired` 和 reason，不带替代编号。核对业务依据和剩余有效正反例，旧工具有冲突时保留门禁并人工复核。

## 中央巡检

GitHub REST 剩余额度低于或等于快照文件数加 100 时，公开仓文件优先经 UnJS [UNGH](https://github.com/unjs/ungh) 按固定提交读取。仅接受指向同仓同提交同文件的 GitHub Raw 跳转，校验长度与 Git blob SHA。失败后本轮回退 GitHub REST。UNGH 不接收凭据和私有仓路径。仓库发现、可见性、分支、提交历史与文件树仍以 GitHub API 为准，额度已耗尽时需等待重置或使用认证请求。

离线抽测禁止命令和联网，附件仅能按给定路径读取。旧检查点中仍有效的失败题优先补测一次。点名仓库首次补测旧失败时只派发优先题，其他题仍在队列中。删除或改名待复核时保留静态基线，允许当前合规技能继续抽测。新增技能若包含与消失技能失败题完全相同的执行题和附件，仅继承复测优先级，不继承评测结论。

本人维护的技能按完整规则检查。锁文件与内容哈希一致的安装副本沿用已有豁免。公开 Fork 只有在被检提交属于直接上游默认分支历史时，才将 YAML 头、技能名称和描述格式错误降为复核，并取消该仓模型队列。其他错误仍按原规则处理。分叉后即使只改了其他文件，也按严格规则检查。上游查询出错时保留严格检查并暂停该轮模型外发。私有仓和本地 CLI 不使用这项豁免。

运行摘要对比相邻检查点中的未解决样本和待测队列，按样本标识统计新增和移出。移出也可能由题目过期或归属变化引起，不能据此认定已修复。工具拦截按涉及的题数分类，同一题可涉及多类工具。

定时运行完成后，静态错误、本轮模型失败和历史未解决样本合并为每个步骤一条警告。绿色仅表示巡检执行完成。到 Actions 运行摘要查看公开仓库 ID、静态错误码和未解决样本数，按 ID 在日志中查找抽测信号。私有仓只显示计数。手动运行保留严格判定，有上述发现返回 1。两种入口遇到检查不完整均返回 2，构建、测试、检查点读写等执行故障仍会令任务失败。模型预算用尽等延期项单列在 pending 中。本地 CLI 退出规则不变。

可信默认分支上的 skill-check.yml 每周一、三、五 03:17（北京时间）合并扫描，也可手动补测。手动点名仅限已发现公开仓。目标分支依次为 dev、main、默认分支，权限错误不回退。公开仓自动分页，使用本工作流最近的可信公开检查点。丢失、分支切换或历史改写时重新检查当前结构并标注历史缺口。

如需私有静态检查，在受保护的中央配置中提供 `PRIVATE_ALLOWLIST`（如 `{"example-private":null}`，值也可为基线提交 SHA）和仅限所列仓库的只读 `PRIVATE_READ_TOKEN`。未提供名单则忽略，名单本身不授权。私有步骤只返回计数，绝不进入公开检查点或常规模型队列。静态失败和覆盖不完整会在中央任务中显示，业务仓不会被回写。

## 模型及恢复

中央巡检单次请求的输出上限为 4096 token，单轮总预算仍为 200 万 token。输出截断和上下文超限分别显示为 `output-limit` 和 `context-limit`。公开日志的 `judgeVerdict` 表示裁判原始结论，`gaps` 表示未获证据支持或裁判标为缺口的标准编号（从 0 开始）。裁判说通过但引用无法核实时仍需复核。

喜鹊密钥仅限可信评测步骤的 Actions Secret `MAGPIE_API_KEY`。变量 `SKILL_CHECK_MODEL` 指定主模型，依次使用 `SKILL_CHECK_FALLBACK_MODEL` 与 `SKILL_CHECK_FALLBACK_MODEL_2`，语义裁判独立使用 `SKILL_CHECK_JUDGE_MODEL`。候选必须仍在目录中并经过实际调用核验。仅外发必要且允许的输入。私有例外只支持经独立授权的脱敏固定副本，按每次调用的模型、用途、衍生材料核对；中央例行任务不会自动使用它。

单轮默认 20 款技能、300 次请求、并发 2、45 分钟、单次 90 秒。请求预算计入重试和裁判；额度、超时、鉴权与无配置只会令模型部分延期。未完成题下轮优先，撤权则取消。每月轮换抽查。模拟候选、工具尝试和裁判证据不代表客户端实际加载或生产操作成功。真实评测需明确许可和预算，离线测试不请求模型。

抽测沿用公平轮换取出本轮题目后，按每批最多 2 题、真实并发至多 2 路执行，并继续使用同一轮共享预算。组批时不同仓库优先，空位可由同一仓库的待测题补上，因此只有一个待测仓库且题目足够时也可达到并发 2。同一仓库的检查点写回按完成顺序串行合并，避免互相覆盖；单题内部的作答、工具回合、对照和裁判仍逐步进行。`verifyVisibility` 先确认仓库仍在已验证公开集合中；派发前若需等待渠道冷却，冷却结束后重新检查授权，可见性撤销后不再为该仓发出后续请求。模型渠道返回 429 时遵守 Retry-After 的秒数或 HTTP 日期，并把冷却共享给备用模型和后续请求，包括该模型最后一次重试；多次 429 的冷却按较晚结束时间合并，不串联累加。Retry-After 超过剩余预算时暂停本轮渠道，未完成题留在 pending。退避次数保持现有上限。预算不足、超时或渠道暂停时未完成题留在 pending。鉴权失败和永久额度不足会暂停本轮后续模型请求。主备模型与独立裁判保持原配置，不扩大预算。

剩余边界：冷却开始前已经发出的请求不会被撤回；缺少 Retry-After 时使用现有指数退避；离线测试里的模拟等待可以立即返回，不代表线上真实休眠时长；同一波次里已经通过可见性检查的请求不会被中途撤回。

停用中央工作流即可停止巡检。重启后查看最近成功时间及检查点，必要时手动补测。长时间不活跃的公开仓可能停用定时任务，调度也可能延迟。回退 Creator 时使用原已核实版本，保留项目原有检查。
