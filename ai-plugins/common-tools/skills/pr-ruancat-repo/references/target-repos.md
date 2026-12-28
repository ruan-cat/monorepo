# 目标仓库清单（可维护）

本文件是 `pr-ruancat-repo` 技能唯一的仓库清单，也是仓库名到本机目录的唯一登记处。

本技能允许在这里记录大多数容易过时、冗杂的仓库地址，包括硬编码的 Windows 绝对路径。路径变了就改本文件。`use-memorix` 和其他技能只读本文件，不另抄一份地址。

任何路由都可以读本文件，包括没有开 PR 的时候。读本文件是在取本机路径，不是进入 pull-request 流程。

`use-memorix` 做跨项目 observation 检索时，直接读「本地目录」列，包括「启用」为 ❌ 的行。「启用」只控制批量操作。格子是 `未检出`，或磁盘上已经没有这个目录，就跳过该行。

**目标分支**：不按仓库配置。各仓库 PR 的目标分支由 `SKILL.md`「阶段 3」中的**全局分支探测规则**决定（`dev` → `main` → `master`），本表不重复维护。

## 默认批量 PR 仓库

路径用正斜杠。`未检出` 表示这台机器上目前没有可做 `--cwd` 的 git 根。检索和批量修改都跳过，不要猜一个旧目录。

| 优先级序号 | repo                                       | 启用 | 本地目录                                           |
| :--------: | :----------------------------------------- | :--: | :------------------------------------------------- |
|     1      | `ruan-cat/notes`                           |  ✅  | `D:/code/ruan-cat/notes`                           |
|     2      | `ruan-cat/resume`                          |  ✅  | `D:/code/ruan-cat/resume`                          |
|     3      | `ruan-cat/monorepo`                        |  ✅  | `D:/code/ruan-cat/monorepo`                        |
|     4      | `ruan-cat/12psi`                           |  ✅  | `D:/code/ruan-cat/01s-12psi`                       |
|     5      | `ruan-cat/11comm-app`                      |  ✅  | 未检出                                             |
|     6      | `ruan-cat/11comm`                          |  ✅  | `D:/code/ruan-cat/01s-11comm`                      |
|     7      | `ruan-cat/10wms`                           |  ✅  | `D:/code/ruan-cat/01s-10wms`                       |
|     8      | `ruan-cat/09oa`                            |  ✅  | `D:/code/ruan-cat/01s-09oa`                        |
|     9      | `ruan-cat/08mes`                           |  ✅  | `D:/code/ruan-cat/01s-08mes`                       |
|     10     | `ruan-cat/SmallAliceWeb`                   |  ✅  | `D:/code/ruan-cat/SmallAliceWeb`                   |
|     11     | `ruan-cat/mall-nuxt`                       |  ✅  | 未检出                                             |
|     12     | `ruan-cat/learn-nitro-starter-with-vercel` |  ✅  | `D:/code/ruan-cat/learn-nitro-starter-with-vercel` |
|     13     | `ruan-cat/eams-component-lib`              |  ✅  | `D:/code/ruan-cat/eams-component-lib`              |
|     14     | `ruan-cat/gzpc-big-screen`                 |  ✅  | `D:/code/ruan-cat/gzpc-big-screen`                 |
|     15     | `ruan-cat/dfsw-assets-admin`               |  ✅  | `D:/code/ruan-cat/dfsw-assets-admin`               |
|     16     | `ruan-cat/stars-list`                      |  ✅  | `D:/code/ruan-cat/stars-list`                      |
|     17     | `ruan-cat/hzx10`                           |  ✅  | `D:/code/ruan-cat/hzx10`                           |
|     18     | `ruan-cat/rm-monorepo`                     |  ✅  | `D:/code/ruan-cat/rm-monorepo`                     |
|     19     | `ruan-cat/common`                          |  ❌  | `D:/code/ruan-cat/common`                          |
|     20     | `ruan-cat/qq-bot-task`                     |  ❌  | `D:/code/ruan-cat/qq-bot-task`                     |

五个仓库的目录名带 `01s-` 前缀：`08mes`、`09oa`、`10wms`、`11comm`、`12psi`。其余已检出仓库的目录名等于仓库名。

## 维护约定

1. 新增仓库：直接在表格末尾新增一行，`repo` 必须用 `owner/name` 格式，并写上本地目录或 `未检出`。
2. 临时停用：将“启用”改为 `❌`，不要删除历史条目。
3. 若需变更**目标分支探测策略**（例如调整 `dev` / `main` / `master` 的优先顺序），只改 `SKILL.md`「阶段 3」，**不要**在本表增加 per-repo 分支列。
4. 用户指定仓库子集时，运行时只处理“用户指定集合 ∩ 启用仓库集合”。
5. **优先级序号（重要）**：表格中各行的**上下顺序**由维护者人工排定（表示批量 PR 处理顺序或业务优先级），**不得**在「修正 / 重排序号」时移动行或改动 `repo`、启用列、本地目录列。若序号出现跳号、重复，只需在**保持当前行顺序不变**的前提下，将「优先级序号」列自上而下改为连续正整数 `1、2、3…`；新增行接在表末时，序号接在最后一行之后递增。
6. 本地目录允许写死，也允许过期。发现路径不存在时，把该格改成 `未检出`，或改成新的绝对路径。不要把同一份地址抄进 `use-memorix` 或其他技能。

### 给自动化助手（含 AI）

整理本表时：**只重写「优先级序号」列**，自上而下编号为 `1…N`；**禁止**按数字大小重新排序表格行。若需调整真实先后顺序，应由维护者手动调整行位置后，再按上一条规则重编号。
