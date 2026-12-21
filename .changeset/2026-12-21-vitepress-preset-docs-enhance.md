---
"@ruan-cat/vitepress-preset-config": minor
---

1. 默认启用 [Markdown 表格复制与全屏预览](https://vitepress-preset.ruan-cat.com/features/markdown-table) 和 [中文 Mermaid 查看器](https://vitepress-preset.ruan-cat.com/features/mermaid)。支持的图表先生成亮暗图片，无法静态渲染的语法回退到原 Mermaid 组件。
2. 预设先注册 Markdown 插件，再执行用户回调。已有自定义图表渲染器时，可向 `setUserConfig` 的第二个参数传入 `{ docsEnhance: { mermaid: false } }`。传入 `{ docsEnhance: false }` 可恢复原有表格与图表行为。
3. 兼容带 `.html` 和无后缀的同页地址，关闭图表后保留原图面焦点与目录锚点。跨页时释放旧实例，保留宿主已有的主题与路由钩子。
