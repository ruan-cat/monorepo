# 01 技能文档与目录 · 持续发现

- resolved · **清单已分叉**。`ai-plugins/docs/README.md` 的低频列表漏了 `clean-vercel-deployment-storage`，安装文档的三组高频命令和 `install-skills/references/personal-install-preferences.md` 的两组口径不同。由 Registry 生成目录，个人默认值只链接正式源。

- resolved · **发布有两个入口**。`complete-release.mjs` 的原预检只运行 Registry 检查。3.5–3.6 已联动。完整发布预检 30 题通过，目录陈旧时远端写入之前失败。CLI 保留在主体，试点只做纯函数和测试。

- resolved · **并行来源漂移**。实施开始时基于 `8f834e44` 的 `generate-skill-registry.mjs --check` 首处差异为第 125 行的 `init-release-base-relizy-and-bumpp` 描述，属于既有工作区变化。先复核现行清单与并行差异，仅通过正式生成器更新，不能回退其他工作。

- resolved · **HEAD 和工作区清单不同**。并行提交将 dev 推至 `74a4572d`，仅带入 `init-release-base-relizy-and-bumpp` 新描述，未带清单。工作区两项生成检查均通过，但 `use-other-model-package.test.ts:80` 对比 HEAD 旧清单失败。3.12 改为临时仓同源基线，原对比断言保留，测试已通过，正式检查仍会拒绝陈旧内容。

- resolved · **依赖解析漏判**。独立复现显式 YAML 键、折叠块异常缩进、Tab 或引号后续行可被忽略并写入。已补 1.2 和 2.2，独立复审确认异常输入在两种 CLI 模式均非零且旧页未变。

- resolved · **清单定位和排序**。独立审核发现 JSON 损坏时缺少路径，以及名称和目录 ID 不同会按 ID 排序。设计按规格改为插件、名称、ID，已补非同名与非法 JSON 对照，独立复审通过。
