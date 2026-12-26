# 12 包配置减负复验

用户授权逐包精简，不将复杂度搬到其他文件，不改变公开契约；此前已通过范围与新候选分别核验。正式 manifest 与单锁不切换、未通过的任务不勾选。本轮使用 Node24.24.0/pnpm12.31.0/tsdown0.23.12，实际全 28 冻结且锁 SHA `a6c9119caea0054835a5248b78333b68daa5bc9d862dbd97aece8d67f8ddd21d` 未变。

| 包                      | 原配置 → 新配置行 | 新增辅助行 |  合计净变化 | 范围                               |
| ----------------------- | ----------------: | ---------: | ----------: | ---------------------------------- |
| utils                   |           307→178 |        102 |         -27 | 配置独立复验；正式迁移未做         |
| vitepress-preset-config |             54→16 |          0 |         -38 | 配置独立复验；既有宿主严格错误保留 |
| taze-config             |              18→9 |          0 |          -9 | 配置独立复验；缺模板既有红         |
| vite-plugin-ts-alias    |             19→10 |          0 |          -9 | 配置独立复验；旧宿主严格红         |
| vercel-deploy-tool      |             36→12 |          0 |         -24 | 配置独立复验；未真实部署           |
| skill-check             |             30→23 |          0 |          -7 | 配置独立复验；Creator 未切换       |
| docs-enhance            |            100→53 |          0 |         -47 | 配置独立复验；真实视觉未测         |
| claude-notifier         |           157→124 |          0 |         -33 | 配置独立复验；未真实发送通知       |
| domains                 |    tsup13→候选 84 |          0 | 0（未入仓） | IIFE 未绑定全局及浏览器未测        |
| commitlint-config       |    tsup11→候选 18 |          0 | 0（未入仓） | 严格声明红、新运行时缺许可         |
| vuepress-preset-config  |    tsup14→候选 84 |          0 | 0（未入仓） | 真实宿主及严格红                   |
| release-toolkit         |    tsup21→候选 45 |          0 | 0（未入仓） | 真实 watch 改善、严格新增错误      |

## utils

保留四组、三个 CLI、实际内联/声明边界及完整许可。移除手写版本/许可哈希表、路径重写、非公开合同的逐引用展示及 3 个固定版本默认项；`minify:false`、一次清理、CJS 不拆包、扩展和目标等非默认保留。新回归仅手工显式验收 tsdown 产物，不接入现有 tsup CI，不新增生产封装。真实命令在独占冻结工作树（临时外部固定工具仅作隔离试点）执行。

- 原 tsup、原 308 行候选、195 行候选的真实构建与装包通过；三真实 tar 独立执行者消费 27/27，原入口 4/4。第一次云机回收后精确复原 195 与回归源码，SHA 逐字匹配；新云真实 195 复建 33dist/74tar、整包 `470f89422b624112b1fc4845c1336c2e400946ed3010515dc08d3a588d68d6c9` 与上轮完全同。
- 最终 178 行真实 build0/5.224s、观察重复 build0/5.425s、两次 pack0/0.201s；整包 609153B SHA `8c95aefe36937464aa6d68eb7fe082f5f2d1c8e7479db6d77f735e6aa755f911` 两次相同。33dist/74tar 成员不变，除四份许可文本有意简化外 29dist/70tar 所有字节/模式逐一相同于 195 版；公开 JS、DTS、map 均保持。原入口 Vitest4/4，真实新回归 12map/56 源/31 实际第三方嵌入源/19 完整许可块/4 负控/repeat33。
- 实际正贡献 72 次、31 第三方/13 实际本地生成声明、三组生成 runtime 1139/1010/1139；各组 owner 匹配真实渲染与内嵌源码并集。真实生产 hook 2 正/6 负均按预期，缺许可/错 owner/映射异文/伪声明目录/越 workspace/同名异目录六负零 emit；普通非空篡改无法由动态读取本身证明来源可信，安装用冻结 SRI 并独立物理原件对照，不宣称任意后置篡改防护。观察图不冒称独立 CJS 声明 pass。
- 配置 SHA `5a8c997024b6d0fe5579b437d349f7c9daad6b8ce08b954413ce343ec5d914b0`，回归 SHA `ed2d267b68786dabd5f3924b1ecca26c13be6eef63bf613c8d6433430d64b502`；执行汇总 SHA `6d1b1dd7ab19a444cfc27cffecc15395963a33dee792755bbb3109ba21b40117`，图 SHA `778a05f95466a4dfe91cd73a78cc659144b6746ac78889b75b7c8f0ea0f7a6e1`，hook SHA `4fc4eb89e6ac95ff2cadfde46ecd396f3c60ac0513beea2d4494f231b9ae4a31`。仅保存轻量文本；云机可能回收原产物，不把摘要当可下载原件。未切换正式 manifest/锁，不代签 3.17/3.18 或视觉。
- 异人独立复核最终 tar 与实际图，许可 19 块及源字节相同；两个真实解包消费者各 4 次命令（11 个入口/API 断言及 3 CLI 帮助）8/8，实际输出逐项相等、stderr 空；仅本机回环环境，无发布。两个前置夹具因路由表空的误判未执行产品，修正为实际仅 lo/无路由才运行。正式全阶段不放行。

