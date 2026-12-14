---
name: get-git-branch
description: >-
  诊断并修复 Git 仓库无法看到所有远程分支的问题，将受限的 fetch refspec 恢复为通配符模式，
  使 git fetch 能拉取全部远程分支。当用户提及「看不到远程分支」「分支不全」
  「只有 master/main」「fetch 所有分支」「shallow clone 补全分支」
  「--single-branch 修复」「远程分支丢失」「获取全部分支」等关键词时使用此技能。
  即使用户没有明确提到 refspec 或 shallow clone，只要意图是让仓库能看到并拉取所有远程分支，
  就应触发此技能。
user-invocable: true
metadata:
  author: github.com/ruan-cat/monorepo
  version: "0.2.0"
---

# Get Git Branch

诊断仓库缺少远程跟踪分支的原因，并按授权补全指定远端公布的分支引用。

## 可以直接这样问

- 「这个仓库只看到 main，帮我查 origin 的分支为什么不全，先别改配置或拉取。」
- 「帮我修复当前仓库的 origin，让以后 fetch 能获取它的所有远程分支，并拉取验证。」
- 「这是浅克隆。请补齐 upstream 的远程分支，提交历史先保持浅克隆。」
- 「分支补齐后，我还需要完整提交历史，请帮我解除浅克隆。」

只查分支时执行第一步并报告证据。只授权刷新时，沿用现有配置执行第三、四步。用户授权修复指定远端时，才执行必要的本地配置修改和拉取。单纯查看当前分支可用 `git branch --show-current`。

## 背景知识

`git clone --single-branch` 通常只配置一个分支的 fetch refspec。`git clone --depth=1` 默认隐含 `--single-branch`，显式使用 `--no-single-branch` 时可以覆盖。典型的受限设置如下。

```ini
[remote "origin"]
    url = https://example.com/repo.git
    fetch = +refs/heads/master:refs/remotes/origin/master
```

本地远程跟踪引用、当前身份能从远端查询到的分支和浅克隆历史分别核对。

## 工作流程

### 第一步：诊断问题

用 `git rev-parse --show-toplevel` 和 `git remote` 确认仓库及远端。以下示例用 `origin`，用户指定其他远端时替换命令参数、配置键和跟踪命名空间中的远端名。若目标不明确且有多个候选，先核对分支属于哪个远端，再决定是否修改。

```bash
git branch -a
git for-each-ref --format='%(refname)' refs/remotes/origin/
git config --show-origin --show-scope --get-all remote.origin.fetch
git ls-remote --heads origin
```

取 `ls-remote` 成功返回的 `refs/heads/<分支名>`，按名称核对 `refs/remotes/origin/<分支名>`，忽略本地分支和符号引用 `origin/HEAD`。配置查询退出码为 1 且无值时记录规则缺失，其他错误按原文排查。

| 生效的 fetch 规则                               | 诊断与下一步                                                  |
| ----------------------------------------------- | ------------------------------------------------------------- |
| `+refs/heads/master:refs/remotes/origin/master` | 仅跟踪 master。若远端还公布了缺失分支，按第二步核对修复条件。 |
| `+refs/heads/main:refs/remotes/origin/main`     | 仅跟踪 main。其他单分支映射也按实际名称判断。                 |
| `+refs/heads/*:refs/remotes/origin/*`           | 已覆盖全部分支，仍须核对其他规则，尤其是排除项。              |

即使运行 `git fetch --all`，受限的 refspec 仍然生效。只读诊断到此仍需完成以下判断。

- 多值逐条检查匹配的来源及写入的目标。某条正 refspec 匹配且没有负 refspec 匹配时，来源才被纳入。以 `^` 开头的负规则排除来源，即使同时已有通配符。没有目标映射的规则不能证明已配置对应的跟踪引用。
- 如果缺失分支已被映射到预期命名空间且未排除，保留配置。有拉取授权时跳到第三步，检查是否仅需刷新。
- 远端成功只公布一个分支时，只能确认当前连接身份看到一个分支。若它已在本地出现，本轮没有观察到缺失。数量相等也要按名称比较，过期引用可能与缺失引用同时存在。
- 网络或认证查询失败时，报告命令错误和已知的本地事实，暂停修复判断。能成功查询也只能说明远端向当前身份公布了哪些分支；若用户预期的名字未公布，按「其他情况」核对。

