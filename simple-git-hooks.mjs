/**
 * 每次修改该文件后，在主工作区执行一次
 * `node ai-plugins/common-tools/skills/init-prettier-git-hooks/scripts/install-simple-git-hooks.mjs`。
 * 不要在 linked worktree 里安装，也不要在仓库根 scripts/ 再复制这份脚本。
 */
import { worktreeHook } from "./ai-plugins/common-tools/skills/init-prettier-git-hooks/templates/simple-git-hooks.mjs";

export default {
	/**
	 * @see https://juejin.cn/post/7381372081915166739#heading-8
	 * @see https://fabric.modyqyw.top/zh-Hans/guide/git/commitlint.html#%E6%95%B4%E5%90%88-simple-git-hooks
	 */
	"commit-msg": worktreeHook('pnpm exec commitlint --edit "${1}" --strict'),
	// 技能目录中的 lint-staged.config.mjs 是分发模板，不能接管本仓的暂存任务。
	// 共享钩子的旧分支可能尚无检查器。当前分支若误删脚本则仍需报错。
	"pre-commit":
		"if test -f scripts/check-links.mjs || git cat-file -e HEAD:scripts/check-links.mjs 2>/dev/null; then node scripts/check-links.mjs; fi && " +
		worktreeHook("GIT_NOGLOB_PATHSPECS=1 pnpm exec lint-staged --config ./lint-staged.config.js --concurrent false", [
			"oxfmt",
			"rumdl",
		]) +
		" && if test -f scripts/check-staged-skills.mjs || git cat-file -e HEAD:scripts/check-staged-skills.mjs 2>/dev/null; then node scripts/check-staged-skills.mjs; fi",
	// "pre-push": "pnpm run format",
	/**
	 * post-commit：只把「忽略 CR 后没有内容差异」的本次提交文件从 index blob 写回工作区。
	 * git restore 在 Git 认为文件干净时不会改掉盘上的 CRLF，所以这里直接写 blob，再 refresh。
	 * 同一文件还有未暂存内容时什么都不写。无条件 git restore 会盖掉那部分内容。
	 * linked worktree 不要直接跑 simple-git-hooks。安装入口是 init-prettier-git-hooks 技能自带的 scripts/install-simple-git-hooks.mjs。
	 */
	"post-commit":
		'git diff HEAD~1..HEAD --diff-filter=ACMR --name-only -z 2>/dev/null | xargs -0 -I{} sh -c \'f="$1"; git diff --ignore-cr-at-eol --quiet -- "$f" || { echo "[post-commit] skip(含未提交改动): $f" >&2; exit 0; }; tmp=$(mktemp) || exit 0; git cat-file blob ":$f" > "$tmp" || { rm -f "$tmp"; exit 0; }; cmp -s "$tmp" "$f" || { mv "$tmp" "$f"; git update-index --refresh -- "$f" >/dev/null 2>&1; }; rm -f "$tmp"\' _ {} || true',
};