## vitepress-preset-config

删除 17 条已由清单 dependencies/peer 涵盖的重复正则及默认值；保留双入口、Node16、nodeProtocol strip、经典 tsc 声明和非默认 minify:false。原 54→16 行（-38），无辅助代码。没有更改公开源码/manifest、样式/类型入口或锁。

- 首次独立真实旧 tsup/原 54/简 15 build/pack 退出 0，4dist/25tar；三包真实 VitePress1.6.4 SSR 分别 49.991/57.289/54.295s，每场 70 资源、2figure/4 实际 SVG、2 静态 +1 动态表/checkbox/timeline/第二页/ElementPlus/RDI/Teek，4 SVG 和 2 CSS 实际字节摘要相同。3 个既有 iconfont 未解析告警保留。原/简有效模块图和 9CSS+1SFC 实际外置完全同。原/简/host-only 严格 NodeNext32、Bundler24 错误日志逐字节相同，未降 skipLibCheck。初次合成 host 禁真实 GitChangelog 导致缺 virtual 模块，仅夹具修正为真实插件及无 remote 合成 Git，原失败保留。
- 因云回收，最终 16 行（恢复非默认 minify:false）在新云重新核构建。原 54 观察 build0/5.224s，16 观察 0/4.617s 与 16 直接 0/4.418s，两版全部 4dist/25tar、真实模块图 13/11+1/1、9CSS+1Vue 边完全相同；三次整包 SHA `0361fdb05be903f42b6b5fb3274ad0256f63c1daeb256bad9a45520d202e99e9` 亦等于首次 SSR 原 54 实际包，故引用既有真实 SSR，不冒称再次完整 SSR。0 第三方正贡献，无新增许可需求。10 资源实际读取通过，独占真实 CSS 撤除 rc1 ENOENT 并恢复；严格 35=原 32+3 精确 TS2322，合法 fixture0 新增错误。异人独立复算整 tar、来源、资源和错误栈并签此范围。
- 配置 SHA `10c3b76607cb3b874f5a65aed6161c9b923d78fc6f7364c5cb369584945f6bcc`，比较 SHA `97a26b3a32214ab7b0e10d6c3fe56673a51485dfc33eb33d572663811bf6150b`，负控 SHA `fd62d2b3fed30c4b0e65d19fdbf2ac184c391efb703a389a6c46ac5597e3ce49`。不代签正式 3.11/3.12、真实视觉、Windows 或修复既有严格宿主问题。

## taze-config