### 第二步：修改 fetch refspec

已授权长期补全分支，且已核实唯一生效值是直接写在仓库本地配置里的默认单分支映射时，改为标准通配符。

```bash
git config --local --fixed-value --replace-all remote.origin.fetch "+refs/heads/*:refs/remotes/origin/*" "+refs/heads/main:refs/remotes/origin/main"
git config --show-origin --show-scope --get-all remote.origin.fetch
```

上例末尾是已核对的原值，实际为 `master` 或其他分支时使用原值。写前再次核对配置来源与原值，写后核对生效值。若确认所有配置来源都没有该键且获授权，可用 `git config --local --add remote.origin.fetch "+refs/heads/*:refs/remotes/origin/*"` 添加。通配符匹配包括带斜杠的分支名。

对多值、负规则、其他命名空间或来自包含文件及其他作用域的规则，先列出原值、来源、预期目标和需要改变的确切规则。保留已有自定义正负规则，避免重复或冲突的目标映射。若补齐分支必须更改排除规则或改变现有映射，先确认这一具体改动再执行。不要用整键替换或删除来处理多值配置，也不要在规则尚未解释清楚时继续修改。

### 第三步：拉取所有远程分支

已授权拉取时，使用核对过的远端名。若只补分支且未授权清理或递归更新，显式禁用自动清理与子模块递归，避免继承项目中的相关设置。

```bash
git fetch --no-prune --no-recurse-submodules origin
```

`git fetch --all` 适用于用户要求刷新全部远端的场景，按各远端已配置的规则拉取，并可能跳过设置了 `skipFetchAll` 的远端。单个远端能拉到哪些分支取决于它自己的 refspec。遇到 fetch 失败，保留报错并检查相关远程跟踪引用的实际状态。

### 第四步：验证结果

```bash
git branch -a
git for-each-ref --format='%(refname)' refs/remotes/origin/
git ls-remote --heads origin
```

按名称比对目标远端公布的分支和本地跟踪引用，报告当前列表及任何残余缺口。远端清单验证失败时注明证据缺失；本地额外的过期引用单独列出。

### 第五步（可选）：补全提交历史

```bash
git rev-parse --is-shallow-repository
```

结果为 `true` 且用户明确需要完整历史时，从核实可提供完整历史的目标远端拉取，再验证是否为 `false`。该操作可能下载大量历史，源仓库也为浅克隆时只能取得它可提供的历史。

```bash
git fetch --no-prune --no-recurse-submodules --unshallow origin
git rev-parse --is-shallow-repository
```

## 其他情况

1. **网络问题**：根据 `git ls-remote --heads origin` 的报错排查连接。
2. **权限或远端可见性**：确认连接身份和目标分支；必要时请有权的维护者核对源端是否存在并公布该引用。
3. **引用过期**：已经映射却缺失的引用先按授权拉取。清理额外旧引用是独立动作，先用 `git remote prune --dry-run origin` 查看将移除的引用，核对 refspec 和清理范围后，只有获清理授权才执行 `git remote update origin --prune`。
4. **多个远端**：用 `git remote -v` 核对远端归属，汇报时隐藏 URL 中的认证信息。每个远端单独核对规则和引用。

## 注意事项

- 第二步的标准映射只写本地 fetch 配置，第三步按该映射更新远程跟踪引用并写入对象和 fetch 状态。对自定义目标映射按实际目的地判断影响。
- 历史补全、清理过期引用和创建或切换本地分支各自需要对应授权。用户需要在某个已验证的远程分支工作，且没有同名本地分支时，可用 `git switch --track origin/<分支名>` 显式建立跟踪关系。切换前检查现有本地分支和工作树状态。
