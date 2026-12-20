---
order: 2
---

# Mermaid 流程图

## 用途

在 Markdown 里写入 Mermaid 源码，页面会渲染成可交互的图。支持悬停查看操作、复制源码、下载图片、放大查看。放大层可用中文搜索节点，按 Esc 关闭。亮色和暗色主题会跟随站点切换。

增强只覆盖已验证的常用图种。其余语法会走兼容回退，不承诺所有 Mermaid 写法都能使用同一套交互。

## 最小示例

把下面的代码块放进 Markdown 页面。预设已经注册插件，无需手动导入。

````md
```mermaid
flowchart LR
  install["安装依赖"] --> site["配置站点"] --> docs["编写文档"]
```
````

## 渲染效果

安装依赖之后要先配置什么？

```mermaid
flowchart LR
  install["安装依赖"] --> site["配置站点"] --> docs["编写文档"]
```

读者打开页面后，请求按什么顺序往返？

```mermaid
sequenceDiagram
  participant Reader as 读者
  participant Site as 文档站
  Reader->>Site: 打开流程图页
  Site-->>Reader: 返回渲染结果
```

## 兼容回退

站点从准备到发布经历哪些阶段？

```mermaid
timeline
  title 文档站点搭建
  准备 : 安装依赖
  配置 : 编写文档
  发布 : 上线页面
```

当前静态渲染器不支持 `timeline`，这张图交给原来的 `@leelaa/vitepress-plugin-extended` 组件在浏览器中绘制。它保留自己的工具栏，和上面两张图的操作方式不同。

## 交互

1. 悬停在第一张图上，试用复制图片、下载 PNG 和全屏查看。展开图下的源码区可以复制 Mermaid 原文。
2. 用键盘聚焦图面并按 Enter，搜索「配置站点」，试用缩放和重置。按 Esc 关闭后应回到原图面。
3. 切换亮暗主题，检查前两张图的文字和箭头，再检查时间线是否仍然可读。

## 选择渲染器

默认由 `@ruan-cat/docs-enhance` 在构建时生成亮暗图片，在浏览器中加载中文 DiagView。静态渲染失败才交给旧组件。手写的 `<Mermaid>` 仍使用旧组件。需要保留旧版操作或使用自己的渲染器时，见 [扩展配置](../config/extra-config.md#文档增强)。

表格能力见 [Markdown 表格增强](./markdown-table.md)。
