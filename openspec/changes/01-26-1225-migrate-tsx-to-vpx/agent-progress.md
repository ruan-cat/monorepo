# 01-26-1225-migrate-tsx-to-vpx 交接快照

- 批次 `TC71-P1-B01-3cb273e8-r1`，输入及回退点 `3cb273e880e0d7912e84b42f0be3f131d1233ae7`。原始对照 `49f0422feee0b280e5e323aa2b440d1f26a1964d`。阶段 01 的 1.1、1.2 已提交独审，勾选待 A04 出具结论。
- 两处直接声明 vite-plus 1.12.0。六个 notifier 命令使用显式相对路径；测试仅注册一次加载器，逐项比较两套提交类型与 emoji 的顺序。旧 Map 比较接受项交换，候选按预期失败。
- Linux 上全新 28 项工作区运行 `pnpm install --frozen-lockfile` 退出 0，耗时 50.1 秒。当前锁 SHA-256 为 `4863fc55291b8122a86041fb3dca283ff01936b92802c8fb6a80ddcb4fc76104`。原有包记录和导入方的直接版本均保留，新增 90 个包记录，9 处原有引用的 peer 上下文随新依赖更新。
- 冻结检出内用干净 PATH 逐条运行六个包脚本的帮助，6/6 成功，输出与旧加载器对照逐字节相同。真实旧 tsx CLI 启动时 Unix socket 报 EPERM，旧帮助对照使用 `node --import tsx`。候选与旧加载器的中文参数、空参数、cwd、环境值、别名、错误行及退出码 23 对照通过。
- `node --test tests/git-commit/inspect.test.mjs` 在基线和候选均 9/9，通过后在干净冻结安装复跑候选仍为 9/9。Windows 未测。A04（gpt-6.2-astra/xhigh）独立核对输入 SHA 并确认了顺序反例，待审本批远端提交。
- Linux x86_64 上临时检出、文件写入及后续调用回读成功。工作盘余 3.0 GiB，临时盘初始 4.9 GiB，可见 9 个 CPU 和 9.7 GiB 内存，cgroup 配额不可读。Node v24.24.0、任务内 pnpm 12.4.1、Git 2.56.1。预置 pnpm 为 11.25.0。18 小时持续运行未测，附加不跨轮保留。
- 隔离安装前核对了固定 dev 的技能目录树和登记表。用 skills 1.12.2 安装 7 个 dev-skills、23 个 common-tools，逐文件比对与 Claude Code 链接全部通过。Codex 使用隔离 HOME 中的通用技能目录。
- 证据：[PR 及远端批次映射](https://github.com/ruan-cat/monorepo/pull/179)、[P0 提交](https://github.com/ruan-cat/monorepo/commit/3cb273e880e0d7912e84b42f0be3f131d1233ae7)。恢复时先核对唯一任务分支、批号与在途任务。下一批为 4.1 的两条 CI 预加载入口，须使用离线夹具。
