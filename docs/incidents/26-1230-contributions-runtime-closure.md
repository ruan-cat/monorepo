---
date: "2026-12-30"
status: resolved
tags: ["Vercel", "Nuxt", "Nitro", "symlink", "move-vercel-output-to-root"]
related_skills: ["use-vercel-deploy-in-monorepo", "nitro-api-development"]
---

# 2026-12-30 贡献站部署后找不到 Octokit 与 dotenvx 的传递依赖

> 已恢复的范围是 notes 贡献接口。2026-12-31 在本仓公共工具上复现了有相同症状的搬运缺陷，工具仍待修。详见 [调查报告、实验矩阵及复现步骤](../reports/26-1231-vercel-output-symlinks.md)。

## 1. 症状

`gh.ruan-cat.com` 能显示页面，默认列表和包含自己仓库的查询都返回 HTTP 500。既有线上贡献展示中断，尚未确定首次引入故障的提交。

## 2. 误导信号与首条可信线索

构建通过、Vercel Ready、原目录内可以导入。首条可信证据是函数日志中的 `ERR_MODULE_NOT_FOUND`，`octokit` 找不到 `@octokit/plugin-paginate-rest`，故障早于请求 GitHub。修复后又出现 `debounce-fn` 缺少 `mimic-fn`，导入链来自本地环境工具 dotenvx。

## 3. 根因

函数离开构建目录后无法解析必要的外部依赖。旧版源码的 Linux 单变量对照证明，默认复制将 12 条内部相对链接改写成源目录绝对链接。第二条链还存在提前加载本地工具的问题。历史线上两份目录快照未留存，不能认定当时只有一个致因。

## 4. 有效修复

[贡献站改动](https://github.com/ruan-cat/notes/compare/eda7dbaf62c7330a54079c6ad70fb7904c6059b8...60496885b7aff1e61a939c6911348f527e33f08f) 将 Octokit 和插件按包名内联，将 dotenvx 加载推迟到本地环境判断通过之后。这个组合减少了生产路由依赖的外部模块，保留本地读取配置的能力。未改公共搬运工具。

## 5. 复验实证

生产版本 `6049688` 返回用户 `ruan-cat`，当时两组列表分别为 10、33 条，Chrome 切换成功。后续 [Linux CI](https://github.com/ruan-cat/notes/actions/runs/52624322385) 从仓库外加载最终函数，[部署后冒烟](https://github.com/ruan-cat/notes/actions/runs/52624479519) 验证账号及 PR 结构。另用旧版 `eda7dba` 对照，默认复制在 Node 24.24.0 和 26.15.1 上均表现为源可见通过、隐藏失败、恢复通过。

## 6. 后续约束

先查导入方与首次失败阶段，再比较搬运前后的链接文本和真实路径。不要仅凭文件数或构建状态判断。保留现有业务修复，不能未经对照就全局升级 Node、统一覆盖依赖版本、删除别名或强制开启解引用。
