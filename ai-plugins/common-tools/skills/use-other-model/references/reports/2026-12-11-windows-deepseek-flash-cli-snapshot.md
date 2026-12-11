# 2026-12-11 Windows 快照：同一 DeepSeek Flash 上的 Claude Code、pi、dsh

这是一次样本，不是启动规则。不要用它替换 `../dsh-pi-magpie-gate.md`，不要改方案 B 的默认模型，不要把这里的耗时写成「pi 永远更快」或「dsh 不能用」。

## 什么时候这份快照作废

下面任一成立，就不要再引用里面的快慢结论：

- Claude Code、pi、dsh 的版本和下面记录的不一样。
- 喜鹊目录里没有 `auto/deepseek-flash`，或这个 id 指向的渠道变了。
- 源站不再是 `https://magpie.ruan-cat.com`。
- 换了操作系统、Node 大版本，或样本数超过这一次。
- 另一次同提示词实验的排序和这里相反。

密钥没有写入本文件。

## 条件

- 日期：2026-12-11。机器：Windows 10，PowerShell 5.1，Node `v22.23.1`。
- 模型 id：`auto/deepseek-flash`。三条命令用同一个 id。目录里还有 `auto/deepseek-v4-flash`、`auto/deepseek-v4.1-flash` 等，这次没有测那些。
- 源站：`https://magpie.ruan-cat.com`，没有加 `/v1`。
- 提示词：`Reply with exactly two lines and no other text. Line 1 must be ok. Line 2 must be the sum of the integers from 1 through 17.`
- 正确答案：第一行 `ok`，第二行 `153`。
- 样本数：可比的一轮。不构成稳定排名。
- 版本：Claude Code `2.1.326`；pi `@mariozechner/pi-coding-agent` `0.73.1`（这次为实验临时全局安装，机器上原来没有 `pi`）；dsh `0.1.1-rc.2`（pnpm 全局 `dsh.cmd`）。
- 2026-12-08 的喜鹊验收是 Linux 上的 MiniMax Flash 和另一套版本（Claude Code `2.1.337`、pi `1.8.0`、dsh `0.2.2-rc.5`）。那次结论不覆盖这一次，这一次也不覆盖那次。

## 这次实际怎么启动

三条都用 `ProcessStartInfo`，`UseShellExecute=false`，`CreateNoWindow=true`，工作目录是临时目录。

- Claude Code：`--setting-sources local --permission-mode bypassPermissions --output-format json --bare --model auto/deepseek-flash`。四个 `ANTHROPIC_*MODEL` 都是同一个 id。
- pi：直接跑该版本的 `cli.js`。`--provider xique --model auto/deepseek-flash --no-tools --no-session --no-skills --no-extensions -p`。`models.json` 的 `apiKey` 写环境变量名 `MAGPIE_KEY`（`0.73.1` 的文档如此）。`baseUrl` 不带 `/v1`。
- dsh：`--profile headless --patch <临时补丁>`。这个 `0.1.1-rc.2` 的 `dsh --profile headless --help` 没有 `--approval-policy`，所以没有传。补丁里的 `apiKeyEnv` 是 `MAGPIE_KEY`，`baseURL` 不带 `/v1`。

## 可比一轮的结果

| CLI                   |    墙钟 | 退出码 | 回答         |
| --------------------- | ------: | -----: | ------------ |
| pi `0.73.1`           | 3547 ms |      0 | `ok` / `153` |
| Claude Code `2.1.326` | 3769 ms |      0 | `ok` / `153` |
| dsh `0.1.1-rc.2`      | 4384 ms |      0 | `ok` / `153` |

Claude Code 的 JSON：`is_error` 为 false，`modelUsage` 含 `auto/deepseek-flash`，`duration_ms` 2532，`duration_api_ms` 955，`cache_read_input_tokens` 1152。stderr 只有 `unrecognized_model`，按现有硬门单独出现不算失败。因为前面同一模型已经打过缓存，这 955 ms 不是冷启动 API 时间。

质量在这一道题上打平。墙钟 pi 比 Claude Code 快约 0.2 秒，比 dsh 快约 0.8 秒。一轮样本不能据此改默认启动路径。

## 作废的两轮，不要拿来排名

1. `Start-Process -ArgumentList` 把 Claude Code 的提示词拆成了第一个词 `Reply`。那次墙钟 4232 ms，模型回复的是「没有任务」。这是 Windows PowerShell 5.1 传参问题，不是模型答错。
2. `Start-Process` 重定向 `pi.cmd` 时，stdout/stderr 都是 0 字节，墙钟 58136 ms，退出码 0。输出没有进文件。后来改成直接启动 `node cli.js` 才收到 `ok` / `5050`（另一道 1 到 100 的题，墙钟 3296 ms）。

同一道 1 到 100 的题，dsh 墙钟 4653 ms，回答 `ok` / `5050`。那一轮 Claude Code 已经吃到缓存，不能和 dsh 的冷启动比。
