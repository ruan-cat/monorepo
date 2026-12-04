# tasks.md 编写规范

`tasks.md` 是实现阶段的任务源。官方 `openspec-apply-change` 按它执行。

## 规范 1：任务必须落实到单文件

每一条同时写出三件事：

- 相对路径，例如 `packages/utils/src/foo.ts`
- 操作类型：`[新增]`、`[修改]` 或 `[删除]`
- 这个文件要改的具体内容

### 正确示例

```markdown
- [ ] [修改] `packages/utils/src/index.ts` - 在 exports 列表末尾新增 `export * from "./foo"`
- [ ] [新增] `packages/utils/src/foo.ts` - 创建 `formatDate()`，接收 Date，返回 `YYYY-MM-DD`
```

### 禁止的粗粒度写法

```markdown
- [ ] 添加 formatDate 工具函数
- [ ] 更新包配置
```

## 规范 2：任务达到 5 条时先写试点

试点批次放 1–3 条，能代表主要改法，并且能单独验证。不要把入口文件或全局配置放进试点。

```markdown
## 试点批次（Pilot Batch）

- [ ] [修改] `packages/foo/src/bar.ts` - 增加 `processItem()`，处理单条数据

## 主体任务（Main Tasks）

- [ ] [修改] `packages/foo/src/list.ts` - 对列表里的每个元素调用 `processItem()`
```

## 规范 3：执行中补漏

用 `openspec-apply-change`、`openspec-verify-change` 或人工复核时，如果发现当前 change 漏了实现、验证或证据，先把遗漏写回这份 `tasks.md`，再继续。

补上的条目仍用 `- [ ] [操作类型] 路径 - 具体动作与验收`。同一文件、同一动作已有条目时，只补强原条目。

补写后运行：

```bash
openspec validate <change-name> --strict
```

未通过时，不把相关任务勾成完成。

目标边界变了，就停下来，不要把新目标伪装成补漏。
