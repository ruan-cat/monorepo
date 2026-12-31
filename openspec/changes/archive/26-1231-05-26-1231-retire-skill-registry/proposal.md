# 退役 Registry 并保留一键发布

[系列交接与实施顺序](../26-1231-01-26-1231-query-skills-from-github/handoff.md) · 本轮仅提案

## Why

目前 `release-ai-plugins.ps1` 检查旧工作流文本，完整发布还按其名字等待成功。只删除 JSON 或工作流会导致旧脚本失败、等待超时或丢失检查。

## What Changes

- **BREAKING** 在消费者就绪后成组移除 Git Registry、生成命令、旧工作流和关联强制等待。串联替代检查、钩子、指令、迁移说明及受影响回归。
- 继续由 `release-ai-plugins` 负责 `sk,9` 默认交付，包括 Windows、莱卡云和已有 Magpie 分配。Router 与目录维护失败有独立处理入口。
- 迁移首页和无清单项目的核验说明，隔离过期目录对导航的影响，保留其他链接检查和不同安装失败的处理。
- 不建设逐业务场景分类器，不改变 npm 发包机制，不因追求耗时数字削弱源码或安装验收。

## Capabilities

### New Capabilities

- `skill-release-delivery` 规定切换前提、发布检查、个人默认交付和恢复。

### Modified Capabilities

- `agent-resources` 明确正式清理技能的唯一源码入口，继续核实加载和安装来源。

## Impact

涉及开发者、旧 URL 或 CLI 消费者、CI 必需检查配置及安装副本。外部使用情况未知，先查可见范围并告知迁移风险。另修改 `agent-resources` 的分发来源措辞，保留安装来源保护。