18→9 行，净 -9 无辅助代码。去掉四个正则（实际 manifest 依赖及 peer 自动外置）、冗余默认及自定义扩展函数，显式 fixedExtension:false 保留.js/.d.ts、node16、经典 tsc、shims。真实冻结同一 importer 原/简 build0/4.012s 与 2.608s、pack0/0.202/0.201s，双方整包 7526B SHA `bd1d71dd3576cdcab067e0db9009d8c430added41076be56de37abf62c32c3ee`、9/9 成员和 2dist 全部字节 mode 同，实际模块图、CLI 外置相同，源码入口、0755/shebang、声明不变。实际解包合成 CLI 十场对照：help/version/坏参/init/缺模板退出 0/0/1/0/0，真实生成模板、已有脚本哨兵均正确；缺模板无实际文件却退出 0 的既有红保留。异人独立 6 场 help/version/坏参全部预期、两份实际模板相同。配置 SHA `28204d0423054790852bba8a0b90709f86a2250aed2df4aa909648f25e7877c7`、汇总 SHA `ad6a3d5b557be37260b33ab7b95ee5f0b7a13d88182bbd24c5af9c976b88adca`。不运行真实更新；未启 save-tool、未改正式 manifest/锁、不代签 2.1/2.2。

## vite-plugin-ts-alias

19→10 行，净 -9，无新增辅助。去默认与重复外置，保留 node16、minify:false、经典 tsc、fixedExtension:false 以及旧不拆包边界。真实同冻结原/简构建 0/3.420、2.840s，pack0/0.202s，各 2dist、6tar 及真实模块图逐字节 mode 一致，完整 3679B tar SHA `e14aecc69cb3ce1f9e682ab032d0f48303bda2a463476141dd92327e43dd64df` 相同。JS 仅 upath/load-tsconfig/consola 外置，DTS 仅 vite。首次缺文件负控因只读 Node 权限被拒属于夹具，保留；改成独占实际存在但缺 paths 配置，对两版真实别名解析、缺 paths、缺 consola 负控，TS5.9.3 skipLibCheck=false 正 0 坏 rc2 同 TS2322，哨兵不改。独立两版合成多别名/无 paths 2/2 输出相同；额外真实 Vite6.1.6 加载 Rollup native addon 被权限拒 ERR_DLOPEN_DISABLED，未解除保护、未到插件，不计新宿主成功。保留既有 Vite6/8 与 Vite8+TS4.9 宿主严格红边界，不代签正式 2.9/2.10。配置 SHA `e00d1cfd150667eced39a358384cfac00219803abdecf0227494827025b38f55`，摘要 `1697de58c61d0ee5163c4f265a654311c041f8bd40dd0d3a5c7b401a0269b8ac`，实测复验 `0b8b8591b269c77f705087962eb814631caa89e8f72d6b51f91dc06ee5dc98e6`。

## vercel-deploy-tool

36→12 行，净 -24，无新增辅助。去默认及清单已声明依赖的重复外置，保留 node18、minify:false、经典 tsc、声明不出 map、独立双入口不拆包、shims 及.js/.d.ts。真实原候选首次 build0/6.221s 但夹具 dist→pack 权限差假设未定位、原包保留；同一冻结原重取 build0/5.213s 和简 0/3.409s、pack0/0.202s，三次真实完整 49675B tar SHA `f5fb63373c04bdaa6cf99d729265af15fae94c56051f019e63f5b1373ec24050` 相同，33 成员/4dist 逐字节 mode/type 一致。真实 graph 仅 index.d.ts 6 条内部 renderedLength 略变（136→135、178→177、261→258、414→417、89→90、85→86），实际 DTS 和模块/导入/导出/JS 图不变，不声称原始图完全相等。真实 18 消费：无可选 vercel 安全导入 13 导出，help/version0、坏参 1、fresh/force 缺模板 1 零写、已有 no-force0 无改、严格正 0 坏 2 准确 TS2322；异人实际安全消费者 8/8 输出相同。无真实部署、init 只针对合成 tmp、未读真实.env。实测配置 SHA `298f2df7f60463e8c03f0b1c724798ae0ced439edab1d81aa9e591df05fbbb95`；提交仅一条说明翻译中文，其余字节逐一相等，提交源码 SHA `866fd7b1815b8a1ef6e77a923e6232a4119a0dd8fbab60b01146f15c36e1597a`（注释变化未重复构建）。汇总 SHA `f5b3f160b7264fb9b08e1223b1529190ab3864e9260fd5b2501934383fd6ec47`，真实图差异 SHA `709de076843a2b5fab1a4005d372367be22275cf8c0d93ec67d48f630726b2da`。不代签 3.5/3.6。

