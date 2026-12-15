# 设计/剖析：post-commit 钩子与 git worktree 协同静默覆盖事故（2026-11-30）

> 本文是事故档案的核心。目标读者：接手做进一步加固的**独立 agent**。要求：读完本文即能
> 不依赖口述、独立讲清事故的根因、触发链、检测信号与遗留缺口。

## 0. 2026-12-02 本仓库复核（覆盖下文里已过时的「已修复」结论）

下文第 4–5 节把 `39c0c4b` / `2be8934` 写成已经落地的修复，并把 worktree 失败写成
`ENOTDIR: mkdir '.git/hooks'`。在**本仓库**复核后，这两条都不成立：

| 主张                                                   | 本仓库证据                                                                                                                                                                            | 结论                                                                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `39c0c4b`、`2be8934` 已修复钩子并写入 `AGENTS.md` 红线 | `git cat-file -t 39c0c4b` 与 `2be8934` 都是 `fatal: Not a valid object name`                                                                                                          | 那两笔提交不在本仓库。设计里的 `SmallAliceWeb` 路径不能当成这里的交付证据                                 |
| 主仓钩子已是 `ignore-cr-at-eol`                        | `.git/hooks/post-commit` 与根 `simple-git-hooks.mjs` 仍是无条件 `git restore --worktree`，来源提交 `eb40d290`                                                                         | 覆盖未暂存改动的钩子**现在还在生效**                                                                      |
| worktree 里 `simple-git-hooks` 会 `ENOTDIR` 然后失败   | 本机 `simple-git-hooks@2.14.0`（`pnpm-lock.yaml`）读取 `.git` 指针和 `commondir`，安装写到公共 git 目录。临时仓库实验：worktree 安装后共享钩子从 `MAIN_MARKER` 变成 `WORKTREE_MARKER` | 当前库不会失败关闭。linked worktree 执行 `prepare` / 库的 postinstall，会改写**所有** worktree 共用的钩子 |

`git restore --worktree` 只改**当前**工作区，不会直接写进另一个 worktree 的文件。大规模 worktree 的故障是两段叠加：提交后的无条件 restore 清掉本工作区里同一文件的未暂存内容；后安装的 worktree 再把这份危险钩子写进共享 `hooks`。Linux 云环境如果只有 bare 仓库加 worktree、没有主工作区，每个环境 `pnpm install` 都会成为「最后一次安装覆盖全部钩子」。

本变更因此要改本仓库钩子、安装入口和 `init-prettier-git-hooks` 模板。模板里被注释掉的无条件 `git restore` 仍被写成「数据安全」，这是返风险：下次有人取消注释，或 `init-prettier:keep` 原样保留这条命令，事故会再装回去。

补证：在 `core.autocrlf=false` 且 `eol=lf` 的临时仓库里，工作区是 `next\r\n`、index blob 是 `next\n` 时，`git diff --ignore-cr-at-eol --quiet` 退出码为 0，但 `git restore --worktree` 和 `git checkout-index -f` 都不改盘上的 CRLF。删掉文件后再 checkout 才写出 LF。所以安全修复不是再调 restore，而是只在行尾判断通过后把 index blob 写回，并 `git update-index --refresh` 清掉因此产生的假脏。

## 1. 事故一句话

旧的 `post-commit` 钩子在**每次提交后**对 `HEAD~1..HEAD` 全部 ACMR（新增/复制/修改/改名）
文件执行**无条件** `git restore --worktree -- <file>`，把「提交涉及的文件」的工作区版本**强制
回退到 HEAD**，从而**静默覆盖并丢失另一会话/worktree 中这些文件的未提交真实修改**；其
`2>/dev/null || true` 又吞掉一切输出，受害者毫无察觉，最终被误判为「并行会话顶掉了修改」。

## 2. 钩子机制缺陷（根因）

### 2.1 旧钩子的危险语义

旧配置（`simple-git-hooks.mjs` 的 `post-commit` 字段）实际生成的钩子体是：

```bash
git diff HEAD~1..HEAD --diff-filter=ACMR --name-only -z 2>/dev/null | xargs -0 git restore --worktree -- 2>/dev/null || true
```

逐段拆解其三个致命点：

|      危险点      |                                       机制                                        |                   后果                   |
| :--------------: | :-------------------------------------------------------------------------------: | :--------------------------------------: |
|  无条件 restore  | `xargs -0 git restore --worktree --` 对**每个** ACMR 文件把 index 内容写回工作区  |   工作区里该文件的**未提交改动被覆盖**   |
| 作用于已提交文件 | `HEAD~1..HEAD` 取的是**本次提交本身**改动的文件，与「工作区是否还有别的改动」无关 | 不区分「提交后干净」与「仍带未提交改动」 |
|     静默吞错     |                           尾部 `2>/dev/null \|\| true`                            |   restore 失败/冲突也无输出，无法察觉    |

