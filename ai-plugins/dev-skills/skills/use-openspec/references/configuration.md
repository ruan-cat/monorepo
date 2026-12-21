# 项目配置与自定义 Schema

## 项目配置文件 config.yaml

`openspec/config.yaml` 是项目级配置。`openspec init` 会生成它。当前最小可用内容是 `schema` 和 `context`。

```yaml
schema: spec-driven

context: |
  语言要求：OpenSpec 工件使用简体中文。

rules:
  tasks:
    - 每条任务写成 [操作类型] 路径 - 具体改动
    - 任务达到 5 条时先列 1 到 3 条试点

operations:
  apply:
    guidance:
      - 完成一条任务前先跑该任务写明的验证

lifecycle:
  actions:
    commit-archived-change:
      title: 归档后提交这次 change
      instructions: |
        目录已经进入 openspec/changes/archive/ 之后再提交。
        只暂存这次归档和同步过的 specs。无关改动不要放进同一次提交。
  triggers:
    - on: change.archive.completed
      action: commit-archived-change
      mode: suggest
```

各字段的分工：

| 字段         | 管什么                                        |
| ------------ | --------------------------------------------- |
| `schema`     | 用哪套规划工件                                |
| `context`    | 创建工件、apply、archive 时都会看到的项目事实 |
| `rules`      | 某一个工件怎么写                              |
| `operations` | apply 和 archive 怎么做                       |
| `lifecycle`  | 创建、实现、归档检查点上的额外动作            |

`change.archive.before` 发生在目录移入 archive 之前。归档完成后再提交，用 `change.archive.completed`。这些动作是给 agent 的说明。直接跑 `openspec archive` 不会执行它们。

## Schema 名字怎么选

1. 这个 change 自己的 `.openspec.yaml`
2. 项目 `openspec/config.yaml` 的 `schema`
3. 默认 `spec-driven`

## Schema 文件放在哪

同名时，越靠前的位置越优先：

1. 项目 `openspec/schemas/`，随仓库提交
2. 本机 `%LOCALAPPDATA%\openspec\schemas`
3. OpenSpec 包里的内置 schema

团队共用的规划模板放在项目目录。只给自己用的放在本机目录。`openspec update` 不刷新 `openspec/schemas/`。

## 自定义 Schema

默认四份规划工件是 `proposal`、`specs`、`design`、`tasks`。要改这组文件的种类、名字或顺序时，再 fork。

```bash
openspec schema fork spec-driven my-workflow
openspec schema validate my-workflow
```

然后把 `openspec/config.yaml` 的 `schema` 指到 `my-workflow`。已创建的 change 仍用它诞生时的 schema。

执行过程中的 `agent-progress.md` 和 `agent-findings.md` 不是规划工件，不要加进 schema。

## 验证

```bash
openspec validate <name> --strict
openspec status --change <name> --json
openspec schemas
```

完成的 change 存放在 `openspec/changes/archive/YY-MMDD-<name>/`。官方归档命令若生成长日期目录，先核对实际落点和目标冲突，再将日期前缀缩为两位年份和四位月日（如 `2026-1-5` 转为 `26-0105`），同步引用并复查归档内容。目标已存在时停止，不合并目录。