## skill-check

30→23 行，净 -7 无新增辅助。移除固定版本重复默认与 Node builtin 的显式 neverBundle；独立双入口、不拆包、onlyImport:[]、真实固定 fdir 转换、shebang/banner、声明/后缀及许可守卫全保留（源转换是已证真实兼容需求，不挪至别处）。实际原/简 build0/4.020、4.648s，pack0，4dist/25tar 完全同，整 311993B SHA `f589a59bc44607bd8fa74336a495449f351a701079dab23dccb2b5ef1de1d853`，实际真实图所有 bare 均 Node builtin，动态 import/require 无非内置外部。两真实包各 7CLI+4API 共 22/22，12 外部哨兵 0；固定 fdir 源变、移除变换、额外 runtime 三实际负控均拒，TS5.9.3 strict 正 2/2 rc0、坏 2/2 rc2 各 TS2322/2345。独立复验两真实 tar25 项同，实际源/许可证 14 项哈希相同；新消费者完全无 node_modules 的 4 命令每版共 8/8 预期 0/0/0/2（真实 checkSnapshot/glob/缺证据），输出 SHA 逐项同，CJS 外部探针 0。配置 SHA `ac96821a0b572fa2ab553c0ea3efe5ad5a0666ae362f3fafbc78db360259668a`、汇总 `99f1e066ca24f91eb445d8499496e016e6098553c96e5c2c1dde58f9e5037340`。未改正式 manifest/锁或 Creator 生成器/产物；不代签 4.1–4.5。

## docs-enhance

100→53 行，净 -47 无新增辅助。删除清单重复外置与默认，保留真实 DiagView 内联/许可、React use client、onlyBundle/onlyImport、声明及资源；Rolldown 真实正贡献才输出完整真实两许可，不保留固定版本/哈希表或逐引用说明展示。真原/简/观察 build0/3.606、3.611、4.213s，pack0；30dist/56tar，除 THIRD-PARTY-BUILD-NOTICES 外其余 29dist/55tar 逐字节 mode 完全同，新/观察整 168213B tar SHA `c7a6d5371fecbd436e947ffc7e970604539ba40f6e8f1f007ba118aacac45f8b`。34 实际正贡献、7 实际锁定 DiagView 物理模块，0 其他第三方、真实 400B Rolldown runtime；官网完整两许可及原 DiagView MIT 原字节均完整，9 公开 exports/CSS，React 首句 use client 不变。AST 两版 18JS、37 相对边闭合、23 个实际 literal dynamic site，无新增未知外置；独立 Markdown 真实两 tar2/2（表格、亮暗图、非法图源码回退），实际 HTML/CSS 逐字同。简单 stateDiagram 首轮误设回退，两版均渲染，另非法图验证原回退，保留误设。真实 hook 正 1、无 runtime/零贡献 2 不 emit、缺 LICENSE/空白/软链/缺补充许可/错版本 5 负 0emit；非空后置改文动态读取可 emit，独立原字节比对拒绝，明确信任边界。原 4 源 108hunk 真实 patch SHA 与锁一致，GNU reverse 首轮 2 hunk 不匹配、过时 index 头 3/4 后像，未伪称新逆向全部通过；引用已验 REAL20 四前像及本轮 55 非 notice 全同。若改变 patch 重新验证。配置 SHA `ccff93acd17d322148c75e0e426ae762d52e66d705a6fdfecc8eb45f8bed4338`、汇总 `f534056be0b9f48612b6d70179e9aebeaed0e5e12ffd674dcec482a80588e94a`、图许可 `145589545ccda91c7518373f9a147a89464ea63f90e953f7a22a6e8b6d92371f`、hook `bd32a930dd3423db10d8e2701caae2cd7c1c988cf98b70e9e7d7e40e65998e17`。未重新跑全 strict 或真实浏览器，未改正式 manifest/锁，不代签 3.8/3.9/6.x。

## claude-notifier

