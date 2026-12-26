---
"@ruan-cat/docs-enhance": patch
---

1. 修复部分 `stateDiagram-v2` 状态图因 ELK 布局异常而只显示源码的问题。遇到该异常时保留原方向，以较小的节点间距同时重试亮暗两套图；重试失败仍保留源码。
2. 更新 VitePress 主题接入示例，统一比较带和不带 `.html` 的文章路径，避免首次关闭 Mermaid 查看器后焦点丢失。
