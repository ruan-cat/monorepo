# 2026-12-31 复制了 924 个文件，为什么 Vercel 函数仍然缺包？

> 调查与撰写：Codex Desktop（GPT-6）。Linux 实验：Dot 内部 3 名 GPT-6.2 Astra High。跨仓历史核查：2 名 GPT-6 Luna，主代理复核。
>
> 调查对象：`@ruan-cat/utils@4.26.0` 的 `move-vercel-output-to-root`。**贡献站已恢复，公共工具缺陷已复现，尚未修改或发布公共工具。** 本文记录实验和判断依据，不代表其他项目都已完成复现。

**最有区分度的实验是临时移走源目录。** 在同一份 Linux 构建产物上，默认搬运成功后，目标路由可以导入。隐藏子包原始产物，目标立即报缺包。恢复原目录，不动目标、不重装依赖，路由又能导入。924 个普通文件没有一个丢失，12 条内部相对链接却全部变成了指回源树的绝对链接。

如果你正在处理生产 500，先看 [复制前后怎样取证](#probe)。想判断旧事故是否值得重跑，读 [历史案例](#history)。准备升级 Node 或修改工具，读 [方案与决策](#decision)。已恢复的业务案例另见 [事故卡片](../incidents/26-1230-contributions-runtime-closure.md)。

## 1. 从网页报错追到文件复制

### 1.1. 第一个可信信号来自函数日志

2026-12-30，`gh.ruan-cat.com` 能返回页面，贡献列表却显示“无法加载用户活动”。默认查询及 `GET /api/contributions?includeOwnRepos=true` 都返回 500。GitHub Actions 通过，Vercel 已 Ready。部署状态只说明平台完成了部署流程，首页 HTML 也不能证明懒加载的服务端路由可以执行。

按失败请求对应的部署查日志，先后看见两条错误。以下路径只保留函数内部位置。

```log
ERR_MODULE_NOT_FOUND: Cannot find package '@octokit/plugin-paginate-rest'
imported from /var/task/node_modules/octokit/dist-bundle/index.js

MODULE_NOT_FOUND: Cannot find module 'mimic-fn'
Require stack: debounce-fn → conf → @dotenvx/dotenvx
```

第一条发生在模块加载阶段，早于请求 GitHub 用户信息。换筛选条件和更新令牌都不能解释模块解析错误。第一条消失，第二条才暴露，因此必须分别从两个直接导入者验证，不能只看路由首错。

### 1.2. 业务修复提供了线索，也改变了样本

|                                                                            代码与观察                                                                             |       排除了什么       |               仍缺什么               |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------: | :--------------------: | :----------------------------------: |
|                     [原始故障版本 eda7dba](https://github.com/ruan-cat/notes/commit/eda7dbaf62c7330a54079c6ad70fb7904c6059b8)，路由约 5.71 kB                     |   页面资源整体不可达   |    文件是没生成，还是生成后不可达    |
|    [ecd5f8e](https://github.com/ruan-cat/notes/commit/ecd5f8ed6365ef65c6f9f6201b0d4debf4259a31)，正则内联本地有效，Linux 仍为 5.71 kB，跳过构建缓存重建仍报错     |   单靠清缓存不能恢复   |         同一份输入的复制对照         |
| [612d373](https://github.com/ruan-cat/notes/commit/612d3739d617c9fd8f601a057f410cc8327ffe13)，按包名内联 `octokit` 和 `@octokit/` 后路由约 155 kB，出现第二个错误 | 分页插件已不再阻断导入 |         其他外部依赖是否独立         |
|           [6049688](https://github.com/ruan-cat/notes/commit/60496885b7aff1e61a939c6911348f527e33f08f)，本地读取分支才加载 dotenvx，生产两种查询均 200            | 两条缺包链在该站已解除 | 公共工具对未经内联的其他应用是否可靠 |

业务改动减少了运行时必须解析的外部模块。第一次隔离验证还发现，原仓内能导入的中间版本搬出去后缺少 `mimic-fn`。如果只拿最终绿色版本检查搬运工具，最容易触发故障的依赖已经被移出执行路径。因此专项实验回到 **两次业务修复之前** 的提交。

### 1.3. 为什么会多出一次复制

[2026-03-12 工具引入提交](https://github.com/ruan-cat/monorepo/commit/ea08f632a605b4f1299f4c95be846ea80e95a75a) 和 [03-16 贡献站接入提交](https://github.com/ruan-cat/notes/commit/0b7cc8ad7d270126342136fa98b69cae655e79db) 显示，原来各子包用 `shx` 清理、建目录、复制。公共命令统一了路径定位与复制步骤。历史部署在仓库根执行 `pnpm run build:docs:my-pr`，Nuxt 却在子包下生成输出。最终读取者是 Vercel，Vitest 负责测试。

```log
子包生成   /vercel/build/docs/my-pull-requests/.vercel/output
根目录接收 /vercel/build/.vercel/output
运行时示例 /var/task
```

[原部署](https://vercel.com/ruancat-projects/notes-my-pull-requests/B1Rvfk8gm7baDVtzCBDbB8o1pxEC) 的日志表明构建命中 Turbo 缓存，搬运任务仍执行，`dereference: false`。项目设置为 Node 24.x，但当次构建日志显示 `engines.node >=24.24.0` 触发了 26.x。**构建进程版本、执行复制的进程版本、函数运行时声明是三个独立字段。**

[Vercel Build Output API](https://vercel.com/docs/build-output-api) 定义产物目录，[项目根设置](https://vercel.com/docs/monorepos) 决定部署上下文。这条历史管线需要回迁，不代表所有 monorepo 都要回迁。取消回迁是另一项部署架构实验。

## 2. 文件都在，哪一条边断了？

### 2.1. 同名包可能要解析出不同版本

运行时依赖闭包指从入口实际加载的模块及其传递依赖，在交付目录和允许的运行环境中都可以按正确身份解析。这里关注的是文件、链接和解析关系，与 JavaScript 函数捕获词法作用域无关。

[Nitro 2.13.4 发布源码](https://github.com/nitrojs/nitro/blob/039b841669cd0641e54b443cba875b6552b24e05/src/rollup/plugins/externals.ts#L353-L458) 会将多版本实体放进 `node_modules/.nitro`，以 `relative(dirname(dst), src)` 为不同导入方建立链接。在本案中，直接从函数顶层找分页插件可能看到 15.0.0，而从 `octokit` 出发应该找到 14.0.0。仅检查顶层目录会漏掉这个区别。

以下以 `functions/__fallback.func/node_modules` 为基准，`<源>` 和 `<目标>` 均代表各自的这个目录。

```log
链接一  octokit/node_modules/@octokit/plugin-paginate-rest
原文    ../../../.nitro/@octokit/plugin-paginate-rest@14.0.0
复制后  <源>/.nitro/@octokit/plugin-paginate-rest@14.0.0

链接二  debounce-fn/node_modules/mimic-fn
原文    ../../.nitro/mimic-fn@3.1.0
复制后  <源>/.nitro/mimic-fn@3.1.0
```

第二条的目标实体也已经存在于 `<目标>/.nitro/mimic-fn@3.1.0`。解析器遵循链接，实际走回了旧目录。源还存在时，这个错误最难发现。

### 2.2. 为什么复制成功仍然损坏

[实际复制函数](../../packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.ts#L133-L145) 清理目标后逐个复制顶层条目，保留源目录。发布包 4.26.0 的关键调用如下。

```ts
fs.cpSync(sourceEntry, targetEntry, {
	dereference,
	force: true,
	recursive: true,
});
```

- `dereference` 默认关闭，保留链接这种文件类型。
- [Node 文件系统文档](https://nodejs.org/api/fs.html#fscpsyncsrc-dest-options) 中的 `verbatimSymlinks` 默认也关闭，允许解析链接目标。保留链接类型不保证原样保留链接文本。
- [Node 24.24.0 的目录复制实现](https://github.com/nodejs/node/blob/v24.24.0/src/node_file.cc#L3648-L3723) 与 [26.15.1 的实现](https://github.com/nodejs/node/blob/v26.15.1/src/node_file.cc#L4689-L4777) 都能在默认路径下将相对目标按源目录解析为绝对路径。单独复制一个指向共享资源的链接时，保留原目标可能合理。整个目录树要独立交付时，需要保留内部相对位置。

因此，复制操作可以返回 0，普通文件散列完全相同，目标却仍依赖构建机。

## 3. 同一份构建产物，四种搬运策略

### 3.1. 固定输入，避免把升级或缓存当成修复

实验批次 `MOVE-473C`。A 代理构建真实旧版并测试默认命令，B 代理独立构造两代依赖的最小样本，C 代理使用同一构件复核 Node 26 和模块真实加载路径。原始构建只进行一次。

|      输入      |                                         实测值                                         |
| :------------: | :------------------------------------------------------------------------------------: |
|      源码      |               `ruan-cat/notes@eda7dbaf62c7330a54079c6ad70fb7904c6059b8`                |
| 锁文件 SHA-256 |           `a4e1dafd6ada4d1a707777a0b9de9a88b6ffecb9c15ee8303f7e24eb6ce6305b`           |
|    构建环境    |                 Linux x86_64，Node 24.24.0，pnpm 12.4.1，Nitro 2.13.4                  |
|   安装与构建   |                    冻结安装退出 0，`build:vercel` 退出 0，17.579 秒                    |
|    贡献路由    | 5,709 B，SHA-256 为 `1d900ae9c5981fb051e0ebb571a9153176557416eb0b28bb58b63866a0ef4cf4` |
| 复制与探测进程 |                Node 24.24.0、26.15.1，真实 `@ruan-cat/utils@4.26.0` CLI                |
|    运行边界    |  仓库外的空目录、独立进程、无凭据、无 `NODE_PATH`、禁用全局模块搜索，设置 `VERCEL=1`   |

以每个输出目录为独立样本。A0 用 Linux `cp -a` 原样复制。A1 使用真实 CLI 默认选项。A2 在 A1 基础上只加 `--dereference`。A3 复用相同的逐项复制逻辑，仅增加 `verbatimSymlinks: true`。A3 是实验对照，**现有 CLI 没有这个命令行开关**。

每组都在源可见、暂时隐藏源、恢复源三种条件下用新进程导入目标路由。另从两个直接导入者定向解析各自的包。恢复源时不改目标，排除了“重新构建碰巧变好”的解释。

### 3.2. 真实产物矩阵

普通文件按目录项统计，不沿链接重复计数。字节数为普通文件字节总和。三阶段顺序固定为可见、隐藏、恢复。断链数在隐藏源时测量。

|  Node   |    组别     | 普通文件 |   字节数   | 相对链接 | 指回源的绝对链接 | 断链 |  三阶段路由导入  |
| :-----: | :---------: | :------: | :--------: | :------: | :--------------: | :--: | :--------------: |
| 24.24.0 | A0 原样复制 |   924    | 13,241,872 |    12    |        0         |  0   | 通过／通过／通过 |
| 24.24.0 |   A1 默认   |   924    | 13,241,872 |    0     |        12        |  12  | 通过／失败／通过 |
| 24.24.0 |  A2 解引用  |   924    | 13,241,872 |    0     |        12        |  12  | 通过／失败／通过 |
| 24.24.0 | A3 保留原文 |   924    | 13,241,872 |    12    |        0         |  0   | 通过／通过／通过 |
| 26.15.1 | A0 原样复制 |   924    | 13,241,872 |    12    |        0         |  0   | 通过／通过／通过 |
| 26.15.1 |   A1 默认   |   924    | 13,241,872 |    0     |        12        |  12  | 通过／失败／通过 |
| 26.15.1 |  A2 解引用  |   962    | 13,345,418 |    0     |        0         |  0   | 通过／通过／通过 |
| 26.15.1 | A3 保留原文 |   924    | 13,241,872 |    12    |        0         |  0   | 通过／通过／通过 |

**关键对照有三组。**

1. A0 对 A1。相同构建结果，普通文件缺失、增加、内容改动均为 0。只有 A1 的 12 条链接全部越出目标目录。隐藏源后，路由首错为分页插件，另从 `debounce-fn` 解析得到 `mimic-fn` 缺失。A0 正常，说明这份 Nitro 原件已经带齐这两条链。
2. A1 对 A3。同样保留符号链接，只有保留链接原文的副本能在两个版本下脱离源目录。成功组并不要求链接数为零。
3. A2 跨版本。26.15.1 多复制 38 个普通文件、103,546 B，目录从 309 增至 340。24.24.0 收到相同的解引用参数，却仍留下 12 条错误链接。原生调用与 CLI 对照一致。

C 在 Node 26 上增加解析钩子，要求加载文件的真实路径位于受测副本内部，内置模块放行。A0、A2、A3 的路由探针各加载 478 个文件，A1 在记录 87 个文件后失败。仅启动函数入口或检查配置文件不能代替加载实际路由。

### 3.3. 最小样本排除框架因素

B 创建两个消费者，分别链接到 `mimic-fn` 的两份合成实现，返回不同版本标识，避免“能找到但版本不对”也通过。每格为隐藏源后仍能正确解析的消费者数量。源存在及恢复后，全部组合均为 2/2。

|  Linux 进程  | CLI 默认 | CLI 解引用 | 保留原文 | 原生 cpSync 解引用 |
| :----------: | :------: | :--------: | :------: | :----------------: |
| 预装 24.24.0 |   0/2    |    0/2     |   2/2    |        0/2         |
| 官方 24.24.0 |   0/2    |    0/2     |   2/2    |        0/2         |
| 官方 26.15.1 |   0/2    |    2/2     |   2/2    |        2/2         |

直接把链接作为复制源时，两版本均能实体化。把链接放进父目录，递归复制一层或两层时，24.24.0 才暴露差异。只测单个链接会漏掉这个回归。8 组真实数据与 12 组最小实验均按原始记录复算，组别及预期结果差异为 0。

### 3.4. 实验记录与复核范围

原实验有三份 JSON，本文的数字来自当时逐份打开的内容。以下是回执附带的 SHA-256，供持有原件的人核对。仓库不包含这些附件，未下载附件重新计算散列。

|             记录             |           内容           |                              SHA-256                               |
| :--------------------------: | :----------------------: | :----------------------------------------------------------------: |
|        A-compact.json        | 故障版本与 Node 24 矩阵  | `88b2f8a3b23498a24d598079859c49ebd8af1a63defb633b3129aaa6bf72651f` |
|  MOVE-473C-B-evidence.json   | 最小夹具、版本与层级对照 | `a71673888ce51dc6165505947b86f39351d61095898728779082957fd7c106b6` |
| MOVE-473C-independent-C.json |  Node 26 与真实加载路径  | `83941367e15f02c6933b5b34323d1877655eb412971983ba957dd35f8493c785` |

### 3.5. 实验能证明到哪一步

能证明的是，默认复制足以在历史故障代码上制造两条相同的错误。不能断言每一份历史 Vercel 故障都只有这个原因。旧部署文件树请求返回 404，缺少当次复制前后的完整快照。云端原构建命中缓存，实验是冻结安装后新构建。Node 26 对照复用了 Node 24 的原件，没有另做一轮 Node 26 编译。函数配置曾声明 `nodejs22.x`，此轮未执行 Node 22。导入与模块探针也不等价于带凭据的真实 API 请求。

<a id="probe"></a>

## 4. 怎样复现并定位断点

### 4.1. Linux 最小演示

以下是按实验思路编写的教学样例，用一个相对链接说明现象。它只调用 Node 内置 API，无需安装项目或使用服务令牌。请在 Linux 临时目录中分别用指定版本运行。真实实验 B 另有两个消费者、CLI 和版本校验。

```bash
node --input-type=module <<'JS'
import { cpSync, mkdirSync, mkdtempSync, readlinkSync, renameSync,
  rmSync, symlinkSync, writeFileSync, lstatSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const base = mkdtempSync(join(tmpdir(), "nitro-copy-"));
const src = join(base, "source");
const link = "functions/app.func/node_modules/plugin";
try {
  const entity = join(src, "functions/app.func/node_modules/.nitro/plugin@1");
  mkdirSync(entity, { recursive: true });
  writeFileSync(join(entity, "index.js"), "module.exports = 1");
  symlinkSync(".nitro/plugin@1", join(src, link), "dir");
  for (const [name, options] of Object.entries({
    normal: {}, deref: { dereference: true }, verbatim: { verbatimSymlinks: true }
  })) {
    const dest = join(base, name);
    cpSync(join(src, "functions"), join(dest, "functions"),
      { recursive: true, force: true, ...options });
    const path = join(dest, link);
    const target = lstatSync(path).isSymbolicLink() ? readlinkSync(path) : "实体目录";
    const available = () => existsSync(join(path, "index.js"));
    const before = available();
    renameSync(src, join(base, "hidden"));
    const hidden = available();
    renameSync(join(base, "hidden"), src);
    console.log(process.version, name, target, before, hidden, available());
  }
} finally {
  rmSync(base, { recursive: true, force: true });
}
JS
```

看每行最后三个布尔值。`true false true` 表示目标仍依赖源目录。若一开始就失败，先检查夹具、权限和路径。这个小样例只测文件可达性，不能替代下面的模块解析实验。

### 4.2. 在真实项目里重跑

1. 使用独立 Linux 检出固定历史 SHA，校验锁文件哈希。记录 `node -v`、`pnpm -v` 与实际解析到的工具版本。仓库根执行 `pnpm install --frozen-lockfile`，进入 `docs/my-pull-requests` 执行一次 `pnpm run build:vercel`，保存子包原始输出。不要先执行包含搬运的根命令。
2. 在仓库外创建独占目录，每组分别准备干净的源和目标。把源用 `cp -a` 原样放进各组，保留完整 `.vercel/output`。A1、A2 用同一发布包的实际 CLI，显式指定独占实验根、源、目标。**命令默认清空目标，切勿复用工作区已有部署目录。** A3 按第 2 节逐项复制，仅增保留链接原文选项。
3. 对源和目标分别用 `lstat`、`readlink`、`realpath` 清点链接文本、目标边界和断链。对普通文件按相对路径和 SHA-256 比较。不要提前用跟随链接的复制或压缩方式把问题消掉。
4. 以空工作目录和新进程运行以下探针。`FUNC` 指向各组**目标**的绝对 `functions/__fallback.func` 路径。先保留源，再仅重命名该组原始输出，最后恢复并重试。三轮用完全相同的命令，失败也要恢复源。不要在真实工作区移动源目录。
5. 为排除解析回退，检查两个导入者得到的真实路径是否在目标内部。更严格时像 C 一样记录所有文件解析结果，禁止通过祖先目录、全局搜索路径或别的样本补包。保留路由首错及两个解析结果，不把只加载入口当作全站通过。

```bash
env -i PATH="$PATH" VERCEL=1 node --no-global-search-paths --input-type=module - "$FUNC" <<'JS'
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = realpathSync(process.argv[2]);
for (const [parent, dependency] of [
  ["octokit/dist-bundle/index.js", "@octokit/plugin-paginate-rest"],
  ["debounce-fn/index.js", "mimic-fn"]
]) {
  try {
    const from = createRequire(join(root, "node_modules", parent));
    const actual = realpathSync(from.resolve(dependency));
    console.log(parent, dependency, actual);
    if (!actual.startsWith(root + "/")) process.exitCode = 1;
  } catch (error) {
    console.error(parent, error.code, error.message);
    process.exitCode = 1;
  }
}
await import(pathToFileURL(join(root, "chunks/routes/api/contributions.mjs")));
JS
```

若 A0 就缺包，先查应用依赖声明、版本、别名和 Nitro 追踪。若仅 A1 在隐藏源时失败，优先检查复制语义。若所有副本独立运行都通过，再查平台上传、运行时版本、环境变量和实际 HTTP 路径。

<a id="history"></a>

## 5. 哪些历史故障值得重审？

### 5.1. 先把“用过工具”和“证实由它导致”分开

复查顺序是先按 Vercel、Nuxt、Nitro、缺包、搬运和链接找到历史线索，再回到故障前后的清单、锁文件、Turbo 任务和事故勘误。以下只引用可复核的工程证据。统计单位是版本中的调用配置，同一项目多个提交不能算作多次独立复现。

我从 npm 读取三个版本的发布归档，先按各自 registry 的 SHA-512 校验，再只读比较 CLI 编译结果。检查发布包可以避免拿今天的源码解释历史构建。

|                            发布包                             |    发布物中的复制代码位置    |                       对本次判断的意义                        |
| :-----------------------------------------------------------: | :--------------------------: | :-----------------------------------------------------------: |
| [4.24.0](https://registry.npmjs.org/@ruan-cat%2futils/4.24.0) | `dist/cli/chunk-46BA5ZMG.js` |             递归复制，未指定解引用或保留链接原文              |
| [4.25.0](https://registry.npmjs.org/@ruan-cat%2futils/4.25.0) | `dist/cli/chunk-46BA5ZMG.js` | 同样的复制选项，eams 三个历史快照的锁文件均匹配该包的完整性值 |
| [4.26.0](https://registry.npmjs.org/@ruan-cat%2futils/4.26.0) | `dist/cli/chunk-TAK3HUZX.js` |        增加可选解引用，默认仍关闭，未指定保留链接原文         |

上述比较是静态取证。Linux 上实际运行并完成四组对照的是 4.26.0。判断旧版本时还要核实当时运行的 Node、源目录链接形态和平台实际命令。

### 5.2. SmallAliceWeb 曾明确记录另一种“链接指回子包”

[2026-08-10 的设计复核](https://github.com/ruan-cat/SmallAliceWeb/blob/397f8598b5f219036034709336b87269fbd78cc9/reports/26-0810-vercel-output-move-script-design-review.md#L3-L9) 记录，`ai-rag-api` 使用 4.24.0，Nitro 生成的多个 `functions/v1/*.func` 指向共享的 `__server.func`。复制到根后仍指向子包构建路径，Vercel 无法识别这些函数。

这是本轮找到的**最接近的历史搬运事故**。链接所在层不同，后果也不同。该项目在函数入口目录就丢失了有效目标，贡献站则在函数内部的 `node_modules` 失去了依赖解析路径。[Vercel 规范](https://vercel.com/docs/build-output-api/v3/primitives) 允许多个路由用符号链接共用函数实现，发现链接本身不能判错。

[原始报告第 6.3 至 7.2 节](https://github.com/ruan-cat/SmallAliceWeb/blob/397f8598b5f219036034709336b87269fbd78cc9/reports/26-0810-vercel-pnpm-corepack-meta-fetch-fail-incident.md#L192-L215) 还区分了两次失败。先修复 Corepack 才能完成安装，之后才暴露函数链接问题。当时本地异步 `fs.cp` 解引用得到 5 个实体函数目录，该记录没有证明当次新脚本已经线上生效。异步复制的结果不能替代同步 `fs.cpSync` 的版本实验。公共工具在 [d0de2f59](https://github.com/ruan-cat/monorepo/commit/d0de2f59d0c9e4f9c27e90656abc8abba8ce0e88) 增加了解引用选项。

同仓还有一条容易混淆的证据。[ai-vue-doc 的 Popper 事故](https://github.com/ruan-cat/SmallAliceWeb/blob/397f8598b5f219036034709336b87269fbd78cc9/docs/incidents/26-0818-nitro-pnpm-alias-tracing.md) 在独立服务请求阶段已缺少逻辑别名。`9c3a3ce` 和 `ab78c80` 两个版本各只有一个包清单命中搬运命令，都属于 `ai-rag-api`。不能把 API 的搬运事故直接套到文档站。[当时的隔离验证建议](https://github.com/ruan-cat/SmallAliceWeb/blob/397f8598b5f219036034709336b87269fbd78cc9/reports/26-0816-fix-shadcn-docs-nuxt/next-steps/r02-isolated-nitro-output-smoke.md) 已指出原仓父目录可能让测试假通过。

### 5.3. eams 是优先复查对象，但仍有竞争解释

对 `packages/vue-element-cui-nuxt`，从根 `turbo.json` 的 `do-build-nuxt-doc` 追到子包 `move-vercel-output-to-root`，再查同一提交的脚本和锁文件。三个历史快照均有默认搬运命令，无 `--dereference`。再向前查下表中的三个候选父提交，也均有相同命令和 4.25.0 完整性记录。**调用链具备触发条件，尚缺这些故障版本的源隐藏对照。**

|                                                         时间与历史证据                                                          |                                               当年的有效观察                                                |       可用于重跑的修复前提交       |
| :-----------------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------------: | :--------------------------------: |
| 04-10 [VueUse SSR 修复 159fabd](https://github.com/ruan-cat/eams-component-lib/commit/159fabd0e4ff7f825b2c7b8099995083c35f348f) |            多版本 VueUse，调整 `vite.ssr.noExternal` 后恢复。要先看源函数是否已有正确版本及链接             |      `1b7778f`，即 `159fabd^`      |
|    09-01 [部署快照 306d316](https://github.com/ruan-cat/eams-component-lib/commit/306d3167976defb1db0819ca9e8de62f94280eff)     | `entities/decode`、VueUse、Popper 等先后出现，多个 manifest、别名、版本和 SSR 变量发生变化。该 SHA 是发布点 |    `d22d89a`，即首轮 `27cb1ae^`    |
|    11-12 [UI 链内联 6d99df1](https://github.com/ruan-cat/eams-component-lib/commit/6d99df11500ffd2216427a9fb1d049b616800492)    |       云端依次出现 ufo、hookable、Popper 缺失。内联后 Git 集成自建恢复，临时 prebuilt 工作流最终删除        | `c5529ec`，即 `6d99df1^`，建议先跑 |

[9 月归档](https://github.com/ruan-cat/eams-component-lib/blob/ed17a596e54f4b795f8da13f1a7ff3562d955b52/openspec/changes/archive/26-0901-fix-vercel-nitro-runtime-closure/tasks.md) 和 [本仓同期事故](../incidents/26-0901-init-shadcn-docs-nuxt-vercel-runtime-closure.md) 记录了 7 个 HTTP 请求验证。[11 月报告](https://github.com/ruan-cat/eams-component-lib/blob/ed17a596e54f4b795f8da13f1a7ff3562d955b52/docs/reports/26-1111-up/26-1111-nuxt4-dependency-upgrade.md#L218-L334) 提到本地 13 条 Windows 绝对链接，也明确纠正了“必须改用预构建”的阶段性判断。报告里的另一套 Linux 样本存在可移植相对链接，并不能说明 eams 每次回迁后的根产物依然保留相对链接。

**为什么当时要反复加配置？** 一个改动可以同时改变两个变量。

- `vite.ssr.noExternal` 改变 SSR 入口由谁转换。组件被打进上游 bundle 后，下游可能不再保留原来的裸包导入。
- `nitro.externals.inline` 改变最终服务端加载路径。内联导入者和插件后，运行时可能完全绕开对应链接。
- `overrides` 可能让多版本收敛到单版本，减少 Nitro 需要建立的链接，也可能修复真实的版本不兼容。盲目统一版本又可能破坏旧消费者的子路径导出。

因此，“加完配置就恢复”能证明这个组合有效，不能区分它修复的是源包缺失、版本不兼容，还是绕开了复制后的断链。反例也必须保留。旧报告里存在 Popper CJS 命名导出错误，SmallAliceWeb 更有 [单独内联 Element Plus 后构建内存超限的勘误](https://github.com/ruan-cat/SmallAliceWeb/blob/397f8598b5f219036034709336b87269fbd78cc9/reports/26-0801-nuxt-content-monorepo-build-fragility-incident-errata-26-0819.md#L28-L41)。这些问题不会靠保留链接原文自动消失。

### 5.4. 哪些旧事故不应计入搬运缺陷

- [11comm 的 H5 部署事故](https://github.com/ruan-cat/11comm/blob/461a3a088d19adebdffe64a809b1ef7884d796ed/docs/incidents/26-0709-vercel-monorepo-root-config-pollution.md) 发生在静态输出识别。该提交有 3 个包清单使用搬运命令，静态站与 API 的输入结构不同。不能将 `STATIC_BUILD_NO_OUT_DIR` 计作模块断链。
- [本仓 utils 缺 yaml，第 42–43 行](26-0812-monorepo-ci-build-cache-and-package-closure-incident.md) 属于发布包外部依赖声明不完整。即便一字不改地复制整个产物，也不能凭空得到一个从未交付的包。
- 安装阶段的 `ERR_PNPM_META_FETCH_FAIL`、构建阶段的 `traceInclude` 入口不存在、启动时的 H3 导出不匹配，分别核对安装器、追踪输入和版本。先确认故障发生时是否已经执行复制。

<a id="decision"></a>

## 6. 是否应整体升级 Node？

**不建议把这次事故作为所有仓库同时升级的理由。** Node 24.24.0 和 26.15.1 在默认模式下都把 12 条内部链接改写成外部绝对路径。升级可以改变显式解引用的行为，却没有消除默认模式的风险。

[Node #59168](https://github.com/nodejs/node/issues/59168) 记录了递归解引用回归，[修复 PR #65731](https://github.com/nodejs/node/pull/65731) 针对目录树中的嵌套链接，[26.10.0 发布记录](https://nodejs.org/en/blog/release/v26.10.0) 列出了这项修复。本仓 [12 月 26 日负控记录，第 13 行](../../openspec/changes/archive/26-1228-01-26-1225-migrate-tsx-to-vpx/agent-findings.md) 也记录了 24.24.0 上同一断言失败，旧加载器、新入口和 dist 一致。当时 8/9 通过，不应将遗留问题归咎于迁移执行器。

|          决策          |                       适用条件                       |                                    风险与验证                                     |
| :--------------------: | :--------------------------------------------------: | :-------------------------------------------------------------------------------: |
|    保留相对链接原文    |  源链接相对、目标在完整交付树内、复制后相对位置不变  | 本案优先候选。绝对链接不会自动变相对，越界和悬空链接需检查，另测 Windows Junction |
|       显式解引用       |         平台确实要求实体目录，且链接目标可信         |    在验证过的精确 Node 版本先试点。检查共享目录重复、体积、循环与外部文件带入     |
|       原地重命名       |           同一文件系统且下游不再需要原输出           |                      可能破坏 Turbo 缓存与后续步骤，本轮未测                      |
| 由平台直接消费子包输出 | 项目根、workspace 访问范围、框架预设及任务图均已验证 |                 可移除一次复制，需另开隔离 Preview 验证，本轮未测                 |

若确需升级，先选一个依赖解引用的应用，在相同锁文件、同一份构件上对比当前版与目标补丁版，再做完整安装、原生模块、构建与真实 HTTP 验收。先记录 CI、平台构建和函数运行的实际版本，再决定是否调整 `engines`。不要把本次两个精确版本的结果外推到整个主版本系列。常规安全更新仍按各项目维护策略执行。

### 6.1. 为什么已有单测还需要补充

[工具现有测试](../../packages/utils/src/node-esm/scripts/move-vercel-output-to-root/index.test.ts#L155-L195) 检查默认调用是否传入 `dereference: false`，另在显式开启时检查目标是否为实体目录。Windows 上 Junction 的表现可能与 Linux 软链接不同，历史 Node 22 样本中即使关闭解引用也可能得到实体目录。因此，不宜在所有平台断言“默认复制后一定仍是链接”。应增加与平台无关的行为断言：隐藏源目录以后，目标还能够从正确版本读取相同内容，并且真实路径仍在允许的交付边界内。

## 7. 下一次实验应该怎样推翻本报告的假设？

优先重跑 eams 的 `c5529ec`。先确认准确锁文件、版本、构建命令与失败路由，未复现时不称该提交已定责。固定源码及配置，只改变复制策略。用 `/`、表格页、Content 查询和故障导入者探针验证，逐条记录链接文本和真实路径。

- **A0 就失败**：对该错误，搬运不能解释最早故障。保留原有版本、SSR 或别名修复的调查优先级。
- **A0 通过，A1 隐源失败，恢复源后通过，A3 也通过**：定位到目标对源的残余依赖。还需将具体失效链接与当时调用栈对应。
- **A1 与 A3 都通过**：该样本不支持搬运解释，回查平台打包、缓存和运行环境。不可为了得到预期结论而删去配置或更换依赖。
- **只有部分入口恢复**：分别记录每条故障链。确认复制已正确后，才逐个尝试撤除应用补丁，每次只动一处并保留回退点。

公共工具后续验收至少覆盖相对链接、嵌套多版本、原有绝对链接、越界与断链、共享函数、重复复制、Windows Junction 和 Linux 真实函数。保留默认与显式选项两套测试。**本轮没有修改公共工具、命令契约、Node 基线或部署配置。** 现有业务修复与 [notes 自动验收](https://github.com/ruan-cat/notes/commit/1fde74c25c6e2fef5d72b37be3de13e600eb5be0) 应保持，直到有单变量证据支持移除。