157→124 行、净 -33、无辅助。删除固定版本/许可哈希表及四个重复 manifest 外置表达式和默认；保留两独立 CJS、node18、minify:false、named、声明和 onlyBundle/onlyImport、自有 regular 素材树与目录 watch、清理策略及实际完整许可。剩余逻辑各项承担真实素材/监听/声明/许可，独审不建议为了行数损害现有证据或搬家。真实同一冻结原 157 构建 0/4.814s、简 4.610s、简直接 2.811s，全部 pack0，实际 13dist/39tar（以本次原包为分母不套旧历史 38），三整包 SHA `55cf6079cf73755011b7f084709ce838173a115faa27b6e19ab489f252708447` 完全同。两 CJS 真实模块图同，runtime 各 1010，外部仅四个清单依赖、7 真实素材以及两完整许可和动态摘要原字节同。真实两包 27 exports 及纯 API，根和 6 命令 help14/14 同、缺真实 node-notifier rc1；异人新独占只读消费者 8/8（含缺外部、只读权限禁止 child/write），未真实发送通知/播放/读取真实配置。实际 watch5/5：冷、源变/CLI 声明保持、已有素材、新目录、恢复；SIGINT -2 无残留、删除素材直至普通 clean 仍旧留的原边界保持、普通 clean 复建字节同、copy 软链接拒。真实许可 hook 正/无 runtime 正常；缺 MIT、空 THIRD 各 1 零 emit；非空后置异文会 emit 而独立原字节对照明确拒绝，不宣称动态读文件能防任意事后篡改。固定官方源/实际图/原件复核。候选 SHA `9c3b316777bf12a1908d313314b4e68ddfb884d4d02778e032ec4cfffd95499e`，汇总 SHA `8817ab66cb2cb2df467dd7eef32469ef23d4709f2ea095891a91100120c09da4`，watch `294b3d7b9d457506302ac0a1fba397fc449434ba243f7fd72fa1294db07bd6e5`、hook `62bc41705719fefbc8944296ef0188d5c2e6ae3d06c879c066f6d4507964fe62`。不代签 3.2/3.3、正式迁移或 Windows 真实通知。

## 未放行的四个包

四包以前未在 Git 跟踪 tsdown 候选，私有旧候选已随云机回收，无法冒称恢复。此次使用实际旧 tsup、manifest 重新设计并实测；表格中列旧 tsup 和本轮未通过候选行数，Git 实际净变化为零。12/12 均真实尝试，8 个已追踪候选独立减负通过并集成。正式包转换不等同于减负验收。

### domains

原 tsup 13 行，本轮新 84 行（未跟踪、三格式及实际许可必要逻辑）。真实旧 8 dist/17 tar，初版默认新 index.iife.js 与原 index.global.js 不符，局部恢复文件名一次真实 4.416s build/pack0，新 8 原文件+实际完整许可/18 tar，111167B SHA `d18166ea06fec7c8753bfa3493c6ead198a6ac30cc93018b867f9f04b03c71dc`。独立 Acorn 静态验证：原 IIFE 0 个显式实参，新 5 个未绑定实参 node_util/node_path/node_process/node_tty/node_readline，包内没有定义。未执行 IIFE、未以 Node VM 冒充浏览器。官方 Consola 3366B、Rolldown LICENSE 1302B 和 THIRD-PARTY-LICENSE 28720B 原文字节均完整，五个 Consola 映射源逐字一致。两版 ESM/CJS 实际 21 项目 49 域数据相同、严格正 0 负 2，异人实际 4/4：两个消费者正常，两个缺 consola 真 rc1，未访问真实域名。候选 SHA `5a7234eb4b2add6413208231a2035db4be90c395a3785af0f1d81b4f9df7a5ed`，执行汇总 `75cdc7f544f60d794940b5167e708691a4912ec146ed2a3560d66a44e9d71881`。本轮候选许可仍含固定三份 SHA，因 IIFE 红不晋升；后续若解 IIFE 再进行动态真实许可减负，不删必要许可。1.2/2.3/2.4 未签。

### commitlint-config

