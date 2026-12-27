/**
 * @filename: simple-git-hooks.mjs
 * @description 配置 simple-git-hooks 的 git 钩子。
 *
 * 合并进目标仓库时禁止整文件覆盖；紧邻钩子键的注释若含精确标记 init-prettier:keep，该键、命令字符串和这段注释必须原样保留。无条件 git restore --worktree 不在保留范围内。也不得把已有 pre-commit 特化链重置成单独的 lint-staged。
 *
 * 每次修改该文件后，在主工作区并经用户明确授权后，执行一次本技能的 `scripts/install-simple-git-hooks.mjs`。
 * linked worktree 会把钩子写进共享主仓，不要在那里安装，也不要把这份脚本复制进目标项目。
 */
// 安装时展开成独立的 sh 命令。运行时始终留在提交所在目录，继承 Git 传入的索引。
export function worktreeHook(command, required = []) {
	const match = /^(GIT_NOGLOB_PATHSPECS=1 )?pnpm exec (lint-staged|commitlint) (.+)$/.exec(command);
	if (!match || !required.every((name) => /^[a-z0-9-]+$/.test(name))) throw Error("无效的提交工具命令");
	const [, prefix = "", tool, args] = match;
	return `if test ! -f .git; then
  ${command}
else
  export PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false
  tools="$PWD/node_modules"
  if ! test -d "$tools/.bin"; then
    common=$(git rev-parse --path-format=absolute --git-common-dir) || exit 1
    case "$common" in */.git) ;; *) echo "Cannot locate primary checkout" >&2; exit 1 ;; esac
    primary=$(cd "$common/.." && pwd -P) || exit 1
    for file in package.json pnpm-lock.yaml pnpm-workspace.yaml; do
      if test -f "$file" || test -f "$primary/$file"; then
        cmp -s "$file" "$primary/$file" || { echo "Worktree differs: $file. Check dependencies before committing." >&2; exit 1; }
      fi
    done
    tools="$primary/node_modules"
  fi
  for tool in ${[tool, ...required].join(" ")}; do
    test -x "$tools/.bin/$tool" || { echo "Missing hook tool: $tool. No dependencies installed." >&2; exit 1; }
  done
  export PATH="$tools/.bin:$PATH"
  ${prefix}NODE_PATH="$tools" "$tools/.bin/${tool}" ${args}
fi`;
}

export default {
	/**
	 * @see https://juejin.cn/post/7381372081915166739#heading-8
	 * @see https://fabric.modyqyw.top/zh-Hans/guide/git/commitlint.html#%E6%95%B4%E5%90%88-simple-git-hooks
	 */
	// 按目标仓库实际根配置后缀调整 .mjs / .js / .cjs。子包有意分工时不要强制全仓使用这一条。
	"pre-commit": worktreeHook(
		"GIT_NOGLOB_PATHSPECS=1 pnpm exec lint-staged --config ./lint-staged.config.mjs --concurrent false",
		["prettier"],
	),
	// Prettier 与 Oxfmt 共用。已有命令原样保留。项目已有有效配置和本地 CLI，且获准新增校验时才按策略二选一。
	// 普通项目沿用自己的配置和警告级别。
	// "commit-msg": worktreeHook('pnpm exec commitlint --edit "${1}"'),
	// 项目已启用增强范围校验并要求严格模式时，沿用当前 Git 索引，校验失败即阻断提交。
	// "commit-msg": worktreeHook('pnpm exec commitlint --edit "${1}" --strict'),

	/**
	 * [可选，默认关闭] post-commit：只恢复本次提交里「内容相同、仅行尾不同」的文件。
	 * 先用 `git diff --ignore-cr-at-eol --quiet` 判断。退出码 0 才把 index blob 写回工作区并 refresh。
	 * `git restore --worktree` 在 Git 认为文件干净时不会改掉盘上的 CRLF。
	 * 退出码 1 表示同一文件还有未暂存内容，必须跳过并写到标准错误。
	 *
	 * 禁止改回无条件 `xargs git restore --worktree`。那条命令会在提交后盖掉未暂存修改。
	 * 并行会话和 git worktree 都会碰到同一文件既在本次提交中、工作区又有另一份修改。
	 *
	 * linked worktree 的 `.git` 是指针文件。simple-git-hooks 2.13+ 会把钩子写进共享主仓。
	 * 只在主工作区，并在用户明确授权后，执行本技能的 `scripts/install-simple-git-hooks.mjs` 重新初始化钩子。
	 * 没有主工作区时，只允许一个安装任务设置 `INSTALL_SIMPLE_GIT_HOOKS=1`。
	 *
	 * 使用方式：取消下一行注释，然后在主工作区执行上面的安装脚本。需要 git >= 2.23。
	 */
	// "post-commit": "git diff HEAD~1..HEAD --diff-filter=ACMR --name-only -z 2>/dev/null | xargs -0 -I{} sh -c 'f=\"$1\"; git diff --ignore-cr-at-eol --quiet -- \"$f\" || { echo \"[post-commit] skip(含未提交改动): $f\" >&2; exit 0; }; tmp=$(mktemp) || exit 0; git cat-file blob \":$f\" > \"$tmp\" || { rm -f \"$tmp\"; exit 0; }; cmp -s \"$tmp\" \"$f\" || { mv \"$tmp\" \"$f\"; git update-index --refresh -- \"$f\" >/dev/null 2>&1; }; rm -f \"$tmp\"' _ {} || true",
};
