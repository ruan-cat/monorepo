# 任务

## 1. 试点

- [ ] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/references/nuxt4-upgrade.md` - 把 §1 矩阵从「必须钉 nitropack 2.13.6」改成「Nitro 2 线；2.14.0 可接受；禁止 override 追补丁；禁止文档站使用 Nitro 3」

## 2. 主体

- [ ] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/references/nuxt4-upgrade.md` - 增加 Cloudflare Worker 配方：`NITRO_PRESET=cloudflare-module`、`deployConfig`、`nodeCompat`、包内 `wrangler.toml` 的 `[[routes]] custom_domain`、默认构建保持 node-server
- [ ] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/references/nuxt4-upgrade.md` - 部署通道改成多通道。Vercel Git-integration 不再写成唯一默认。补上按「本包 + workspace 依赖 + lockfile + workspace 配置」监听的路径规则
- [ ] [修改] `ai-plugins/dev-skills/skills/init-shadcn-docs-nuxt/SKILL.md` - 历史事故第 28 条里写死的 2.13.6，改成与 §1 相同的 Nitro 2 口径

## 3. 验收

- [ ] 技能正文不再要求用 override 把 nitropack 从 2.14.0 打回 2.13.6
- [ ] 技能能单独指导一个 Nuxt 4 文档站发布到 `*.ruan-cat.com` 的 Worker，且不把默认 `nuxt build` 改成 Worker 产物
