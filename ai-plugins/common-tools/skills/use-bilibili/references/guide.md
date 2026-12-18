# 取证指南

## 采集和复用

保留输入原链及 BV 大小写。先检查已有材料。若已有 chunks，核对来源、分 P、状态和警告后直接读。只有原始 metadata.json 和 subtitle.json 时，复制到空的任务目录，运行 `node scripts/read.mjs --replay "<该目录绝对路径>"`，不联网。输出目录已有 chunks 时不覆盖。每块至多 6000 个 UTF-16 单元，按原始秒数定位。短片直接读完。长片每块只留观点、证据、疑问和时间，核对块数后合并。只查局部可按词定位上下文并说明范围。完整转写保留所有段和原 JSON，不以提要替代。

在线命令顺序采集 metadata、subtitle，官方字幕缺失时可能自动调用已就绪的本机 ASR。原始 stdout 分文件留存，stderr 单独处理。退出 0 仍检查 success、outcome、acquisition.status、apiCode 和 retryable。失败保留诊断 JSON，不盲重试。selection_required 看 pageChoices，让用户选 P 后用 ?p=N 分目录取证。404 不能写该片结论，另找候选用 search-videos 或 related-videos。412 或空结果不足以证明不存在。不要用 tool 名后接 --help，参数看 [工具表](research.md)。Windows 使用本机绝对路径。

## 补证

- 评论选项只取一页，读 comments.json 的 collection.sampled，保留 ID，区分置顶、样本量 totalReturned 与总量 totalReported。complete=false 不代表全量。按 [评论](tools/comments.md) 传 collection.nextCursor，重复或缺失就停。comment-replies 不传 --compact，-352 说明楼中楼因风控未取得。简介空只说明字段为空，配套地址另查置顶。仅用已有环境变量 BILIBILI_COOKIE 或 SESSDATA，不读浏览器、不展示或保存 Cookie，不发评论。
- 需要 PPT、演示或剪辑证据时先运行 `node scripts/cli.mjs doctor --json`，再按 [关键帧](tools/frames.md) 采样。没有画面就声明。用户要观众反馈时按需结合 [弹幕](tools/danmaku.md)。
- 无官方字幕且本地转写失败，运行 `node scripts/cli.mjs doctor --capability asr --json`。已 ok 不重装，检查接口或音频。缺环境运行 `node scripts/cli.mjs setup asr --plan`，仅缺媒体工具用 media 替换 asr。说明计划、磁盘成本（ASR 约 2.5 GB，以实测为准），获明确同意才将 --plan 换成 --apply。Windows 可用 uv 的 Python 3.12，ffmpeg 可能需另装。复查 doctor，仍未就绪保留诊断并停。复用用户数据目录 bilibili-video-analysis 中的 venv 和模型，不放入仓库。不接 BiliSum、BibiGPT 或另一套 LLM Key。

## 笔记

遵循目标项目约定，否则用 docs/bilibili/YYYY-MM-DD-BV 号/（当天，多 P 分子目录），保存 metadata.json、subtitle.json 和 note.md。已有笔记先读再合并，更新 docs/bilibili/index.md 的标题、BV、日期与相对链接。分块和媒体留在临时目录。只回复不写项目文件。

默认简体中文。记录视频元数据与原链、核心结论、知识结构、重要概念和原理、方法和例子、重要时间戳、事实核验与限制、学习收获、实践清单、外部资料。缺字段写「未取得」。时间只取字幕、弹幕或关键帧，缺失写「字幕未给出该时间」。official_ai 和 asr 的专名对照标题、tags 和评论，保留原文。分开作者表达、观众反馈、模型推断。影响结论的技术、科学、金融和时效性说法标明已核验来源链接、作者观点或尚未核验。交付 BV、相对路径、关键收获和缺口。

## 维护来源

由 ruan-cat/common 两个项目技能合并，内置 [flan89/bilibili-video-analysis](https://github.com/flan89/bilibili-video-analysis) MIT 2.0.1（common 修订 44e207bb，含登录变量支持，见 [许可](../LICENSE)）。VERSION 标记上游，入口版本独立。更新时从可信发布包核对 CLI、runtime/python 和工具资料，保留本地修改，将 dist 路径同步为 scripts（含 setupHint）。不另装同名或上游技能。缺件时恢复完整 use-bilibili，源码归档不能替代构建后的 CLI。
