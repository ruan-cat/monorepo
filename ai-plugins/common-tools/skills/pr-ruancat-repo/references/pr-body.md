# PR 正文核对

让维护者和接手的 Agent 仅凭正文就能复现问题、判断改动范围、接着验证。遵循目标仓库的 PR 模板和用户指定的语言。按改动风险取舍篇幅，简单改动也要说清实际检查了什么。

## 从证据写正文

1. 从本仓最终 diff 和可公开的 Issue、复现记录中提取触发输入、旧表现、预期结果及影响。解释修改了哪条路径、为何有效、哪些相邻场景仍未覆盖。假设和已证实的原因分开写。
2. 给出影响复现的环境、版本、前置条件、最小命令或操作步骤。做过对照时写明基线与候选版本、相同输入和各自结果。缺少基线就明确说明，不能把失败归为历史问题。复测修好后交代首次失败和最终结果。
3. 分清通过、失败、受阻、未运行和仍未知的范围。失败写明具体命令、用例或步骤和脱敏错误摘要。说明限制影响哪个判断、还需怎样复核。单测通过只证明该范围，不能代替全套、真实服务或其他平台。未跑的命令标作建议步骤。
4. 仅使用可公开的最小示例与链接。删去私人对话、内部地址、本机路径、身份信息、凭据及含敏感数据的日志。必要时用能复现同一行为的合成输入，注明与真实环境的差别。

## 核对发送的原文

英文每个自然段占一个物理行，段间留空行，让 GitHub 按视口折行。不要按固定列宽拆句，也不要用行尾双空格、反斜杠或 `<br>` 模拟排版。保留标题、列表层级、表格行、引用、代码块和命令中的必要换行，不对整篇做拼行替换。

批量创建时只共用各仓都成立的事实。逐仓核对 `prBody` 或最终选中的 `pr-body--<repo_safe>.md` / `pr-body.md`，包括格式化后的原始 Markdown。需要覆盖却缺稿、稿件空白或证据不符时停止该仓发送。脚本预览与语法检查只证明脚本相关行为。

只拟稿就交付文本。获准编辑已有 PR 时先读目标仓库、编号、最新 head 和原始正文，只改指定部分。写前重读，有并发变化先核对，冲突未解时保留草稿。新建或编辑后按同一仓库和编号回读原始正文，与发送稿逐段核对，允许行尾编码差异。回读失败或不一致时报告链接和差异，不擅自覆盖。

## 英文示例

以下是合成案例，实际使用时替换为本仓证据。

```markdown
## What changed

Opening a saved search with an empty filter used to hide every row. The parser now treats an empty filter as absent, so reopening the search returns the same rows as clearing the filter in the UI.

## Verification

- On Linux with Node 24, I ran `node --test test/filter.test.mjs` against the same two-row fixture on both revisions. With `?filter=`, the base returned zero rows and the patch returned both rows.
- The browser suite stopped at startup with `Chrome executable not found`. I could not verify the full navigation flow. With Chrome installed, open the saved URL and compare its rows with the results after clearing the filter.
```
