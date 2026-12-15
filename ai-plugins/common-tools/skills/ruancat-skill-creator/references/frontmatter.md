# 源码归属与 YAML

## 先确认作者

以目标 Git 仓库的规则为准。对 ruan-cat 自有技能，`metadata.author` 表示源码所属仓库，不是模型、生成器、当前工作目录或使用者。

从技能根运行 `python scripts/inspect_skill.py "<目标技能目录>"`（Python 3.10+）。默认读取本地 Git 信息和已有 `SKILL.md` 头部，输出 GitHub 仓库候选及适用的 `versionAdvisory` 软提示。检查器只读，按原选项检查评测题集，版本提示不影响退出码。新技能尚未建目录时先核对已有父项目。只取可信的主机、组织和仓库名，不复制账号凭据、查询串或本机路径。

- 新建自有技能，核对 Git 根目录、目标规则和远端归属一致后采用候选。比如 gzpc-big-screen 对应 `github.com/ruan-cat/gzpc-big-screen`，stars-list 对应 `github.com/ruan-cat/stars-list`。
- 多远端、fork、模板来源与当前仓库不一致时，结合上游、已有署名、复制方式和维护归属核实。未知时保留已有值；必须新填但无法确定时只问归属。第三方安装副本和上游模板不自动改署名。
- 仅当源码确属 ruan-cat/monorepo，其自有分发技能、仓内技能及维护的可复制模板才使用 `github.com/ruan-cat/monorepo`。目标仓自行维护的独立新技能按目标仓判断。其他项目不强加本仓字段。

## ruan-cat 自有技能约定

从文件第一行开始用两条 `---` 包住头部，正文放在结束标记之后。下面是 stars-list 自有技能的示例，使用前重新确认目标归属。

```yaml
---
name: organize-stars
description: 整理当前项目的收藏分类并检查重复条目。只要求阅读某个项目时不触发。
user-invocable: true
metadata:
  author: github.com/ruan-cat/stars-list
  version: "1.0.0"
---
```

- 必填 name、description、metadata.author。名称用小写英文短横线，描述写产物、真实触发条件及容易混淆的边界。允许用户主动调用才加 user-invocable。
- author 在 metadata 下缩进两个空格，放在 version 和其他键之前。禁止顶层 author 和 Tab。保留 generatedBy、template-version、自定义字段与已有版本，单独修作者不升级。
- 创建自有技能默认在头部的 `metadata` 下声明 `version`，优先沿用目标仓版本约定，未约定时建议从字符串 `"1.0.0"` 起。维护既有自有技能时核对版本，缺失或格式异常只提示，保留现有内容。补版和改版按目标仓规则在授权范围内执行。技能有变化且获授权时，按目标仓规则升版，区分技能版本与插件版本。只读审查保持原文件，第三方技能沿用上游声明，旧技能无需批量补齐。
- 检查器可识别常见 YAML 块映射中的三段数字版本。遇到流式映射、别名或其他无法确认的写法，用目标仓 YAML 解析器核对 `metadata.version`，按目标仓约定判断。分发到 monorepo Registry 时仍须通过其独立的三段数字版本校验。
- 必需依赖写在 metadata.dependencies，内部填技能 name，外部填可直接访问的完整 URL。多项用空格分隔的字符串或 YAML 折叠字符串 `>-`，例如 `dependencies: "git-commit rebase2main"`。不要用数组、顶层 dependencies、metadata.depends 或本机路径。可选参考不列入，无依赖省略。
- 正文写明调用时机、发现方式、缺失时的停止点或可用替代。用目标仓 YAML 解析器和实际消费方验证类型及读取结果。
