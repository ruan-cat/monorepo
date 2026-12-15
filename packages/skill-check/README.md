# @ruan-cat/skill-check

在 Node.js 22.14+ 上只读检查项目自有技能或一款技能。业务仓无需新增脚本、锁文件、工作流或包依赖。安装的 Creator 也携带同源独立 CLI。

## 本地检查

在目标仓执行已安装的命令，或从本包目录用 `node dist/cli.js` 代替 `skill-check`。

```sh
skill-check . --json
skill-check .agents/skills/example --base HEAD
```

```js
import { checkSkills } from "@ruan-cat/skill-check";
const report = await checkSkills({ root: ".", base: "HEAD" });
console.log(report.history, report.findings);
```

默认对照目标仓 HEAD 与当前文件（含未跟踪技能）。批量发现 `.agents/skills/*` 和 `ai-plugins/*/skills/*`，按 Git 边界、模板和 skills 锁记录识别归属。单款可直接传目录。无 Git 或首个提交前仅验结构。返回 0 表示静态检查没有硬错误，1 表示结构或历史违规，2 表示执行或明确要求的对照不完整。2 优先。复核项（如版本缺失、描述变化）本身不导致失败。静态结果始终标注 `behavior=not_run`。

## 维护旧题

执行题存于 `evals/evals.json` 的 evals 数组，触发题存于 `evals/triggers.json` 的 cases 数组。旧题默认有效。保留原字段、顺序及附件，末尾追加新题。需求调整时只给旧题补充如 `"lifecycle":{"status":"superseded","superseded_by":12,"reason":"默认改为只读"}` 的信息。替代编号必须同类型、同题集且指向更后的题目。下线时用 `retired` 和 reason，不带替代编号。核对业务依据和剩余有效正反例，旧工具有冲突时保留门禁并人工复核。

## 中央巡检

可信默认分支上的 skill-check.yml 每周一、三、五 03:17（北京时间）合并扫描，也可手动补测。手动点名仅限已发现公开仓。目标分支依次为 dev、main、默认分支，权限错误不回退。公开仓自动分页，使用本工作流最近的可信公开检查点。丢失、分支切换或历史改写时重新检查当前结构并标注历史缺口。

如需私有静态检查，在受保护的中央配置中提供 `PRIVATE_ALLOWLIST`（如 `{"example-private":null}`，值也可为基线提交 SHA）和仅限所列仓库的只读 `PRIVATE_READ_TOKEN`。未提供名单则忽略，名单本身不授权。私有步骤只返回计数，绝不进入公开检查点或常规模型队列。静态失败和覆盖不完整会在中央任务中显示，业务仓不会被回写。

## 模型及恢复

喜鹊密钥仅限可信评测步骤的 Actions Secret `MAGPIE_API_KEY`。变量 `SKILL_CHECK_MODEL` 指定主模型，依次使用 `SKILL_CHECK_FALLBACK_MODEL` 与 `SKILL_CHECK_FALLBACK_MODEL_2`，语义裁判独立使用 `SKILL_CHECK_JUDGE_MODEL`。候选必须仍在目录中并经过实际调用核验。仅外发必要且允许的输入。私有例外只支持经独立授权的脱敏固定副本，按每次调用的模型、用途、衍生材料核对；中央例行任务不会自动使用它。

单轮默认 20 款技能、300 次请求、并发 2、45 分钟、单次 90 秒。请求预算计入重试和裁判；额度、超时、鉴权与无配置只会令模型部分延期。未完成题下轮优先，撤权则取消。每月轮换抽查。模拟候选、工具尝试和裁判证据不代表客户端实际加载或生产操作成功。真实评测需明确许可和预算，离线测试不请求模型。

停用中央工作流即可停止巡检。重启后查看最近成功时间及检查点，必要时手动补测。长时间不活跃的公开仓可能停用定时任务，调度也可能延迟。回退 Creator 时使用原已核实版本，保留项目原有检查。