原 tsup 11 行、本轮 18 行未跟踪候选。真实旧/新 build 6.020/3.814s、pack0/0，四个原 dist 路径保留、无共享 chunk、非 dist 字节/mode 同；真实 14 场安全纯 CJS/CLI 消费、15 导出及合成 init。strict 正两版 rc2 同 4 诊断：dev-only pkg-types TS2307、cz-git/inquirer TS7016×3；坏导出额外 TS2614。历史 REAL16 实际异人 40/40 观察和 runtime32/32，但 strict 正 0/4；不把临时补依赖或降低 strict 当作修复。本轮新 cli/index 各 1010B 真实运行时缺完整许可；拟按实际模块贡献仅动态核官方 Rolldown 物理来源与完整 LICENSE/THIRD-PARTY-LICENSE，缺失拒绝，按入口唯一 notice。启动前 transport 断开、未执行，不冒称许可通过。初版实际执行汇总 SHA `fdfabaca90f445953d3c2447191f65f4f3f5e8133720499d75c4211a37d39df2`；初稿候选 `787afd19457a365cd561f6b8416f3a9efec88a39214a73b1b313ece0a7d2e7e0`。云机后续回收，异人本轮只能核既有真实证据和当前回执，未重复独立包运行。2.5/2.6/2.7 不签。

### vuepress-preset-config

原 tsup14 行、本轮 84 行未跟踪候选，不冒称旧候选复原。真实旧/新 build1.403/0.604s、pack0，18→19 成员、2→3dist（仅新增许可 notice），16 非 dist 逐字 mode 同；两 map 97/97 源（96 Lodash+ 自身）原文同，实际 96 正贡献，完整 MIT1952B SHA `f71e8ed126b46346494aad5486874cd8f0aafe95092ed67d2e3cb6110f939abc`。真实 hook 缺/空许可、map 异文、未知 runtime 四负零 emit，后置非空异文由独立官方原件参考拒绝；没有任意事后篡改可自动检测的保证。实际旧/新 packed import 及完全独立 Hope direct import 均 rc1 缺 helper getRootLang；异人直接导入实际 Hope 再现同错误（非权限阻断），本轮不重跑已证同一根因的旧 SSR。strict 三组 23/22/24 旧新日志逐字同且坏 2 条准确诊断，旧公开依赖缺口保留。候选 SHA `25785b20c695215419cd7f7d8df578799e4097cd65f2508b008b6c1ba9603fc2`，执行检查 SHA `e38efaa09c6a1b0a83edb2c9a6a99c73e278d74b902a45d615a6dcdb507b3bfd`。3.13/3.14/3.15 不签。

### VuePress 宿主独立正反控（不代签）

