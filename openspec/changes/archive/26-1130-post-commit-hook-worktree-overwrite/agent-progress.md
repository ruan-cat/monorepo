# Checkpoint

- change: 26-1130-post-commit-hook-worktree-overwrite
- state: archived
- task: 5.1 已归档
- evidence: evidence/26-1202-hook-recheck.md
- verify: `node scripts/verify-post-commit-hook.mjs --check-live` 退出码 0；`openspec validate --strict` 通过
- install: 主工作区 `node scripts/install-simple-git-hooks.mjs` 已重写 `.git/hooks/post-commit`
- next: 发版前再升插件市场版本；全局已安装的 4.2.0 技能不会自动更新