### 2.2 触发链（事故如何发生）

1. 会话 A 在某文件（如 `AGENTS.md`）做了**未提交**的真实修改。
2. 会话 B（或同一仓库的 worktree）对**包含同一文件**的一批改动执行了 `git commit`。
3. 提交成功后钩子触发：`HEAD~1..HEAD` 列出该文件 → `git restore --worktree` 用 index（HEAD）覆盖工作区。
4. 会话 A 的未提交修改被**无声抹掉**，工作区回到 HEAD 版本。

「并行会话顶掉修改」只是表象；真正的执行者是**提交后钩子**，哪怕只有一个会话，只要提交涉及
某文件、而工作区该文件另有未提交改动，也会被覆盖。

### 2.3 EOL 幽灵才是该钩子**本应**解决的正当场景

Windows 上 AI 编辑器常把文件写成 CRLF，而 `.gitattributes` 规定 `* text=auto eol=lf`（index 存 LF）。
于是出现「工作区内容与 HEAD 实质一致、唯一差异是行尾 CRLF vs LF」的**幽灵 git modified**。
旧钩子本意是提交后把这种幽灵文件 restore 回 LF 清掉假脏；但它**没有先区分幽灵与真实改动**，
把两类一并 restore，酿成覆盖事故。正确判据：

- `git diff --ignore-cr-at-eol --quiet -- <file>` 退出码 **0** → 内容实质一致（仅行尾差异）= **幽灵**，可安全 restore。
- 退出码 **1** → 存在真实内容差异 = **绝不 restore**。

## 3. git worktree 的配置冲突（事故放大器）

### 3.1 worktree 的 `.git` 是**指针文件**不是目录

`git worktree add` 出的工作区，其根目录 `.git` 是一个**纯文本指针文件**（内容形如
`gitdir: D:/code/ruan-cat/SmallAliceWeb/.git/worktrees/<name>`），不是真正的 `.git` 目录。

后果：`npx simple-git-hooks` 在 worktree 里执行时试图 `mkdir .git/hooks`，因 `.git` 是文件而
报 **`ENOTDIR: not a directory, mkdir '.git\hooks'`**——**无法**在 worktree 里重新生成钩子。

### 3.2 钩子物理归属与「配置冲突」本质

所有 worktree 的钩子**物理上只存于主仓库** `D:\code\ruan-cat\SmallAliceWeb\.git\hooks`，被全部
worktree 共享。所谓「worktree 与钩子配置冲突」指的是这组错位：

|           错位           |                                         表现                                         |                            风险                             |
| :----------------------: | :----------------------------------------------------------------------------------: | :---------------------------------------------------------: |
| 配置在源文件、执行在主仓 |  `simple-git-hooks.mjs` 在 worktree 里改了，但 worktree 无法 regenerate（ENOTDIR）   |               改了配置却没生效，误以为已生效                |
|         时序错位         | 在 worktree 改了 `simple-git-hooks.mjs`，若在**合并回主工作区之前**于主仓 regenerate | 会把**旧的危险钩子**再次写入 `.git/hooks/*`，覆盖已修复版本 |
|        共享副作用        |         主仓钩子对所有 worktree 生效，一处修复惠及全部，但一处回退也殃及全部         |           单点 regenerate 失误影响所有并行工作区            |

**本事故的对应处理**：在 worktree 改 `simple-git-hooks.mjs` 后**不**当场 regenerate（ENOTDIR 也
regenerate 不了），而是合并回主工作区、主工作区 `simple-git-hooks.mjs` 含新内容**之后**，才在主
工作区跑一次 `npx simple-git-hooks`，让 `.git/hooks/post-commit` 真正写入新「只还原幽灵」逻辑。
这已在交付时验证（`ignore-cr-at-eol` 与 `skip(含未提交改动)` 各命中 1 次）。

## 4. 事故时间线与证据链

### 4.1 时间线

| 时间（2026-11-30） |                                                                          事件                                                                          |
| :----------------: | :----------------------------------------------------------------------------------------------------------------------------------------------------: |
|      事故暴露      |                             发现「并行会话/worktree 中未提交的 workflow 修复被静默覆盖」，复盘定位为 post-commit 钩子所为                              |
|      即时修复      | worktree `fix/rag-sync-hardening` 上完成 4 笔提交：`39c0c4b` 钩子修复、`2be8934` AGENTS.md 红线、`251f7af` workflow 注释、`c689eab` provider- 钥匙断言 |
|      合并交付      |                                 rebase 到 origin/dev（零交集）→ ff-merge 进 dev（`a6794a1..c689eab`）→ 推 `origin/dev`                                 |
|      钩子生效      |                               主工作区 `npx simple-git-hooks` 重新生成，`.git/hooks/post-commit` 写入新逻辑并 grep 验证                                |
|        清理        |                                          删除 worktree 与本地分支 `fix/rag-sync-hardening`，终验主工作区干净                                           |