原生 GPT-6.2 Astra X High 独立复验：官方 [Hope rc73 发布锁](https://github.com/vuepress-theme-hope/vuepress-theme-hope/blob/v2.0.0-rc.73/pnpm-lock.yaml) 对应 helper rc80。Node 24.24.0 使用本机冻结的 Hope rc73、helper rc80/rc143，pnpm SRI 索引与锁一致；实际 SHA512 逐字节核对载荷分别 1065/119/38 个（不计生成的 node_modules）。官方 npm tar 本轮重新获取超时，未重新验远端原件。独立 ESM import 两个 helper 均 rc0；rc80 的 getRootLang 是 function（60 exports），rc143 为 undefined（62 exports）。

在两个独立新进程，测试专用 Node registerHooks 仅重定向 Hope lib/node/index.js 直接导入 @vuepress/helper 的一条边，其他解析不变：rc143 命中一次且 rc1（缺 getRootLang）；rc80 命中一次且 rc0（hopeTheme 为 function）。首轮夹具误匹配 0 次，排除后才取得此对照；不是正常安装解析。可复核入口（路径变量为各自冻结实文件的 realpath）：

```sh
node --input-type=module -e 'import {registerHooks} from "node:module";import {pathToFileURL,fileURLToPath} from "node:url";const [host,helper]=process.argv.slice(1);let n=0;registerHooks({resolve(s,c,next){if(s==="@vuepress/helper"&&c.parentURL?.startsWith("file:")&&fileURLToPath(c.parentURL)===host){n++;return {url:pathToFileURL(helper).href,shortCircuit:true}}return next(s,c)}});try{const m=await import(pathToFileURL(host));console.log(n,typeof m.hopeTheme)}catch(e){console.error(n,e.name,e.message);process.exitCode=1}' "$HOST_REALPATH" "$HELPER_REALPATH"
```

这只验证真实宿主导入差异，未重装、未改依赖/锁，也未执行 SSR 或浏览器；不代签 3.13–3.15。正式修订仍需独立验证整个依赖闭包、严格声明和真实构建。

### release-toolkit

原 tsup21 行、本轮最终 45 行未跟踪候选。首 45 行多输入配合 codeSplitting:false 实际 INVALID_OPTION；拆独立入口后生成声明的 dev-only @changesets/types 触发 onlyBundle[]，第三仅声明显式外置、不增加公开依赖，真实旧/新 build5.209/6.221s、pack0。24 构建产物、26tar 成员（18dist，既有规则排除 6 测试成员），8 非 dist 逐字同；旧包 SHA `3d07d9c23ad0aefa92d42834c92b9f70b2144fdaf9b297dd5b8d64260eff3970`、新 `024f31beca8c557208de6e2bbc096c946659b1f78fa3afa7140b012a65ba6eb1`。原四入口双格式，仅根 CJS define import.meta.url=undefined 维持旧根 guard 不可达，ESM 保留真实 import.meta.url；从未 import 或执行 root/sync/release。真实纯 plugin formatter、runner 两版 16/16，独立 4/4 安全样本，归档 6maps 原 15/新 14 实际本包来源且字节相等。strict 正旧 13→新 15、坏 17→19（4 条故意错）；根 .d.ts/.d.cts 新增两条缺 @changesets/types 的 TS2307。

watch 首轮测量器枚举与读取间遇瞬时 FileNotFound，保留失败并仅修稳定采样。旧实测初 24/7.901s、test/plugin 各 22s 未观察到目标 JS 标记，最终 24 真实恢复，不计旧本轮 watch 通过。新初 24/5.856s，test 变 2.085s 仍 24 且 8 声明在，双 runner 真实 15/16 rc1，到恢复 1.825s 双 16/16；plugin 变 3.276s、实际语法错误 0.201s watch 仍存活，最终 24 逐字恢复 7.699s，两组 -15 无残留。异人复算 38 观察事件、25 JS 重建事件/8 唯一运行文件，以及 51 条正贡献全自身源；runtime ID 存在于观测字段但真实运行时模块正贡献 0，无新增第三方 runtime 许可。真实改善不能抵消严格新增错误。

最终候选 SHA `891e8d855ce34ed2cb7a9187ed955d602d77c82bb9cdae48750e6e0ee49fa726`；build 汇总 `d6defb64a80a5cea9a676023c84ef113a0ae26b2ded25f4fadb813b31e888c8d`；consumer/strict `2c07894f387f6cf9aaaf0111b5a05160b01f90dcd9c60ed5b9a21ceeae999761`；watch `c8006d24ecda058e54b2f0138a73ce4de7d88d819776ea4ba254e8b6f8901553`；graph `1f845ee54a9ef444c40d55d98c9854beebe30f68f52540209ae79360e598e1c0`。2.11/2.12/2.13 未签，不入 Git。

## 总结与剩余正式门禁

**12/12 逐个真实尝试，8/12 已独立减负通过并集成，4/12 真实反例未放行。** 生产配置净减 296 行、102 行必要显式回归，整体净减 194 行（不含记录实测的 Markdown）。不提交失败候选、二进制或压缩包。正式 142 任务仍 46（38/42、8/48、0/52），正式构建迁移 0/12，锁 a6c9119c、manifest 及原 tsup 不变。用户要求的其余独立减负已经逐个复验，未降低公开兼容门禁。

后续正式迁移不能用盲锁覆盖：12.31.0 实际 peer 共享锁仍有无关漂移，Taze 单锁 CLI 工具模式是尚未授权的窄试验，须证实际隔离 TS 5.9.3 及 27 非目标闭包全同。真实生产三站 Dot 本机 Chromium 缺底层二进制、官方 Chromium151 下载超时、托管浏览器访问真实 Shell 回环被拒；没有授权新 CI、暴露服务或替代环境。无独立可验收的剩余工作时保留当前断点，不重复已过或已知同条件失败测试。
