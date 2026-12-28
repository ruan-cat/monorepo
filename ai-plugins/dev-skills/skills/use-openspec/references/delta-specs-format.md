# Delta Specs 格式规范

Delta specs 只列变化的需求。修改已有需求时写出修改后的完整正文和所有保留场景。

## 完整格式示例

```markdown
## ADDED Requirements

### Requirement: 新功能名称

系统 MUST 提供 [功能描述]。

#### Scenario: 场景名称

- **WHEN** 前置条件
- **THEN** 预期结果
- **AND** 额外条件

## MODIFIED Requirements

### Requirement: 修改的功能

覆盖验收 MUST 在漏扫未获排除的受管文档时判定失败。

#### Scenario: 漏扫一份文档

- **WHEN** 一份未获排除的受管文档未出现在扫描结果中
- **THEN** 即使扫描命令成功，覆盖验收仍失败

## REMOVED Requirements

### Requirement: 废弃的功能

- **Reason**: 废弃原因
- **Migration**: 迁移路径

## RENAMED Requirements

- FROM: `### Requirement: 旧名称`
- TO: `### Requirement: 新名称`
```

## 格式要求

1. Delta 分区使用英文标题（ADDED / MODIFIED / REMOVED / RENAMED）
2. 新增和修改的需求必须包含 MUST / SHALL / SHOULD 关键词
3. 场景使用英文 Gherkin 关键字（GIVEN / WHEN / THEN / AND）
4. 每个新增或修改的 Requirement 至少包含一个 Scenario
5. REMOVED 必须提供 Reason 和 Migration（说明迁移路径，避免破坏性变更没有退路）

## 选择性合并

以当前正式规格为底稿，逐项应用已验证的长期变化。只列入某个文件路径仍会带入其中的临时场景，混合文件须按条目定向编辑正式规格，再对照预期逐项验差异。不要把增量分区标题复制进去。

- ADDED 只补缺少的长期要求。MODIFIED 合入已确认的变化，保留未受影响的正文和场景。略去临时条款不代表撤销同名的现有要求。
- REMOVED 和 RENAMED 对照原契约和验证证据确认撤销或改名，不能因旧行为不再成立而漏掉操作。改名保留原正文和场景，核对新旧名称。删除最后一条需求须满足官方能力退役条件。目标不明、名称冲突或不满足退役条件时停止相关写入。

## 动态任务与 Specs 同步规则

执行中动态补全任务时，先判断新增任务是否改变 OpenSpec 已描述的行为、技术路线或目标边界。

1. 动态任务若新增或改变用户可观察行为，必须同步更新当前 change 内的 `specs/**/spec.md`。写入正式规格前另按主入口判断留存。
2. 动态任务若改变技术路线、架构决策或实现约束，必须同步更新 `design.md`。
3. 动态任务若只补齐执行遗漏，且不改变用户可观察行为或技术路线，可以只更新 `tasks.md`。
4. 同步 `specs/**` 或 `design.md` 后，必须运行 `openspec validate <change-name> --strict`。
