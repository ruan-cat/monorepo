# 2026-12-02 复盘小结

## 已闭环

- 根因：无条件 post-commit restore，加上 simple-git-hooks 2.13+ 把 linked worktree 的配置写进共享钩子。
- 本仓库钩子改为只在 `--ignore-cr-at-eol` 通过后写回 index blob。
- linked worktree 默认跳过安装。`allowBuilds.simple-git-hooks` 改为 false，避免依赖 postinstall 绕过。
- `init-prettier-git-hooks` 4.3.0 不再把无条件 restore 写成数据安全，`init-prettier:keep` 也不能保留它。

## 仍为已知风险

- 判断和写文件之间仍有极短竞态。当前不加大锁：锁不能覆盖另一个 worktree 的编辑器写入，收益盖不住复杂度。
- 没有主工作区的 bare 仓库必须由一个安装任务显式设置 `INSTALL_SIMPLE_GIT_HOOKS=1`。多个任务同时安装仍是最后一次覆盖。
- 已安装到用户全局技能目录的 4.2.0 副本不会因这次源码修改自动更新。
- 插件市场版本仍是 14.5.4。本次只记录 Unreleased changelog，没有发版。
- 本次没有重跑 `pnpm install`。`simple-git-hooks: false` 与同文件里已有的 `core-js-pure: false` 同形，但是安装时是否跳过 postinstall 还没有新的 install 日志。