### 4.2 证据链（可复核）

|       证据       |                                           位置 / 命令                                           |                          结论                          |
| :--------------: | :---------------------------------------------------------------------------------------------: | :----------------------------------------------------: |
|   旧钩子危险行   |            合并前 `.git/hooks/post-commit` 曾含 `xargs -0 git restore --worktree --`            |                  无条件 restore 实锤                   |
|   新钩子已生效   | 主仓 `.git/hooks/post-commit`，`grep -c 'ignore-cr-at-eol'`=1、`grep -c 'skip(含未提交改动)'`=1 |                 「只还原幽灵」逻辑写入                 |
|      源配置      |                           根 `simple-git-hooks.mjs`（提交 `39c0c4b`）                           | post-commit 用 `-I{} sh -c` 先 diff 判退出码再 restore |
|     红线警示     |            根 `AGENTS.md`「git 钩子行为红线（2026-11-30 起生效）」（提交 `2be8934`）            |                 4 条规则固化到项目指令                 |
|   幽灵判定演示   |      合并时主工作区脏 `AGENTS.md` 与合并结果 blob 逐字节相同（`IDENTICAL_BYTES`，569 行）       |            EOL 幽灵真实存在且可安全 restore            |
| worktree ENOTDIR |                             在 worktree 内跑 `npx simple-git-hooks`                             |   报 `ENOTDIR: not a directory, mkdir '.git\hooks'`    |

## 5. 现行修复语义（已落地，仅供理解，不在本变更重做）

新钩子体（`39c0c4b`）：

```bash
git diff HEAD~1..HEAD --diff-filter=ACMR --name-only -z 2>/dev/null \
  | xargs -0 -I{} sh -c 'git diff --ignore-cr-at-eol --quiet -- "$1" 2>/dev/null \
      && git restore --worktree -- "$1" 2>/dev/null \
      || echo "[post-commit] skip(含未提交改动): $1"' _ {} 2>/dev/null || true
```

语义：对每个 ACMR 文件先 `git diff --ignore-cr-at-eol --quiet` 判定——

- 退出码 0（幽灵）→ `git restore --worktree` 写回 LF 清假脏。
- 退出码 1（真实改动）→ **绝不 restore**，打印 `[post-commit] skip(含未提交改动): <path>` 警告。

逃逸通道：需完全跳过钩子副作用时用 `SKIP_SIMPLE_GIT_HOOKS=1 git commit ...`。

## 6. 遗留缺口（交独立 agent 的加固方向）

> 即时修复只解决了「无条件 restore」本身；以下缺口**尚未**闭环，是 tasks.md 的任务来源。

| 编号 |              缺口              |                                  风险                                  |              建议方向（非契约）               |
| :--: | :----------------------------: | :--------------------------------------------------------------------: | :-------------------------------------------: |
|  G1  |    无自动化测试守护钩子语义    | 改 `simple-git-hooks.mjs` 后无人验证「真实改动不被 restore」，回归无声 |        为钩子逻辑加可执行测试/脚本断言        |
|  G2  |  worktree ENOTDIR 无显式拦截   |         在 worktree 跑 regenerate 报晦涩错误，使用者不知改主仓         |  在 simple-git-hooks.mjs 或文档给出显式提示   |
|  G3  | 「主仓 regenerate 时序」无守护 |              合并前在主仓 regenerate 会回写旧钩子覆盖修复              | 文档 + 校验脚本确认源配置与 `.git/hooks` 一致 |
|  G4  |       skip 警告易被淹没        |    `skip(含未提交改动)` 打印到 stdout，多人/自动化场景下可能被忽略     |     评估是否升级为更醒目的提示或日志落盘      |
|  G5  | 幽灵 restore 仍非原子、无备份  |            极端并发下 restore 与编辑器写入竞态仍可能丢数据             |        评估 restore 前快照/备份或加锁         |
|  G6  |         事故档案未归档         |                      本 change 完成验证前不应归档                      |   复盘完成后按 openspec-archive-change 归档   |

## 7. 非目标（Non-goals）

- 不改产品包代码，不改既有 spec（`skip_specs: true`）。第 0 节复核之后，钩子配置、安装入口和 `init-prettier-git-hooks` 属于本变更要改的范围。
- 不把 `39c0c4b` 当作本仓库已经落地的修复。钩子只收成「先判断行尾幽灵，再 restore」。
- 不处理与本次事故无关的其他钩子（pre-commit lint-staged、commit-msg commitlint）。
- 不新建第二份 simple-git-hooks 配置来源或并行工作流（遵循仓库配置基线）。
