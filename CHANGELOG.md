# Changelog

## v1.4.0 — 新卡「习惯打卡」+ 护栏收尾

### 新卡：习惯打卡（`habit`）

- **卡片**：一行一个习惯（表情 + 名字 + 连续天数），右边圆圈点一下就是今天的打卡；标题写「习惯打卡 今天 2/3」。
- **详情**（对齐倒数日的三栏）：左「习惯列表（本周 n/目标）+ 新建」、中「最近 28 天格子，点格子补卡/取消」、右「连续 / 本周 / 总计 + 改名 / 每周目标 / 删除」。
- 只存"哪些天打过卡"（`YYYY-MM-DD`），连续天数与本周次数都从日期算，不存派生值；状态跟着工作空间同步。
- 首次使用预置三个习惯（喝水 / 阅读 / 运动），空态给引导文案。
- 新增回归 `shot-habit.mjs`：预置习惯 → 圆圈打卡 1/3 → 刷新后仍在 → 28 格 → 格子里取消。

### 护栏收尾

- `docs/ROADMAP.md` 勾掉两项已实际完成的（截图回归进 CI、样式验收 0 行），并更新实测数字。
- 新卡 checklist 正式搬进 `docs/ARCHITECTURE.md`：12 步，每步对应哪道守卫，附"不要做的事"（自建观察者、渲染期写文档、照片卡背景挂布局类等）。
- 词条 660 ×2、卡片 20 张、浏览器回归 19 个；入口 649.5 KB（gzip 213.2 KB）。

## v1.3.1 — 文档与集市描述同步

- **安装说明改对了**：中英文 README 都改成「思源 → 设置 → 集市 → 插件 → 搜「思页」→ 安装」，删掉"下载 zip 手动拷到 data/plugins"的主路径；源码构建只作为开发用折叠说明保留。
- 首页那句"尚未发布过任何版本"已过期 → 改成"1.1.0 起上架"，并写清数据与收藏目录。
- 卡片清单标题改为 **19 张卡片**；设置项补上「卡片下方显示标题」。
- 集市描述（`plugin.json`）从"16 张卡"更新为 **19 张**，补上快速搜索 / 条件文档与"标题在卡片下方"。

## v1.3.0 — 标题外置 / 新卡自动上桌 / 添加与整理统一 / 布局与间距整理

这一版把"卡片长什么样、怎么加、加在哪"收成一套规则：标题挪到卡片外、卡片骨架统一、添加卡片与一键整理共用一套摆放，新版本新增的卡自动上桌。

### 卡片下方标题

- 标题从卡片里挪到**卡片下方、独立于卡片之外**，卡片内部不再占一行 → 同样的格子里能多看一到两行内容。
- 两层结构：**卡片名（13px / 600 字重）+ 状态（11px / 略淡）** —— `日历 29 · 周日`、`天气 北京 · 16° · 多云`、`条件文档 7 天没更新 · 2 篇`。
- 没有状态的卡（快速搜索 / 番茄钟 / 思源块…）只显示名字，不再出现"什么都没有"的卡片标签。
- 标题画在独立覆盖层（`.desk-caption-layer`，`z-index: 6`），**不参与布局、不改卡片尺寸**；颜色与阴影跟随时钟日期，主题背景下自动换成正文色。
- 设置项 **组件设置 → 布局 → 卡片下方显示标题**（`appearance.cardCaptions`，默认开），开关单独一行、带说明。

### 新增卡片自动上桌面

- `desk.known` 记住"认领过"的卡片：**升级后新版本新增的卡会自动补一张到桌面**，用户删掉的**不会**再回来；二次启动不重复添加。
- 全新安装时默认桌面已经摆好，不会一次性塞满所有新卡。
- 存储恢复补上 `known` / `cols`（之前只恢复 `cards`，导致每次启动都重新认领）。
- 新增回归 `shot-adopt.mjs`：老桌面补齐 19 张、二次启动不重复、`known` 里的卡不复活。

### 添加卡片 = 一键整理

- `addToDesk` 不再自己算"追加到最下面一行"，改为**先放左上角再跑 `flowDesk`**——和「一键整理」共用同一套摆放，删掉了一套独立的定位逻辑。
- `DeskShell` 在每次尺寸变化时把当前列数写回 `desk.cols`，添加卡片直接复用。

### 样式继续收敛

- 新增共享骨架 `desk-card-col / head / name / count / body / rows / row`、`desk-pane-col / main`、`desk-inline / stack`：列表型卡片只写"本卡独有"的部分。
- 两张新卡：快速搜索 92 行、条件文档 74 行（原文 433 行），条件文档卡片外壳完全用骨架。
- 删掉日记 / 备忘的标题行样式（`dl-head` / `dl-title` / `dl-meta`、`mm-head` / `mm-title` / `mm-count`）。
- 词条 643 ×2；8 道护栏 + 18 个回归全绿。

### 真机三处修正

- **日历卡**：月历改成按卡片高度铺满（`grid-auto-rows: minmax(0, 1fr)`、格子不再强制正方形），宽扁卡（10×5 / 12×4）里星期行不再被顶出卡片。
- **每日英语卡**：朗读键之前被正文层（`z-index: 1`）盖住，点它等于点卡片 → 弹出详情。现在按钮提到 `z-index: 2`；同时 `CardFrame` 的"可交互元素"判断**改到捕获阶段**（按钮点下去会立刻重渲染图标，冒泡到卡片时已认不出祖先），点播放只播放、不弹窗。
- **天气卡**：一个地点都没设置时，启动播种北京（`seedWeather`），卡片与标题直接显示北京，不再卡在"加载中"。
- **撤回卡片级的 bleed / inset 改动**：那批类把照片卡的 `.desk-photo` 背景层从 `absolute` 改成了 `relative`，导致一言 / 英语 / 诗词的句子与封面错位；现已全部撤掉，卡片恢复原样。
- **详情弹窗的间距才是要修的地方**：
  - 日历详情：星期行加上间距、字号 12px 与更高对比（不再像被"切掉"）；左侧黄历条目间距 `0 → 6px`。
  - 倒数日详情：左侧分类竖栏条目间距 `0 → 6px`；右侧"天数"行间距 `0 → 4px`。
- 倒数日详情（**主事件图与下面的日期贴在一起**）：`.cd-items` 与 `.cd-scroll` 是同一个 `<ul>`，原来那条"后代选择器"根本匹配不到 → 间距/内边距全丢。现在改为作用域规则：条目间距统一 `8px`，左右下各留 `12px`。
- **卡片下方标题重新设计**：改成"卡片名（主）+ 状态（次）"两层 —— `日历 29 · 周日`、`天气 北京 · 16° · 多云`、`条件文档 7 天没更新 · 2 篇`；字号 11 → 13px，名字用 600 字重，状态稍淡。没有状态的卡（快速搜索、番茄钟、思源块）只显示名字，不再让人猜。
- 天气卡：内边距 `6px → var(--c-pad)`（10px）、间距 `2cqmin → var(--c-gap)`（8px），右上角"添加/管理地点"不再贴边。
- **天气卡内容密度**：断点阈值按"内容盒"重算（宽度 120 / 高度 120），8×6 这类卡现在同时显示 **逐时 4 列 + 未来 4 天**（原来只有温度和一行日期）；逐时最多 6 列、未来几天窄卡 4 列/宽卡 6 列，列宽用 `minmax(0, 1fr)` 不再挤在一起。
- **地点侧栏**：`.wx-locs` 原规则在文件末尾被写坏（多余的 `}` 与裸选择器），导致列表没有间距、`.wx-loc-acts`（定位 / 删除）间距为 0；现已改成正常规则：列表条目间距 6px，悬浮动作间距 4px，与搜索框、定位按钮之间统一 10px。

## v1.2.0 — 新卡：快速搜索 / 条件文档 + 卡片联动

这一版把桌面从"看信息"补成"能找、能筛、能联动"，并统一了卡片内的输入交互。

### 条件文档卡（阶段 3）+ 卡片内交互统一

### 卡片内输入统一（一次改框架，所有卡受益）

- **规则挪进 `CardFrame`**：点卡片里的「输入类」元素（`input` / `textarea` / `select` / 链接 / 可编辑区）不再打开详情；需要整块不展开的区域加 `data-no-expand`（番茄钟、图文卡的悬浮操作条）。
- 备忘卡的输入框不用再单独写 `.stop`——和快速记录、快速搜索三处行为一致：**点输入框只聚焦，回车才写**。
- 新增回归 `shot-card-inputs.mjs`：备忘 / 快速记录 / 快速搜索的输入框、番茄钟按钮都不弹详情，点卡片正文仍打开详情。

### 条件文档卡（`condition`）

- 把一次查询固化成一张卡：内置 **7 天没更新 / 没有标签 / 今天新建** 三套视图，也可以自己写。
- 卡片：当前视图名 + 条数 + 前几条结果，点行打开文档；详情：左「视图列表」右「结果 + 编辑器」。
- **只读边界在模型里**（`checkStatement`）：去掉注释后必须是单条 `SELECT`、不能含写操作关键字、只能查 `blocks`；`limit` 统一夹在 1–50。非法语句**不发明请求**，直接落到错误态。
- 自定义视图存进实例状态（`stateOf` → petal），跟着工作空间同步；内置视图只读，升级时跟着代码走。
- 新增回归 `shot-condition.mjs`：三视图出结果、内置只读、新建可编辑、非法语句拦截且零请求、自定义视图持久化。

`pnpm check:browser` 现为 **17 个脚本**；卡片 19 张、词条 633 ×2。

### 真机反馈修正（v1.2.0 前）

- **快速搜索不再记住关键词**：`keyword` 从实例状态里拿掉（只留范围与最近搜索），刷新/重启后输入框是空的、**不会自动搜一遍**；
  回归补断言：`刷新后：关键词="" · 自动搜索 0 次`。
- **条件文档内置视图 4 → 7**：新增「今天修改」「最近 7 天新建」「有待办没做完」「被引用最多」（`refs` 联表），
  连同原有「7 天没更新 / 今天新建 / 没有标签」共 7 套；时间基准仍在运行时算，SQL 不会过期。
- 词条 633 → **637 ×2**。

### 条件文档：内置视图扩到 11 + 内置与自定义同一套 UI

- **内置 7 → 11 套**：新增「30 天没回顾」「本月新建」「带标签的」「空文档」；
  连同原有「7 天没更新 / 今天新建 / 今天修改 / 最近 7 天新建 / 没有标签 / 有待办没做完 / 被引用最多」。
- **内置也能看和改 SQL**：详情里的编辑器不再对内置隐藏——选中任一视图都能看到并修改它的语句；
  改过的内置会存一份"同 id 覆盖"，右边多出「恢复默认」，点一下即回到出厂 SQL（时间基准重新计算）。
- **删除语义**：内置视图不能真删，删除等于恢复默认；自定义视图是真删。
- 回归更新：`详情视图数: 11 · 内置 SQL 可见: true`、`改内置后出现恢复默认: 1`、`恢复后 SQL 回到默认: true`。
- 词条 637 → **640 ×2**（新增 4 个视图名，删掉不再使用的"内置只读"提示）。

### 快速搜索卡（阶段 2）

给桌面补上"入口"：18 张卡里第一次出现"我要找点什么"，而不是"看某块信息"。

- **新卡「快速搜索」**（`quicksearch`）：卡片里输入即搜（200ms 防抖），结果 = 标题 + 命中片段 + 文档路径；↑/↓ 选择、回车在页签打开、Esc 清空；空态 / 搜索中 / 失败三种状态都有（`data-state`）。
- **详情**：左「最近搜索」（最多 6 条，点一下再搜）+ 右「范围」（全部 / 标题 / 正文）与完整结果列表。
- **查询**：走思源 `/api/query/sql`（只读），单引号转义 + `limit` 夹取 + 按文档去重 + 按更新时间排序；失败不吞异常，直接落到错误态。
- **契约落地**：`card({ id: "quicksearch", kind: "list", skeleton: "collection", states: [...] })` —— 这是 1.1.0 新体系后的第一张新卡，**只新增了目录 + 一条定义 + 词条 + README 两行**，没有改任何全局样式。
- **回归**：新增 `shot-quicksearch.mjs`（输入即搜 / 键盘选择 / 空态 / 错误态 / 详情范围与最近搜索），`pnpm check:browser` 现为 14 个脚本；`shot-ui` 的卡片清单同步到 18 张。

### 快速搜索卡交互修正（真机反馈）

- **点输入框不再弹详情**：输入区自己吃掉 `click` / `pointerdown`（与快速记录同一套做法），点输入框只聚焦、回车直接打开第一条；要开详情点列表空白或空态区域。
- **卡片更紧凑**：去掉标题行，只留「输入框 + 结果条数」，结果区多出约一行的空间；窄卡（< 200px）连条数都收掉。
- 回归补断言：`点输入框后的弹层数 = 0`。

### 卡片联动：焦点日期（v1.2.0 第二块）

- `store` 新增 `focus.date` + `setFocusDate()`：**日历点了哪天，日记卡与快速记录一起跟**。
- 日记卡 / 日记详情不再各存 `offset`，改为读焦点日期（小日历点选即设置焦点）；`DailyCard` 的空态文案按"是不是今天"判断。
- 快速记录的默认目标从"今天"改为**焦点那天的日记**（标题显示 今天 / 昨天 / 10月26日），详情里钉住的目标优先；写入落到那天的日记。
- 新增回归 `shot-focus.mjs`：点日历某天 → 日记标题与快速记录目标跟着变 → 写一条落到那天（`parentID = daily-doc`）。`pnpm check:browser` 现为 16 个脚本。

## v1.1.0 — 卡片体系：定义驱动 + 单一令牌 + 统一生命周期

> ### 升级注意（1.0.4 → 1.1.0）
>
> 这一版把卡片的样式与字段做了统一命名，**如果你自己写过自定义 CSS 或基于旧类名做过主题，升级后会失效**，按下面四条改名即可：
>
> | 旧 | 新 | 说明 |
> | --- | --- | --- |
> | `--dg-*`（如 `--dg-panel-fill`） | `--c-*`（如 `--c-panel-fill`） | 令牌只剩一套颜色命名空间；`--desk-*` 仍管布局/字号/层级 |
> | `.frame` 内的短类名（`.row` / `.num` / `.time` …） | `bk-row` / `cal-num` / `clk-time` 等带卡片前缀 | 卡片样式外置为全局 CSS，类名必须带前缀 |
> | 卡片样式覆盖（如 `.dl-card { … }`） | `[data-card="daily"] .dl-card { … }` | 卡片现在按 `data-card` + `data-view="card\|detail"` 作用域生效 |
> | 快速记录的 `history` 字段 | `marks: number[]` | 已内置**自动迁移**（`schema` 版本 1），旧数据不会丢 |
>
> 另外：卡片定义里的 `surface` 字段已删除（材质由 `skeleton` 派生）；部分词条从 `card.*` 合并进了 `common.*`，覆盖过旧词条的自定义翻译需要改键。

按 `docs/CARD-SYSTEM.md` 的六阶段改造完成前两步：**只加约束，不改行为**（17 张卡视觉与交互零变化）。

- **阶段 0 `src/core/card.ts`**：卡片契约——`CardKind`（业务功能）/ `CardSkeleton`（视觉骨架 6 种）/ `CardScope` / `CardPlacement` / `CardState` / `CardSpec` / `card()` / `CARD_SPEC_VERSION`。
  `card()` 只合并默认值并冻结，**不做运行期校验**：字段错误由 `check:types` 拦、登记遗漏由新护栏 `check:card` 拦。
- **阶段 1 17 张卡标注**：`kind`（list / task / stat / calendar / note / utility / embed…）、`skeleton`（collection / metrics / editorial / visual / control / document）、`scope`（`daily` / `quicknote` / `block` 为 `native`，其余 `full`）、`placements`（默认 desk / embed / preview）、`states`（9 张卡声明 empty / loading / error）。
  `category` / `name` / `desc` / `surface` 暂留为过渡字段：阶段 2 起分别由 skeleton 分组、i18n 取名、骨架派生材质替代后删除。
- **新护栏 `pnpm check:card`**：用 TypeScript AST 静态解析注册表，校验 ① 必填字段与枚举合法、id 唯一；② `src/cards/<dir>` 与登记一一对应（不多不少）；③ `card.<id>.name` / `.desc` 中英齐全；④ README 中英卡片表各有一行；⑤ 声明的 `states` 是否已有对应 `data-state`（现阶段仅提示，阶段 2 升级为失败）。
- `pnpm check` 现为 **7 道护栏**（类型 / 分层 / 卡片契约 / 断点 / 词条 / 样式命名 / 产物与集市）。

- **阶段 2 `src/ui/shell.ts`**：外壳由「视觉骨架」派生——`SHELLS: Record<CardSkeleton, { frame: "opaque" | "glass"; content: "clip" | "scroll" }>`，`scope: native` 让内容自己接管滚动。`CardFrame` 不再读 `surface`，改为 `shellOf(spec)` 派生，并输出 `data-skeleton` / `data-scope` / `data-surface` / `data-content`；`surface` 降级为过渡字段（`check:card` 校验它与派生结果一致，当前 0 冲突）。
- **阶段 2 状态标注**：7 张卡的空态/加载/错误统一为 `data-state`（daily / quicknote / memo / countdown / quickopen / weather / block）；`check:card` 的 states 检查从"提示"升级为**失败项**。
- 视觉零变化：17 张卡材质与改造前逐一对应，`shot-ui` / `shot-theme` / `shot-daily` / `shot-quicknote` 回归全部通过；入口 617.1 KB（gzip 203.9 KB）。

- **阶段 3 令牌统一**：新增卡片令牌层 `--c-surface / --c-surface-2 / --c-border / --c-radius(-sm) / --c-shadow / --c-text(-2/-3) / --c-accent / --c-gap / --c-pad / --c-item-h`，值映射到既有 `--desk-*` / `--dg-*`（零视觉变化）；`.desk-surface` 在"面元素"上求值 `--c-surface`，材质只需给 `--dg-surface-fill`。`check:css` 增加棘轮基线 `tools/verify/style-baseline.json`：卡片样式出现颜色字面量或 `--dg-*` 引用即失败，基线只减不增（当前 80 / 1）。
- **阶段 4 样式外置**：17 张卡、33 个 `.vue` 的 `<style scoped>` 全部外置为 32 个 `<Component>.css`；每个文件用 `:is([data-card="<id>"][data-view="card|detail"])` 包裹（`CardFrame` / 详情弹层 / 全屏 / 内嵌四处都带上这两个属性），等价于原来的 scoped 隔离。卡片 `.vue` 里的样式行数 **4 100 → 0**，改样式不必再碰组件文件。
- **阶段 5 生命周期与性能**：`ui/visible.ts` 由桌面按滚动位置与格子几何算可见性（O(n)、零观察者），`ui/DocPane` 的 `active` 门控让**不可见或过小的卡片不再挂 Protyle**（实测 5 卡 → 2 个编辑器实例 + 3 个占位）；`ui/CardBoundary` 把单卡渲染错误隔离成"该卡显示重试"，不再整屏白；`ui/observe` 收掉卡片自建的 `ResizeObserver`，全插件只留一个；新增护栏 `check:perf`（禁自建观察者、禁裸 Protyle、定时器必须有 `clearInterval`、禁 scroll/resize 监听）。
- `pnpm check` 现为 **8 道护栏**（类型 / 分层 / 卡片契约 / 性能 / 断点 / 词条 / 样式命名与棘轮 / 产物与集市）。

- **阶段 6 收口**：删除 `CardSpec.surface`（17 张卡不再手写材质）与两层令牌间接（`--dg-surface-fill` / `--dg-card-regular`）——材质现在直接给 `--c-surface-solid`，厚实面由 `.frame.is-solid` 覆盖 `--c-surface`。`check:card` 的 surface 一致性检查随之移除。
- **调色板策略（研判结论）**：颜色字面量不追求清零。外壳/文字/描边/圆角/阴影必须走令牌；热力图、统计四宫格、天气渐变这类**内容调色板**保留字面量，由 `style-baseline.json` 棘轮保证不新增（当前 80 条 / 旧令牌 1 条）。

### 样式统一收口（v1.1.0 前最后一遍）

- **修：快捷打开弹窗错位** —— 外置样式的作用域写成了目录名 `quickpick`，而卡片 id 是 `quickopen`，整份样式匹配不到。改为按 id 生成作用域，并在 `check:card` 增加「样式作用域必须等于卡片 id」校验。
- **修：快速记录输入框不跟随主题** —— 原生材质把输入框换成思源的 `b3-text-field`，实色背景（浅色主题下就是纯白）。现在快速记录的输入条用「文字色 6% 淡膜」覆盖三种材质（液态 / 原生 / MD3 实测一致），并新增 `--c-field-fill` / `--c-field-rim` 令牌供卡片覆盖。
- **令牌单一命名空间**：`--dg-*` 全部改名 `--c-*`（304 处引用、8 个文件），删掉 `--c-field` 别名层；卡片样式里 `--dg-` 引用归零。
- **类名全部加前缀**：block / clock / calendar / shortcut / weather / docstats / heatmap 里的 `.row`、`.num`、`.time`、`.tile`、`.temp` 等短类名统一改成 `bk-` / `clk-` / `cal-` / `sc-` / `wx-` / `ds-` / `flip-` 前缀，模板与 CSS 同步。
- **新护栏（`check:css`）**：卡片 CSS 的类名必须带连字符前缀（`is-*` / `desk-*` 例外），`未加前缀的类名` 现在为空。
- 文档同案：`CARD-SYSTEM.md` 记录"单一令牌命名空间"与"内容调色板可保留"的边界；`ARCHITECTURE.md` 补令牌分层。

### 最后一轮：去重与日期键统一

- **日期键统一**：`core/agenda.ts` 新增 `keyDate()`（`2026-11-29` → 本地零点 Date），删掉 `countdown.ts` 与 `heatmap.ts` 各写一份的 `parseDay`，以及 `countdown.ts` 里重复的 `dayKey()` / `todayKey()`。
- **共用件再收三个**：
  - `cards/daily/useDailyView.ts`：日记卡与详情共用的「看哪天 / 读那天的预览」，删掉两边各一份的 `stateOf + date + preview + load`；
  - `useNoteDoc().revealEnd(pane)`：写完「重挂 → 等 DOM → 滚到底」只此一处，卡片与详情各自只剩一行调用；
  - `quickdocs.openDocRow(e, doc)`：快捷打开 / 最近文档的列表行点击统一（占位行放行给卡片打开详情）。
- **词条 622 → 600**：把语义相同的跨卡词条收进 `common.*`（创建日记失败 / 写这天的日记 / 节日 / 分类 / 读取失败 / 查找文档 / 换一张背景 / 复制 / 置顶 / 今天 / 明天 / 壁纸 / 卡片库 / 组件设置 / 关于 / 模糊 / 遮罩 等 18 组）；其中 4 条与既有 `common.*` 取值冲突（加入 / 完成），按"值相同才合并"的原则回滚保留原键。
- 源码 20 122 → **19 799 行**；入口 615.2 KB（gzip 203.8 KB）；8 道护栏 + 12 个浏览器回归全绿。

## v1.0.4 — 新卡「快速记录」：记完立刻能看见

按 `docs/ROADMAP.md` 的阶段 1 落地，并把这一版里反复出现的三份重复实现收敛成共用件。

### 新卡「快速记录」（`quicknote`）

- **一步写入**：敲一行，点输入框下面的「文本 / 待办 / 时间」直接落盘（回车沿用上一次用过的写法）；按钮永远可点——空输入点它会把焦点送回输入框并提示一句，不做"点了没反应"的死按钮。
- **记完立刻看见**：卡片下半部分就是**目标文档本体**（`ProtyleView` 只读压缩态），写完重挂一次并滚到底；详情右栏是**可直接编辑**的文档本体，能顺手改，不用跳去文档页签。
- **目标**：默认「今天的日记」，详情里可搜/钉任意文档。渲染阶段只**只读探测**（`peekDaily()`）今天有没有日记——打开桌面不会凭空创建文档。
- 三种写法的前缀：纯文本原样；待办 `- [ ] `（思源原生任务项，可勾选）；时间戳 `- HH:MM `。
- 输入区拦下 `click / pointerdown`：点输入框不会弹详情，整理模式下也不会被拖走。

### 结构收敛

- `ui/DocPane.vue`：把「文档正文区」抽成共用件——pane 材质、内边距、正文色、空态、`reveal()` / `scrollToEnd()`；**日记卡、日记详情、快速记录卡、快速记录详情四处共用**，删掉重复的 `.dl-protyle` / `.dl-empty` / `.qn-view` 样式。
- `cards/quicknote/QuickNoteComposer.vue`：输入条 + 三个写入动作，卡片与详情同一份实现。
- `cards/quicknote/useNoteDoc.ts`：目标解析 + 换 key 重挂，抽掉卡片与详情各写一遍的 `resolveDoc / renderKey`。
- `quicknote.ts` 94 → 66 行：只留状态（`target` / `format` / `marks`）、拼 markdown、append + 计数；删掉 `NoteRecord` / `clearHistory` / `displayText` 等不再使用的导出。
- `core/cache.ts`：派生缓存（天气响应、城市表）从 `store.ts` 搬出去，`store` 只负责用户状态（607 → 584 行）。
- 词条合并：`prevMonth` / `nextMonth` / `markDone` / `markUndone` / `{n} words` / `fieldDate` / `fieldTitle` / 今天 等重复项收进 `common.*`，630 → **621**。

### 卡片库

- `CardDef` 新增 `category`（`note` / `task` / `time` / `data` / `life` / `system`，17 张卡全部标注）与 `writable`（能在卡片里动数据 / 执行动作的卡）。
- 卡片库按 `category` 分组（顺序固定、空组不显示），带分组标题词条与「可写」标记。

### 修复：首次真机启用「界面错乱 / 刷新后不可用」

详见 `docs/ROADMAP.md` 附录 C。

- **刷新后页签「不可用」**：全新工作区没有 `data/public/siyuan-sipage`，`/api/file/readDir` 返回 404 → `listFavs()` 抛错 → `bootStore()` reject → `onload()` reject → `addTab()` 没执行，刷新的恢复页签找不到类型。现在收藏读取单点容错，`onload()` 对 `bootStore()` 再兜一层——页签 / 顶栏 / 命令这类门面无条件注册。
- **界面错乱**：`src/styles/index.css` 是全局表，里面的 `.set-*` / `.slot` / `.slot-ic` / `.doc-row` / `.doc-title` 与 iTab modules、itab-embed、思桌等插件的同名类互相覆盖。现在统一加 `desk-` 前缀，并新增护栏 `pnpm check:css`（首层类名必须 `desk-` 开头，历史裸类名进白名单且只能减不能增）。
- **Protyle 盖住材质**：只清了 `.protyle` 内部的背景，漏了 Protyle 会往**宿主**（`.db-block`）写内联背景，于是卡片/弹层被一层白盖掉、看起来"纯白没主题"。现在宿主与 `.protyle-background` / `.protyle-title` / `.protyle-breadcrumb` 一并透明。
- 设置面板三栏塌成上下堆叠：模板 class 改成 `desk-set` 后，`SettingsSheet.vue` 的 scoped 样式仍是 `.set { display:flex }`，选择器不再命中；已修正并加回归 `shot-settings-layout.mjs`（断言三栏同行、不堆叠）。

### 回归护栏

- 新增 `tools/verify/shot-quicknote.mjs`（14 条断言：渲染不建日记、按钮永远可点、空输入不写入、回车沿用上次、待办/时间戳前缀、卡片与详情都挂文档本体）与 `shot-settings-layout.mjs`；两者都进 `pnpm check:browser`（现 12 个脚本全绿）。
- 修掉脚本里三处陈旧选择器（`.lib-list` → `.lib-row`、`.dl-protyle` → `.doc-pane-view`、卡片数不再写死 16），并把 `shot-surfaces` 的 Escape 断言从固定等待改成轮询，去掉偶发失败。

## v1.0.3 — 深度清理：删掉死代码、重复词条与失效守卫

不改变功能，只在「没有历史包袱就不要背负它」这条上再往前一步。

### 删掉的东西

- **星期词条从 9 套并成 3 套**：`card.calendar.week/shortWeek`、`card.clock.week*`、`card.countdown.week.*`、`card.heatmap.week.*`、`card.weather.week.*`、`core.weekday.*`、`ui.clock.mon…sun`、`ui.mini.wd*` 共 63 条，全是同一份「周一…周日」；收成 `common.weekday.full/short/tiny` 三档共 21 条，`core/i18n.ts` 提供 `weekdayFull()/weekdayShort()/weekdayTiny()`（0 = 周日，与 `Date.getDay()` 同序），卡片不再各存一份。词条数 642 → 600。
- **死 CSS**：`.desk-native-select`（下拉已改用 `GlassSelect`）、`.desk-block.is-grow`（无模板使用）、`--desk-z-hint`（层级表里没人引用）、工具组的 `--mini`。
- **死字段**：`CoverItem.photographer_url` / `pexels_url`（从不写入也不读取）。
- **死导出**：`findDaily` 只在 `dailyNote.ts` 内部用，取消 `export`；`Lang` 类型同理。
- **失效守卫**：`check-arch` 的第 3 条写的是 `ui/controls/`（目录），而控件是 `ui/controls.ts`，这条规则从建立起就没生效过；改成按文件精确匹配，并把「core 只许 i18n」写成显式白名单（`ui/controls.ts` 需要 `t()`，之前是漏检）。`check-i18n` 里 `core.weekday.\d` 的豁免随词条合并一并删掉。

### 清掉的旧痕迹

- 内嵌卡片的属性 `data-desk-card` → `data-sipage-card`（dev 验证页、README 中英、代码常量同步）。**1.0.2 及更早版本在文档里手写的内嵌块需要把属性名改一下**。
- 源码里 26 处「参考实现」改为它真正的名字 **iTab**（`reference/` 早已不入库，旧词是个悬空指针）；`dev/index.html` 标题改为「思页 · 框架验证」。
- 删掉 `Neo 1.8.3 / heading.scss` 这类已无处可查的源码路径引用，只留公式本身；`store.ts` 里「旧版按卡片类型共享的数据由各卡自己认领迁移」的过期注释（那个机制 v1.0.1 就删了）。
- `plugin.json` 里空的 `funding.custom: []`。

## v1.0.2 — 集市校验补正：仓库根目录补 `LICENSE`

- 集市 PR Check 报「仓库根目录缺少 `LICENSE` / `LICENSE.txt`」：包内的 `LICENSE.md` 不算，校验看的是仓库根目录。补上无扩展名的 `LICENSE`（与包内同文），`LICENSE.md` 保留给 `package.zip`。
- `check:dist` 增加一条守卫：根目录 `LICENSE` 必须存在，且与包内 `LICENSE.md` 逐字一致，避免两份许可各改一半。
- `docs/RELEASE.md` 记下这条硬性要求，并修掉产物清单里 `THIRD-PARTY-NOTICES.md` 的文件名笔误（实际是 `THIRD_PARTY_NOTICES.md`）。
- 版权行里的包名笔误（`sipage` → `siyuan-sipage`）一并修正。

## v1.0.1 — 首个正式版：思页（日程 / 日历 / 日记三位一体 + 三套材质）

> 1.0.1 是第一个对外发布的版本（此前的 0.x 只在本地迭代，没有上架）。
>
> 发布时仓库侧设置一并到位：仓库 mm-o/siyuan-sipage（与包名一致）、默认分支 main、可见性 public。
>
> 版本号按「1.0.1」定，1.0.0 未单独发布。

### 命名

- 正式命名为 **思页 / SiPage**：寓意「**听风吹哪页，读哪页**」——它就是把思源的一个页签当成浏览器的标签页，翻到哪一页就在哪一页读、写、干活（v3.x 时期曾用过「思桌」，这次统一收在「思页 / SiPage」）。英文名与「思源 / SiYuan」同构（`Si` + `Page`），一眼能看出是思源里的一个页面。
- **包名与仓库按集市惯例统一成 `siyuan-sipage`**（思源插件普遍带 `siyuan-` 前缀，和作者的 `siyuan-sireader` 一致）：`plugin.json` 的 `name`、`package.json` 的 `name`、仓库地址、页签类型、图标 symbol id（`iconSiPage`）、缓存命名空间（`siyuan-sipage-cache:`）、收藏目录（`data/public/siyuan-sipage`）、开发期与验证脚本的存储键一并改名。插件从未发布过任何版本，没有历史用户，所以不需要「保留旧 id」这种妥协。
- 改名覆盖 `plugin.json` 的 `displayName` / `description` / `keywords`、顶栏与页签标题、命令「打开思页」、中英 README 标题与安装步骤、`package.json` 的 `description` / `keywords`、许可与第三方声明里的产品名。`displayName.default` 为英文 `SiPage`，`zh-CN` 为「思页」。

### 许可

- `LICENSE`（无扩展名，GitHub 与集市只认这个名字）+ `LICENSE.md`（Markdown 扩展名才能进 `package.zip` 的白名单）两份同文，版权行补上「思页 / SiPage，包名 siyuan-sipage」；`check:dist` 断言根目录文件存在且与包内那份逐字一致，改一处忘另一处会被拦住。
- 新增 `THIRD_PARTY_NOTICES.md`：`index.js` 里打进的三份开源代码（Vue 3 MIT、Lucide ISC、tyme4ts MIT）逐条列出署名与许可全文，并注明只做开发期依赖、不进产物的那一批。
- `LICENSE.md` 与 `THIRD_PARTY_NOTICES.md` 都进 `package.zip`（`vite.config.ts` 的静态拷贝列表），`check:dist` 断言它们存在。

### 精简（没有历史包袱就不要背负它）

- 删掉整套兼容层：`store.ts` 的 `takeLegacy()`、日程的 `desk:memo` 一次性迁移、`block` / `calendar` / `shortcut` / `quick-open` 四张卡的「认领旧键」分支、启动时的旧粗网格坐标翻倍换算。`stateOf(uid, defaults)` 现在只做一件事：没有就用默认值。
- 存储收成一条路：`persisted()` 从「各自落 localStorage」改成与桌面 / 外观同一套 petal 存储（`bootStore` 一次性灌入、`persistAll` 防抖写盘），key 即 petal 文件名（`agenda` / `docstats` / `pomodoro`，都不带冒号）；`localStorage` 只剩 `siyuan-sipage-cache:` 这个可丢可重建的派生缓存。日程、番茄钟因此跟着工作空间同步，不再随浏览器缓存一起消失。
- 验证页与插件走完全相同的读写路径：`dev/main.ts` 只装一个 localStorage 版 petal driver，删掉原本 30 行「bootStore 之后手工覆盖 reactive」的特例播种代码；截图脚本的种子键统一成 `siyuan-sipage-petal:*`。
- 安装 / 数据 / 收藏目录、缓存命名空间（`siyuan-sipage-cache:`）、验证脚本的种子键（`siyuan-sipage-petal:*`）随包名一起改；第三方声明改成 `THIRD_PARTY_NOTICES.md`，与另一插件保持一致。
- 相应删掉一条已经失效的回归断言（旧 `desk:memo` 迁移），并把快捷方式 / 快捷打开的种子改为直接写 `cardState`。

### 发版与集市规范

- `release-ship.sh` 修正三处：改跑完整的 `pnpm check`（含新增的中英词条检查）、推送**当前分支**而不是写死的 `master`、`gh release create` 时**附上 `package.zip`**——集市只认 Release 里的这个附件，漏传等于没发版。标签已存在时直接报错退出，避免覆盖历史。
- `check:dist` 从「产物白名单」扩成「产物 + 集市规范」双守卫：`name` 必须是合法小写标识且等于仓库名、`version` 符合 semver、`author`/`url`/`minAppVersion` 不得缺、`displayName`/`description`/`readme` 的 `default` 必须是英文且语言键符合 BCP 47、`keywords` 不得为空、`package.zip` 必须含两种 README + `LICENSE.md` + `THIRD_PARTY_NOTICES.md` + `i18n/{zh_CN,en_US}.json`、icon 必须 160×160 且 ≤64KiB、preview 必须 1024×768 且 ≤512KiB。
- 新增 `docs/RELEASE.md`：元信息字段表、产物清单、发版流程、首次收录进集市的步骤，以及两件只能在 GitHub 上做的人工项（仓库需公开、默认分支需从 `master` 改成 `main`）。

### 卡片

- 删掉卡片上的悬浮「全屏 / 更多」按钮与注册表里的 `controls` 开关：点卡片就是详情，全屏在详情标题栏，刷新与移除走右键菜单。

### 材质风格

- 风格定为三套：**液态玻璃（默认）/ 思源原生 / Material 3**（扁平与纸感两套已去掉）。三套只覆盖材质令牌（面、模糊、阴影、圆角、描边）与控件几何，布局、字号、间距、动效一律不动；非玻璃风格用一条 `backdrop-filter: none` 彻底摘掉滤镜，而不是留 `blur(0px)`。原生补齐圆角映射（`--desk-r-*` 全取 `--b3-border-radius`）、图标按钮可见性（思源 `.block__icon` 默认 `opacity:0`，单独用要显式点亮）与照片卡上的胶囊对比、诗词三标签统一；MD3 是全新一套几何：药丸按钮、52×32 开关、4px 滑轨、`filled` 输入、8px 胶囊、12px 卡片。
- **原生模式直接输出思源组件**（`block__icon` / `b3-button--outline` / `b3-switch` / `b3-slider` / `b3-text-field` / `b3-chip`，分段用描边按钮排一行），样式全部来自思源 `base.css`，悬停 / 聚焦 / 按下 / 禁用与主题同步：`.gb` 的镜片 + 高光 + 内发光三层关掉，分段 / 胶囊 / 输入 / 开关 / 下拉 / 设置导航统一成实心描边；原生那套把 `--dg-*` 映射到思源的 `--b3-theme-*` / `--b3-border-color` / `--b3-list-hover`，圆角放开到 `--desk-r-sm/md`。
- 基础元素令牌化：开关、滑轨、输入、胶囊的几何全部收进 `--sw-* / --sl-* / --field-h / --chip-*`，控件规则只写一次、三套风格只覆盖令牌；MD3 的对应规则只剩配色，删掉重复的高度 / 内边距 / 圆角声明。
- 样式收敛：新增控件尺寸令牌 `--ctl-h / --ctl-pad / --ctl-radius`，按钮与胶囊不再各写尺寸；两套设置页规则合并成一条（`body:is(native, md3)` + 风格令牌），删掉 MD3 重复的设置块、重复的同名规则与废弃的 `desk-native-select` 样式。
- 胶囊 / 分段在三套风格下各有明确定义：native 的 `.b3-chip` 补齐规格（28 高、b3 圆角与 hover 底、选中主题色），md3 是 32 高 / 8px 圆角 / tonal 选中，照片上三套都换成白字 + 白/深对比；诗词「全文 / 译文 / 注释」与备忘「今天 / 明天 / 收件箱」现在同一套。
- 原生弹层右上角的图标按钮对齐思源工具栏规格：32×32 命中区、16px 图标、满不透明、透明底、6px 圆角、hover 才出 `--b3-list-icon-hover` 底色。（分段仍是按钮组，不改下拉。）
- 右上角那组图标按钮三套风格各自统一：液态是 28px 玻璃圆钮，原生是 b3 的透明图标钮（补全 28 命中区、`border:0`、hover 底色，修掉浏览器默认边框），MD3 是 40px tonal 圆形按钮。
- 原生风格的**设置页**也照思源 config 面板重排：分区变成白卡 + 1px 边 + 8px 圆角，行之间用细线，标签 14px、控件右对齐、滑块固定 160px，左侧导航去掉边框与强调色（选中就是一层浅灰）。

### 日记

- 新卡「日记」：按 `custom-dailynote-YYYYMMDD` 找当天文档；卡片与详情都用思源渲染（`ui/ProtyleView`），详情就地编辑（标题、面包屑、块图标、工具栏齐全）。
- 任意日期都能建日记：`ensureDaily(date)` —— 今天走内核 `createDailyNote`，其它日期在最近一篇日记的同一目录建文档并补 `custom-dailynote-YYYYMMDD`，建完直接用返回的 id 取摘要，不等属性索引。
- 左栏固定「日号 → 日期 → 统计行 → 小日历 → 待办」：统计行永远占位（没有日记显示 `0 块 · 0 字`）；待办把**那天的日程**和**日记里自己写的待办块**合成一列（日程可勾，日记块点了滚到正文）。
- `/` 引用与表情提示菜单被收养到 `body` 并在卸载时回收，弹层里不再飘到右下角；正文区因此不必再做「实底 + 去滤镜」的妥协，回到和其它栏同一套玻璃。
- 日历详情默认落在今天（钉的月份就是本月时选今天，钉在别的月才落到 1 号）。

### 日历

- 右栏收成「日程 + 日记」两块、上下各占一半；空态有插图与「写这天的日记」。
- 「写入日记」动作与 `mirrorToDailyNote` / `syncedAt` 一并删除：写日记只在日记详情里就地发生。
- 桌面日历卡与日记详情共用 `ui/MiniCalendar`（月份切换 / 周首 / 今天 / 日程点，尺寸全用 em），卡片里手写的 6×7 删除；卡片跟随实例固定月份。

### 卡片与详情

- 卡片状态按实例一份：`stateOf(uid, defaults)` + `takeLegacy()` 认领旧键；移除卡片连带清理。
- 详情统一词汇：`.desk-block / -head / -grow / -list`、`.desk-empty`（`EmptyArt`：一本书 + 一颗星，96px，卡片内 40px）、`.desk-form-row`；日历、日程备忘、日记三个详情只剩一套列表、空态、表单间距。
- 备忘卡点分组标题或条目 → 打开备忘详情并停在那一组。

### 数据与打包

- 热力图：日记正文按日记日期归属，日记文档从 created/updated 口径里排除，补写昨天就落在昨天。
- 打包回单文件（思源加载器只解析 `siyuan`，相对 `require` 会直接崩），`check:dist` 增加「入口不得含相对依赖」的守卫。
- 层级收成 `--desk-z-*`：弹层打开时把思源 `#dialog`、菜单、`.protyle-util` 抬到插件之上，平时不动。

### 语言（中 / 英）

- 界面文案统一走 `core/i18n` 的 `t()`，词条在 `src/i18n/zh_CN.json` / `en_US.json`（同一份文件也给思源当命令 `langKey`）：共 642 条，中英键集合完全一致。语言跟随思源（`window.siyuan.config.lang`，回落到 `<html lang>`），启动时定一次，所以 `t()` 保持纯函数，模板、`const` 数组、脚本里都能直接调。
- 覆盖范围：16 张卡的卡片、详情与菜单，桌面壳、设置四区、公共控件（按钮 / 字段 / 开关 / 滑轨 / 下拉 / 胶囊 / 空态）、整理模式提示、壁纸九个来源与 18 个题头图分类、日程分组、倒数日分类与重复规则、天气描述与 7 日预报、文档统计维度、番茄钟状态、内嵌卡片的 toast。卡片名与说明在注册表里改走 `cardName()` / `cardDesc()`。
- 数据当数据：tyme4ts 的农历 / 节气 / 干支 / 宜忌、思源返回的地名与错误、诗词原文、英文句库、用户文档标题都不进词条；与库中文字符串耦合的解析（`=== "初一"`、`solat.toString().replace("年", "-")`）与内部枚举值（快捷方式分组、`GROUP_KEY`）同理，源码里用 `// i18n-keep` / `i18n-keep-begin…end` 显式豁免。
- 新增 `pnpm check:i18n`（已进 `pnpm check`）：断言中英键一致、`t()` 用到的字面量键都存在，并列出还没迁走的界面中文（`--strict` 升级为失败）。
- 数字单位本地化：文档统计的「万」在英文下收成 K / M（`compact()` 按 `isZh` 分档）。
- 词条打进单文件入口，`index.js` +62KB（gzip 188→201KB）。

### 梳理

- 删掉 `useTheme` / `constrainOf` / 重复的 `getCard` / 日程点的 `marks` 标记表；内部状态与类型收回模块内。
- `dateKey` / `dayLabel` / `weekdayOf` / `dayDots` 全部收进 `core/agenda`，各卡不再自带日期工具。

## v0.9.2 — 一键整理：给反馈 + 大卡先放

排查结论：**算法本身是好的**。我把两张卡故意拖乱后再点「一键整理」，它准确把移动过的那张放回了原处
（其余 16 张本来就在算法输出的位置上，所以不动——这个操作是幂等的）。

但确实有两个体验问题，改掉：

1. **没有反馈** → 现在点完会弹一句「已整理 N 张卡片」，
   否则「本来就整好了」和「没反应」在界面上没法区分
2. **打包顺序** → 之前按添加顺序放卡，一张宽卡放不下就跳行，留下空洞；
   现在**大卡先放、小卡后补**，小卡才有机会塞进大卡留下的缝里

整理的规则没变（与参考实现一致）：
时钟下方空 2 格开始、卡片之间 1 格间距、左右各留 1 格、尺寸保持不变。

实测：把一张卡拖到右下角 → 点「一键整理」→ 该卡回到原位，提示「已整理 15 张卡片」。

## v0.9.1 — 删掉 ui/sizes.ts；修倒计日右侧空白

**倒计日右侧空白（你截图那处）**
- 根因：矮卡（高 ≤260px）里列表被 `@container (max-height: 260px)` 收起了，
  但那条规则只隐藏 `.cd-rows`，没把网格的**两列收成一列** → 右半整片白
- 修法：同一个断点里把 `.cd-body` 也收成一列（和窄卡那份规则一致）
- 实测：预览 226×113 → hero 224/226 铺满；桌面 日 274×356 → 列表回来（3 行）

**删掉尺寸模块 `ui/sizes.ts`**
- `sizeTier()` / `isBig()` 只是「宽高比 + 面积」两行判断，各自内联到唯一使用处：
  - `ui/CardFrame.vue`：算出 `is-<tier>` 与 `is-big` 类名
  - `cards/countdown/CountdownCard.vue`：算版式表（几行列表）
- 不做兼容，直接删文件；全仓零残留引用

| 文件 | 变化 |
| --- | --- |
| `ui/sizes.ts` | **删除** |
| `ui/CardFrame.vue` | 内联 7 行形状判断 |
| `cards/countdown/CountdownCard.vue` | 内联 5 行版式判断 + 修矮卡网格 |

桌面 17 张卡一键整理后 clipped 0；四道门禁全绿。

## v0.9.0 — 尺寸链路一次彻底梳理（删冗余，只留一条路）

**删掉的**
- `constrain.ratios`（上一版已无卡片使用）与 `square` 分支：`fitDims` 只剩 step + min/max
- `slotGrid()`：只是 `floor(w/step) × floor(h/step)`，收回快捷方式卡里 3 行，`ui/controls.ts` 不再有尺寸逻辑
- `stepOf()`：无人使用的导出
- 4 个死令牌 `--desk-bp-short / narrow / mid / wide`（只有定义、零引用；`--desk-bp-panel` 仍在用，保留）
- `canResize()` 里的 square 分支与重复的 `getCard` 取值

**留下的唯一链路**

```
registry.constrain { step, min, max }
   ↓ fitDims()        拖动 / 一键整理 / 补位
   ↓ 卡片按 step 排版   快捷方式 2 格一图标、统计 3 格一拼图
   ↓ @container 断点   形态（五档刻度 120 / 200 / 260 / 460 / 720）
```

**数字**

| 文件 | 行数 |
| --- | --- |
| `ui/arrange.ts` | 155 → **135** |
| `ui/controls.ts` | 219 → **213** |
| `cards/shortcut/ShortcutCard.vue` | 91 → **83** |
| `styles/index.css` | 1245 → **1241**（删 4 行死令牌） |

实测：桌面 17 张卡一键整理后全部无裁切（clipped 0），四道门禁全绿。

## v0.8.4 — 天气窄卡修好（温度被挤成省略号）

你截图那个尺寸（窄高）的问题：左右两栏争宽 → 右栏的「最低 -3° 最高 2°」是 nowrap，
把左栏挤到只剩几像素，温度被 ellipsis 成「-…」。

- `.left` 改 `flex: 1 1 auto`、`.right` 改 `flex: 0 0 auto`、`.temp` `flex: none`
  → 温度永远优先占宽，不再被挤压
- 高低温挪到 **≥200px 宽** 才出现（原来 120px 就出现）：
  窄卡只有「地名 + 温度 + 天气」，宽卡才加高低温
- 再高一档（**≥460px**）逐时改**竖排**，一条一行，把高度用起来

实测：`54×327` → 温度 `-1°` 正常显示（宽 30px）、高低温隐藏、无溢出；
`381×218 / 381×327` → 逐时按需出现，overflow 均为 0。

## v0.8.3 — 断点归位到标准刻度

- 天气「逐时」的形态断点从 250px 改成 **260px**（`check:bp` 只允许 120 / 200 / 260 / 460 / 720 五个刻度）
- 顺带确认：327px → 逐时出现、436px → 仍出现，两次都无溢出

## v0.8.2 — 取消比例锁，形态交给「尺寸断点」

你指出的问题：日历/天气段频 1 是因为它们锁着 2:1；一旦想要更多形态就没法调。现在统一成一条规则：

> **尺寸自由（step 只管颗粒度），形态由容器断点决定。**

- **删掉 `ratios` 约束**（类型、`fitDims` 分支、注册表声明全部移除）
  → 日历 / 天气 / 一言：`{ step: 1, min: 2, max: 16 }`，任意尺寸都能拖
  → `normalizeRatios()` 改名 `normalizeSizes()`（它现在只做段落/范围归位）
- **天气新增一个形态分界点**：卡片高度 ≥ 250px 时，中间长出「逐时」一行（接下来 4 个整点），
  矮卡不显示、高卡不留空 —— 元素本身就是尺寸的分界点，不需要第二套判断
- **字号改为双约束** `min(Ncqmin, Mcqh)`（11 处）：矮卡不被压扁、高卡不撑爆
- `.top` 改为 `flex: 1 1 auto` + 垂直居中：任何高度都不会出现中间一片空

实测：

```
381×218 → 逐时隐藏，内容 180px，无溢出
381×327 → 逐时出现（4 个整点），scrollHeight 与 clientHeight 相等，无溢出
```

## v0.8.1 — 段落按卡片各自声明（不再全局一个 TILE）

| 卡片 | 段落 | 效果 |
| --- | --- | --- |
| 快捷方式 | **2** | 尺寸落在 2 的倍数；一个图标占 2×2 格（4×2 → 2 个、6×6 → 9 个） |
| 文档统计 | **3** | 尺寸落在 3 的倍数；一块拼图占 3×3 格（3×3 → 1 块、6×6 → 4 块、6×9 → 6 块） |
| 日历 / 天气 / 一言 | **1** | 只锁 2:1 比例，不再吸附（可以 5×2.5 → 实际 10×5，任意偶数宽） |
| 其它 | 默认 1 | 惯常 min/max |

- 全局 `TILE` 常量删掉，改成读卡片自己的 `constrain.step`（`getCard(id).constrain.step`），
  卡片内部惰性读取，避免 `ui → core → cards → ui` 的新环
- `slotGrid(w, h, step)` 多一个段落参数，由卡片传入；统计的拼图同理
- 设置预览也跟着各自段落走：快捷方式 **4×2**（两个图标）、统计 **6×3**（两块拼图）、天气/日历 6×3（2:1）

实测（一键整理后）：快捷方式 6×6 → 9 槽、统计 6×6 → 4 块、天气/日历 12×6 保持 2:1。

## v0.8.0 — 段落式尺寸贯穿到底（设置预览 / 快捷方式都走同一套）

**设置里的预览不再固定 4×2**，尺寸由注册表约束推出来（`SettingsSheet` 里一个 `pv` computed）：

| 卡片类型 | 预览尺寸 | 结果 |
| --- | --- | --- |
| 段落式（文档统计 / 快捷方式） | `step*2 × step` = **6×3** | 文档统计正好**两块**拼图，快捷方式两个图标 |
| 固定比例（天气 / 日历 / 三张照片卡） | 6 宽 × 6/比例 = 6×3 | 保持 2:1 |
| 其它 | 4×2 | 原样 |

**快捷方式改用段落式**：
- 注册表补上 `constrain: { step: TILE, min: TILE, max: 12 }` —— 尺寸永远落在 3 的倍数
- `slotGrid` 改成 `floor(w/TILE) × floor(h/TILE)`，**不再自己算 /2**，和拼图共用同一个令牌
- 删掉卡片里重复的 `.slot` 内边距覆盖（间距全部交给全局 `.slot`）

实测（一键整理后）：

```
快捷方式 160×160 (3×3) → 4 槽
文档统计 160×160 (6×6) → 4 块
天气/日历 320×160 (2:1) → 比例未破
预览 文档统计 6×3 → 2 块（文档 | 字数）
```

## v0.7.9 — 尺寸约束统一成一个函数 + 段落式步长（一个令牌 TILE）

**一个令牌**

```ts
// core/registry.ts
export const TILE = 3   // 一块内容占几格：拼图、快捷方式、任何按段落走的卡都用它
```

**一个方法**：`ui/arrange.ts` 的 `fitDims(lim, w, h, from)`

拖动、整理（`normalizeRatios`）、补位全走它，四个约束按顺序生效：

| 约束 | 现在的行为 |
| --- | --- |
| `ratios` | 变化更大的那一维做主，另一维由比例反推 → **严格等于比例**（之前 11×6 会停在 1.83，现在归位 12×6） |
| `square` | 取较长边做正方形 |
| `step`（新） | 段落式：尺寸只落在 step 的倍数上，**5×5 直接跳成 6×6** |
| `min/max` | 边长夹取 |

**文档统计**：`constrain: { step: TILE, min: TILE, max: 12 }` —— 从此只有 3×3、6×6、6×9、9×9 这些段落尺寸。

实测：

```
拖动（单格 27px）：6×6 →(拖 1.3 格)→ 6×6 →(拖 2.6 格)→ 9×6 →(拖回)→ 6×6
一键整理：天气/日历 = 320×160 (2:1)、文档统计 = 160×160 (6×6)
```

## v0.7.8 — 修「拼图拖不动」：约束归位 + 手柄永不禁用

两个根因都在统一交互层，不在卡片里：

1. **注册表把文档统计钉死了**：`constrain: { square: true, min: 4, max: 6 }`
   - `max: 6` → 到了 6 就再也放不大
   - `square: true` → 宽高强制相等，做不出 6×9
   - `canResize` 对 square 卡只看 `w`，`w = max` 时右侧手柄判定为「已到边界」→ **pointerdown 直接被拦掉，右边完全拖不动**
   → 改成 `{ min: 3, max: 12 }`（和时钟同一套 min/max，不锁形状；拼图本来就按 3×3 格自适应）

2. **手柄在边界处彻底失效**（所有卡片都中招，不只文档统计）：
   `@pointerdown.stop="canResize(...) && grab(...)"` —— 到了上限就抓不住，也就无法往回收。
   → 改成**永远可抓**，边界只做视觉变淡；夹取本来就在 `arrange.ts` 的 `onMove` 里做，不需要靠禁用事件

实测（整理模式，拖右侧手柄）：

```
320×160 (8块) --向内拖--> 160×160 (4块) --再向内--> 80×160 (2块)
到上限再往外拖：尺寸不变（正确夹取）
```

## v0.7.7 — 文档统计：一块拼图 = 3×3 格

之前按 2×2 格切，块数偏多、格子偏碎；改成 **3×3 格一块**，尺寸一改块数就对：

| 卡片 | 排布 | 块数 |
| --- | --- | --- |
| 3×3 | 1×1 | 1 |
| 6×6 | 2×2 | 4 |
| 6×9 | 2×3 | 6 |
| 9×6 | 3×2 | 6 |
| 9×9 | 3×3 | 9 |
| 12×12 | 4×3 | 12（上限） |

- `viewBox` 改成跟着**卡面比例**（不是排布比例）：因此一块拼图时也铺满整张卡，不再出现左右留白的方图
- 实测：桌面 6×6 卡 = **4 块**（文档/字数/今日/近 7 天）；设置里 4×2 预览 = **1 块**、铺满

## v0.7.6 — 文档统计：12 个维度 + 拼图随尺寸增删

**维度扩到 12 个**（全部由同一份 SQL 缓存派生，不新增查询）：

```
文档 · 字数 · 今日 · 近 7 天 · 近 30 天 · 笔记本
篇均字数 · 最长一篇 · 次长一篇 · 本均篇数 · 日均 30 天 · 今日占比
```

**拼图随尺寸自动增删**：每块固定占 **2×2 格**（和快捷方式同一把尺子）

| 卡片 | 排布 | 块数 |
| --- | --- | --- |
| 4×2 | 2×1 | 2 |
| 2×4 | 1×2 | 2 |
| 4×4 | 2×2 | 4 |
| 6×4 | 3×2 | 6 |
| 8×4 | 4×2 | 8 |
| 8×8 | 4×3 | 12 |
| 12×6 | 6×2 | 12 |

- `viewBox` 由排布反推（200 × 200·rows/cols），所以拼图**永远铺满、不拉伸、无空格**
- 缝函数仍只有一处 `seam()`：一条缝描述一次、相邻两块反向遍历，天然一凸一凹
- 桌面 160×160 的文档统计实测：**9 块 3×3**，九个数都读得清

## v0.7.5 — 文档统计按比例拼块 + 快捷方式一格一图标

**文档统计**（`DocStatsCard` 重写，130 行）
- 只按形状挑块数，其它一律不动：
  - 正方 4×4：四块（文档 / 字数 / 今日 / 近 7 天）
  - 宽卡 2:1：**两块**，纵向缝（文档 | 字数）
  - 竖卡 1:2：**两块**，横向缝（今日 / 近 7 天）
- `viewBox` 跟着形状变（200×100 / 100×200 / 200×200），所以拼图**永远填满且不拉伸**
- 缝函数 `seam()` 只描述一次，相邻两块反向遍历共用同一条曲线（一凸一凹）

**快捷方式**
- `slotGrid` 回到「一个图标至少占 2×2 格」：4×2 卡 → 2 个（每个 112×111），8×4 卡 → 8 个，上限 12
- 图标不再被压成小方块；槽位按形状自动分行分列

## v0.7.4 — 借真卡片预览，收一遍小尺寸版式

用「设置里的真卡片预览」当检查器，把 2:1（4×2）这个最常用的形状修了一遍：

- **倒数日**：小卡里列表被 `@container (max-width: 260px)` 收起，但网格还留着两列 → 右半整片空白。
  现在同一处容器查询里把列也收成一列，主事件铺满（实测 hero 224/224）
- **快捷方式**：`slotGrid` 改成按格数直算（4×2 → 4 列×2 行 = **8 个槽位**，之前只有 2 个）
- **最近文档**：行数 = 高度 + 2（夹 3~6 行），2:1 卡片从 1 行变 **4 行**
- **文档统计**：饼图 `preserveAspectRatio` 由 `none` 改 `xMidYMid meet` + `aspect-ratio: 1`，
  2:1 卡片里不再被横向拉伸（实测比例 1.00）
- **天气**：预报行的容器断点 260 → **200**，226px 宽的小卡也能看到 6 天预报（实测 6 条）

验证方式：在设置 → 卡片库逐张选中，右栏真卡片预览逐个体检（15 张全覆盖）。

## v0.7.3 — 设置里的卡片预览改用真卡片（复用组件）

这正是「卡片可以放在任何地方」的一次实践：预览不是画出来的骨架，而是**同一份卡片组件 + 同一个外框**。

- `CardFrame` 增加 `preview` 模式：不渲染悬浮控件、不弹菜单、不响应点击
- 卡片库右栏改为：

  ```html
  <div class="set-card-live">            <!-- 2:1 画布 -->
    <CardFrame :card-id="picked.id" size="4x2" :w="4" :h="2" preview>
      <component :is="picked.component" size="4x2" :w="4" :h="2" />
    </CardFrame>
  </div>
  ```

- 实测 4 张卡的预览（画布 226×113）：时钟 `21:45:45`、日历 月历+今日格、天气「海原 -2° 晴…」、热力图纯网格
  —— 与桌面上同一份渲染，说明组件确实与环境无关
- 因为预览宽度只有 113px 高，顺带验证了各卡在小尺寸下的版式（`sizeTier` 的 mini/wide 分支）

## v0.7.2 — 设置项收紧 + 卡片库右栏预览 + 天气右栏修复

**设置项**
- 分组标题从 caption(12) 提到 **body(13) + 600 字重**，比设置项标签更醒目
- **去掉所有行内注释**（有的有一行、有的没有，行高参差不齐）：所有设置行统一 32px 高
- 单格边长那行不再带副标题

**卡片库交互重做**
- 中间列表只负责「选卡」：点一行高亮，右栏显示该卡的**预览卡**（图标 / 名称 / 说明）
- 右栏同时给「桌面已有 N 张」+「添加到桌面」+「移除一张」，添加动作统一在右栏完成
- 列表行不再各塞两个按钮，扫读更干净

**天气右栏（截图那处白框）**
- 原因：拆分 `PlacesDrawer` 时只搬了顶层规则，尾部两条「窄屏隐藏」规则漏在 `@container` 外面 →
  `.wx-places{display:none}` 变成全局生效，抽屉整块被隐藏；输入框/按钮的样式也因为规则没跟上而退化成白框
- 修法：14 条 `.wx-*` 右栏规则全部搬进抽屉组件；「窄屏收起」包回 `@container (max-width: 720px)`，
  并由 `open` prop（`showPlaces`）控制
- 实测：抽屉宽 240、输入框 28 高圆角 6、按钮 26 高圆角 8、地点卡圆角 12 + 深蓝底

## v0.7.1 — 设置改成三栏，卡片库重新独立

**结构**（`SettingsSheet` 重写，1040×660）

| 左 156px | 中 自适应 | 右 260px |
| --- | --- | --- |
| 分区导航（壁纸 / 组件设置 / 卡片库 / 关于），卡片库带 15 的计数 | 当前分区的设置项 | **实时反馈**：壁纸与组件设置显示预览卡（真实壁纸 + 当前外观）、卡片库显示统计、关于显示信息；底部统一「恢复默认」 |

- **卡片库从「组件设置」里拆出来**（原来滑轨和添加卡片混在一页，确实割裂）：
  新增 `ui/LibraryPanel.vue`，每行 = 图标 + 名称/说明 + 已放张数 + 移除 + 添加
- **壁纸面板去掉重复预览**（右栏已经是预览），顶部换成标题 + 一句说明
- **控件重做**：
  - 分组卡片（`.set-group`）承载标题与若干行，5 组：布局 / 动效 / 卡片 / 弹窗 / 壁纸
  - 开关换成标准 iOS 式（38×22 轨道 + 18px 圆钮，柔和过渡），替掉原来的「开/关」文字按钮
  - 键值表（`.set-kv`）、页面标题/说明（`.set-h2/.set-p`）统一
- 实测：三栏 156 / 584 / 260；组件设置 5 组 12 条滑轨 + 1 个开关；卡片库 15 行；右栏标题随分区切换（预览 / 统计 / 信息）

## v0.6.9 — 修两处样式串味（倒计日分类 / 热力图详情）

- **倒计日「分类」按钮失去样式**：表单搬进 `CountdownDetail.vue` 时只搬了容器 `.cd-chips`，
  按钮 `.cd-chip` 留在面板 → scoped 匹配不到。已把两条规则一起搬进子组件
  （实测 6 个 chip、圆角 999px、白底、可换行）
- **热力图详情面板版式塌了**：上一版把卡片与详情**共用**的 `heatmap/styles.css` 换成了卡片专用，
  详情丢了 `.hg / .hg-months / .hg-week / .hg-cell / .hm-panel`。
  修法：
  - `styles.css` 恢复为「详情用」的共用表（从 v0.6.5-2 取回，155 行）
  - 卡片改用**独立类名** `hc-*` 并把样式写进卡片自己的 scoped，两边彻底隔离
  - 实测：卡片 63 格 21×20px 无文字；详情 12 个月份标签 + 376 格，两行网格铺满

## v0.6.8 — 热力图卡只留网格，尺寸自适应不再错位

- 卡片**不再有任何文字**：删掉标题「写作热力图 / 近 N 周」、月份标签、三项统计、底部「N 天有写」与图例
- **只显示最近一部分**：列数 = 7 × 宽/高（让格子接近正方形），夹在 6~26 周
  - 4×2 / 8×4 / 12×6 → 14 周；2×2 / 4×4 → 7 周
- 网格改**单层** CSS Grid（7 行 × N 列，cell 直接是子项），去掉嵌套导致的行高塌陷
- 实测 4×6 卡片：9 周 × 7 行、格子 17×15px、无文字、无错位；卡片越大格子越大
- `heatmap/styles.css` 从 460 行降到 65 行（只留网格与档位配色）

## v0.6.6 — 修 v0.6.5 的两处回归

- **倒计日详情从三栏变两栏**：右栏组件把 `<aside class="cd-card cd-detail">` 放进了子组件，
  面板的 scoped 布局规则匹配不到它的根节点 → 右栏失去弹性宽度。
  修法：`<aside>` 留在面板里当布局容器，子组件只渲染内部（`.cd-detail-inner`），
  面板补 `.cd-detail` 的宽度/弹性规则。实测三栏 240 / 498 / 302 恢复。
- **热力图卡片错位**：形状档改造时我把 `weeks` 按档位改成 26 / 13，而图表按 53 周铺格 → 列错位。
  修法：`weeks` 恒为 53，档位只决定显示哪些块（月份行 / 图例 / 数字）。
  实测卡片恢复为 12月…11月 两行共 53 周，格与格对齐。

## v0.6.5 — 卡片样式去重 + 倒计日右栏拆组件（第 8、9 步）

**卡片样式（4760 行）去重**：把跨卡真正同构的部分提成 4 个语义工具类（`styles/index.css`）
- `.desk-panel-row`：5 个三栏详情面板的根骨架（DocStats / Memo / Pomodoro / QuickPick / Shortcut）
- `.desk-ellipsis`：5 处单行省略（导航名、图例、正文摘句、快捷名）
- `.desk-note`：8 处次级说明（时间戳、空态、副标题）
- `.desk-chip-row`：标签行
  实测五张面板 `display:flex / gap:8px / 高度正常`，没有版式回退。
  **说明**：原先估的 800~1200 行高估了——逐条比对后，15 张卡之间"完全相同"的声明块只有 12 组，
  实际可省约 1.1KB；其余 4600 行是各卡真实版式，不是复制粘贴。

**CountdownPanel 拆组件**：`CountdownPanel.vue` 1043 → **792 行**
- 新增 `CountdownDetail.vue`(394)：右栏「新建/编辑表单 + 事件详情」自成一体
- draft 用 `reactive` 本地副本 + 双向 `update:draft` 同步，`valid` 才能跟着重算
- 31 条右栏样式随组件搬走
- 实测：新建「测试事件」→ 保存 → 列表出现 1 条、详情标题正确

## v0.6.4 — 天气模块合成一个文件（并评估了开源库）

- `cards/weather/` 的 6 个 TS 模块（types 39 + codes 132 + net 187 + locate 138 + hooks 75 + 汇总 15）
  → **`weather.ts` 一个文件 559 行**，按 5 段注释分区：形状 / 码表 / 取数 / 定位 / 钩子
- 目录从 9 个文件降到 **4 个**：`weather.ts` + `WeatherCard.vue` + `WeatherPanel.vue` + `PlacesDrawer.vue`
- 评估过但**没有引入**的开源库（结论：都是为了换掉我们自己那 90 行解析，代价更大）：
  | 包 | 体积 | 为什么不用 |
  | --- | --- | --- |
  | `openmeteo` | 15KB + `flatbuffers` 288KB | 官方 SDK 走 flatbuffers（实测接口可用/2.1KB 响应），为替代 JSON 解析加一个 300KB 依赖；且只管国际源，国内区县仍要自己写 |
  | `openweather-apis` | 91KB | 需要 API key，国内区县无覆盖 |
  | `qweather-icons` | 1.1MB | 只是图标集，我们已用 lucide |
  | `china-division` | 190MB | 含地名但不含天气，且 AREAID 与天气接口不同源 |

## v0.6.3 — 样式与 ui 层再压一轮

- **两张样式表合一**：`ui/ui.css`(817) 并入 `styles/index.css`(398) → 唯一一份 1210 行
  （令牌 + 断点刻度 + 插件根 + 面板骨架 + 按钮 + 控件 + 卡片外框 + 桌面壳）
- 清掉 7 处分散的 `import "…css"`，样式只由 `index.ts` 引一次
- **ui 子目录清零**：`ui/settings/` 与 `ui/primitives/` 扁平化
  → `ui/WallpaperPanel.vue` `ui/CardsPanel.vue` `ui/Slider.vue`
- 合并样式表时 `.desk-wallpaper-mask` 被拆成两块，并回一块；说明文字里旧的 `ui.css` 路径全部更新
- `src/ui` 现在 **10 个文件、无子目录**

## v0.6.2 — core 收敛：尺寸归设计层，存储/缓存/日期归位（core 8 → 5 文件）

- `core/sizes.ts` → **`ui/sizes.ts`**：尺寸语义属于设计系统（和断点刻度、`is-<tier>` 同一层）
- `core/persist.ts` + `core/cache.ts` → 合入 **`core/store.ts`**：存储层只有一个入口
  （用户状态走 petal、派生缓存走 `desk-cache:`、旧键迁移也在同一段），8 处引用同步
- `core/dates.ts` 删除：只有倒数日与热力图用，按用途就地化
  - 倒数日的 6 个换算留在 `countdown.ts`（农历换算本来就是 tyme4ts）
  - 热力图只要日期键，就地两行（`dayKey`/`parseDay`）
- `src/core` 从 8 个文件收敛到 **5 个**：registry / store / image / daily / quickdocs

## v0.6.1 — ui 层合并 + 真实类型检查

- **类型检查换成 `vue-tsc`**：删掉 `src/shims.d.ts`（此前它把 `.vue` 声明成 any，等于没检查）。
  换完立刻暴露 22 个真实类型错误，已全部修掉（设置页 About 段缺变量、`addCountdownEvent` 签名、
  `WeatherPlace.admin1` 不存在、`DeskShell` 的 `io/measureTimer` 未声明、QuickPick/Recent 可空 doc 等）
- **`ui/primitives` 六件 → `ui/controls.ts` 一处**：GlassButton / SeriesNav / Segmented / Chips 用 `h()` 重写，
  `view.ts`（toast / copyText / docColor / docRows）一并并入；样式统一搬进 `ui.css`
  → `src/ui` 从 14 个文件降到 **9 个**（只剩 `Slider.vue` 需要拖拽状态）
- `core/sizes.ts` 21 → 16 行（删掉无人引用的 `SizeTier` 导出与防御分支）
- `tools/` 清理：删掉 6 个临时产物与 1 个未使用脚本，只留 `reload.mjs` + `verify/`

## v0.6.0 — 清理死令牌 + 详情右栏抽组件（第 7 步，重构收尾）

- 删掉 10 个零引用的设计令牌（`--desk-stroke-strong` `--desk-r-icon` `--desk-hit-min`
  `--desk-shadow-3` `--desk-fade-in` 等），令牌 86 → 76
- 保留 `--desk-bp-*` 五个断点刻度（@container 吃不到 var，它们只作说明源与守卫基准）
- `WeatherPanel.vue`(873) 的右栏「天气列表」抽成 `PlacesDrawer.vue`(300)：
  搜索 / 区县定位 / 候选 / 已存地点（置顶·删除）自成一体，面板只剩天气渲染 → 621 行
- 实测：详情双栏正常、逐时 20 条、7 日 7 条、右栏定位与搜索都在

## v0.5.9 — 文档与代码对齐（第 6 步）

- `ARCHITECTURE.md`：目录树按现状重写（含 weather 五模块、sizes/cache、settings 三页、embed 两文件）；
  新增「尺寸模型」章节（自由缩放 + 形状档 + 2:1 锁定 + 五档断点）；`layoutDesk` → `flowDesk`；
  验证清单换成现存脚本（check:types/dist/arch/bp + release:ship）
- `DESIGN.md`：「尺寸版式」由 `1x1/2x1/4x2` 表格改为形状档表；「天气卡」改为五模块 + 两条数据通路 +
  一条定位路径 + 容器查询表；清掉 7 个已不存在文件的引用

## v0.5.8 — 天气模块分层 + 缓存收口（第 4、5 步）

- `weather.ts`(601) 按职责拆成五个模块，对外仍只有一个汇总出口（import 路径不变）：
  `types.ts`(40) / `codes.ts`(133) / `net.ts`(203) / `locate.ts`(156) / `hooks.ts`(76) / `weather.ts`(16 汇总)
- 新增 `core/cache.ts`：localStorage 的唯一入口，命名空间 `desk-cache:` + TTL + 失败静默
- `net.ts` / `locate.ts` 里 6 处裸 `localStorage` 全部改走 `core/cache`（实测键变成 `desk-cache:weather:36.56,105.65`，无残留旧键）
- 文档约定回到「用户状态存 petal，只有派生缓存可落 localStorage」

## v0.5.7 — 断点收敛（重构第 3 步）

- 9 个文件的 `@container` 断点统一到五个刻度：120 / 200 / 260 / 460 / 720
  （此前分散为 110/149/170/180/199/259/719/759 等 13 种随手值）
- `styles/index.css` 新增刻度表 `--desk-bp-short/narrow/mid/wide/panel`（作为唯一说明源）
- 新增守卫 `pnpm check:bp`：断点越界即失败，并接入发版门禁

## v0.5.6 — 文件合并（每层少 4 个碎文件）

- `core/icons.ts`(21) → 并入 `index.ts`
- `embed/insert.ts`(60) → 并入 `embed/cards.ts`
- `ui/settings/AboutPanel.vue`(50) → 并入 `SettingsSheet.vue`（静态页不必单开文件）
- `ui/settings/CardsLibraryPanel.vue`(77) → 并入 `CardsPanel.vue`（「组件设置」页底部接「卡片库」）
- 设置导航从 4 页收敛为 3 页：壁纸 / 组件设置 / 关于

## v0.5.4 — 恢复类型契约 + 类型检查进门禁（重构第 1 步）

- 补回被误删的 `CardSize` 类型（11 个文件在 import 一个不存在的类型，vite 不报错所以一直静默）
- 新增 `src/shims.d.ts`（`.vue` / `.css` 模块声明），`tsconfig` 改用 Bundler 解析、去掉 node 类型依赖
- `package.json` 加回 `typescript` 与 `check:types` 脚本
- `release-ship.sh` 前置三道门禁：`check:types` → `check:dist` → `check:arch`，任一失败不发版
- 顺手修掉 7 处存量类型错误（embed 重复 import、countdown 的 Component 类型、store 单例 any 收口、platform 类型）

## v0.5.3 — 版号归零 + 许可与元数据修正

- 版本号改为语义化的 `0.5.3`（此前沿用了内部迭代号 5.x）
- `LICENSE` 版权人改为项目作者；`package.json` 补 `author` / `repository` / `homepage` / `bugs`
- `plugin.json` 修正 `url`（原指向模板仓库）、中文 `displayName` / `description`
- 修复天气面板指标行被清理误删导致的单列排布（`.wx-meta` / `.wx-now` / `.wx-hour-time` 回归）
- 收进私有仓库 `mm-o/desk-cards`，每条发版打 tag + Release，可随时回退

## v3.49.2 — 弹窗结构规则落档（DESIGN.md）

把「壳透明 + 栏是面 + 外 18 内 6 + 卡片裁切/弹窗滚动」四条写成 `docs/DESIGN.md` 的《弹窗结构规则（底层约定）》：
六种位置类 `is-top/is-bottom/is-left/is-right/is-mid/is-solo` 的定义、滚动层的标准套法、标题栏 48px 与同宽 inset 的来由，
并明确禁止卡片内联覆盖 `border-radius`。代码侧无改动（规则本就只在 `ui.css` / `Sheet.vue` 各一份）。

## v3.11.0 — 所有弹窗加顶部标题栏（图标 + 标题 + 钉住/全屏/关闭），标题栏自己一块

- `Sheet` 新增 `title` / `icon` 两个 props：顶部固定一条 **52px 标题栏**（`.desk-sheet-head.desk-pane`），左边线性图标 + 卡片名，右边依次是**钉住 / 全屏（调用方的动作）/ 关闭**——三项都是 28px `GlassButton`，不再悬浮在内容上。
- 标题栏与内容栏之间留 `--desk-detail-gap` 的缝；`ui.css` 里给栏加的「顶部 46px 让位」补丁随之删除（标题栏占位后不再需要）。
- 卡片有了图标：`CardDef.icon`（时钟 `Clock` / 日历 `CalendarDays` / 天气 `CloudSun` / 倒数日 `CalendarClock` / 热力图 `Grid3x3` / 一言 `Quote` / 英语 `Languages` / 诗词 `ScrollText`），详情标题栏与后续卡片库共用这一份。
- 设置弹窗走同一套：`title="设置"` + `Settings` 图标，左导航 / 右面板各自一块 `.desk-pane`。
- 白天/夜间：卡片与弹窗配色全部走 `--desk-*`（`--desk-surface` 在 `.body--dark` 下自动变 `#222`，`--desk-pane` 由它算出来），玻璃材质与文字对比两套外观都成立。

**实测**：`shot-heatmap / countdown / weather / calendar / chrome / layout / sizes / consistency` 的 `errorCount` 与 `overflowCount` 全 **0**；`shot-settings` 的 1 条仍是 dev 页 `/api/network/forwardProxy` 404（harness 无内核代理，既有现象）。`check:dist`、`check:arch`（0 违规）通过。

## v3.10.1 — 修热力图分段错位 / 日历右栏透明；弹窗栏不透明度统一 80% 且可调；设置也分两栏

**1）热力图 12/5/6/11 月「没有格子」**：上一版把两段网格按 `aspect-ratio` 居中了，月份标签却按整行宽度百分比定位，标签落到网格外面，看起来像那几个月的格子没了。改成两段各自**铺满宽度**（格子略扁但严格对齐），12 个月分两段完整显示。

**2）日历右侧纯透明**：上一版只给左栏加了 `.desk-pane`，右栏漏了。补上同一块近纯色毛玻璃。

**3）弹窗栏的不透明度统一成 80%，并做成设置项**：

- 令牌 `--desk-pane` 改成 `color-mix(面板色 calc(var(--desk-pane-opacity) * 100%), 透明)`，默认 `0.8`；
- `Appearance.paneOpacity`（默认 0.8）+ 设置 → 组件设置 →「弹窗 · 栏不透明度」滑轨（60%–100%），改完所有详情栏与设置栏立即跟着变；
- 详情与设置共用同一个 `.desk-pane`，不再各写一份透明底。

**4）设置也分两栏**：`SettingsSheet` 的左导航 / 右面板各自是一块 `.desk-pane`，去掉原来的竖分隔线，栏间留 `--desk-detail-gap` 的缝（和详情同一套刻度）。

**实测**：热力图详情 1040×460、两段 27/26 周、12 个月标签全部落在网格内；`shot-heatmap / countdown / weather / calendar / sizes / consistency / layout / chrome` 的 `errorCount` 与 `overflowCount` 全 **0**；`shot-settings` 的唯一 1 条是 dev 页里 `/api/network/forwardProxy` 的 404（harness 没有内核代理，既有现象）。

## v3.10.0 — 全面统一：卡面材质、详情分栏、栏的对比度、钉住、热力图两段

**1）卡面材质统一**（`registry.surface` 一处决定，卡片不自己写底色）

| 卡 | 之前 | 现在 |
| --- | --- | --- |
| 日历 | solid | **solid**（不变） |
| 热力图 | glass（无底色） | **solid** |
| 倒数日 | solid | **solid**（不变） |
| 天气 | glass + 渐变 | **solid + 天气图片背景**：`skyBackdrop()` = 同色系渐变叠在思源题头图上（按天气码稳定挑图），昼夜/天气状况仍可读 |
| 时钟 / 一言 / 英语 / 诗词 | glass | **glass**（照片卡，内容本身就是图） |

**2）详情弹窗：栏分开，不再垫一层大玻璃**

- `Sheet` 外壳改成透明（去掉 `--desk-glass-fill` 底、描边、阴影、`backdrop-filter`），面下沉到每一栏。
- 新增 `ui.css` 的 `.desk-pane`：**近纯色毛玻璃**（`--desk-pane` = 面板色 92% + `blur(18px)` + 1px 边 + 轻阴影），对比从「玻璃上的 76% 白」提到 92%，字终于看得清。
- 四张卡详情都改成栏式：日历（左月历 / 右详情）、天气（左图 / 右地点）、倒数日（三栏）、热力图（左图 / 右统计），栏与栏之间 `--desk-detail-gap` 的缝，`padding-top: 46px` 给右上动作行让位。

**3）钉住（所有详情弹窗统一）**

`Sheet` 右上动作行固定三项：**钉住 / 调用方的动作（全屏）/ 关闭**，全是 28px `GlassButton`。点钉住后：

| 项 | 未钉 | 钉住 |
| --- | --- | --- |
| 遮罩 | `rgba(2,6,23,.42)` + `blur(8px) saturate(1.2)` | **透明 + `backdrop-filter: none`** |
| 点遮罩 | 关闭 | **不关**（`maskClosable` 让位） |
| 按钮 | 描边图标 | `is-on` 高亮 + 文案变「取消钉住」 |

实测：`background: rgba(2,6,23,0.42) → rgba(0,0,0,0)`、`backdrop: blur(8px) saturate(1.2) → none`、点遮罩后弹窗仍在（`stillOpen: true`）。

**4）热力图 12 个月分两段**

`heatmap.ts` 的 `splitGrid()` 把 53 周拆成 ≤27 周的两段，每段自带月份标签；段内按「高度 × 周数/7」定宽并居中，格子仍是正方形。详情从一条 53 周的长带变成上下两张半年图；4x2 卡片同样分两段。

**实测**：热力图五档 `clipped: false`（1x1 70 格 / 2x1 140 / 2x2 126 / 4x2 376 / 2x4 182），详情 1040×460、左栏 764（`.desk-pane` 圆角 18）、371 格；`shot-heatmap / shot-countdown / shot-weather / shot-calendar / shot-sizes / shot-consistency / shot-layout / shot-chrome` 的 `errorCount` 与 `overflowCount` 全 **0**。

## v3.9.1 — 热力图视觉按 HIG 重做：单一色相 + 平涂 mark + 玻璃容器

上一版把「毛玻璃 / 液态玻璃 / 水墨」全叠在**数据标记**上了：每格一个径向渐变 + 内高光 + 0.3px 虚化，颜色还走青→蓝→靛→紫四段。问题有两个——数据标记成了糖豆；色相是类别通道，拿四段色相表示强度会让 4 档读成 4 个类别。

按 apple-design-skill 重做：

| 项 | 改前 | 改后 | 依据 |
| --- | --- | --- | --- |
| 色阶 | 青 `#22d3ee` → 蓝 → 靛 → 紫 `#8b5cf6` 四段色相 | **单一色相 4 档**：主色 34 / 56 / 78 / 96% 透明度叠在玻璃上；0 档 = 文字色 6% 近透明 | `charts.md › Color`、`color.md`「一种颜色只表示一件事」 |
| 标记 | 径向渐变 + 内高光 + 外发光 + `blur(.3px)` + `border-radius: 32%` | **平涂小圆角方块**（radius 3、间隙 3px），无渐变无高光 | 数据标记要干净，质感属于容器 |
| 颜色来源 | 写死 hex（深色外观下不成立） | 全部 `color-mix(--desk-accent, transparent)`，跟思源主题与深浅外观走 | `dark-mode.md › Dark Mode colors`「avoid hard-coded values」 |
| 打开动画 | `scale .4` + `blur 5px` + `opacity`，640ms | `opacity + scale .72`，**480ms**，错峰 `列×6ms + 行×5ms`（合计 **0.342s**） | `motion.md`「Respect people's motion preferences」 |
| 右侧条形 | 主色实色、6px | 主色 72% + 面板色、5px | 与主图同一档色 |

**实测**（`shot-heatmap`）：371 个网格格子 `animationName: hg-bloom`、`duration: 0.48s`、最后一格 `animation-delay: 0.342s`、`running: true`；`emulateMedia({ reducedMotion: 'reduce' })` 后 `animationName === 'none'`（`reducedMotionOff: true`）。五档卡片 + 6 张小格 `overflowCount: 0`，`errorCount: 0`；其余六个验证脚本同样全 0。

## v3.9.0 — 写作热力图：查了思源有没有更标准的取数法（顺手修一个隐藏 bug）+ 水墨液态玻璃重做

### 取数：SQL 仍是唯一标准入口，但写法与参数都改了

先查了内核路由（`kernel/api/router.go`）：思源**没有** `/api/stats/*` 这类聚合接口，只有 `getTreeStat`（单文档）这类；官方聚合入口就是 `POST /api/query/sql`。所以问题不在「有没有别的接口」，而在**这条 SQL 有没有按规矩写**。

| 项 | 改前 | 改后 | 依据 |
| --- | --- | --- | --- |
| 行数上限 | **没写 `limit`** | `limit 371` | 思源 SQL 默认只回 **64 行**：实测 `select id from blocks` → 64 行，带 `limit 100000` → 13625 行。活跃日 >64 天的库会被静默截断，热力图只剩前半段 |
| 去重写法 | `union` + `count(*)` | `union all` + `count(distinct id)` | 语义相同（当天新增或修改过的块数），少一次去重物化：同库 5 次中位数 **72ms → 62ms** |
| 执行计划 | — | `SCAN blocks`（`created/updated` 无索引） | 因此只取窗口内的天、返回 ≤371 行，不把整表拉回渲染进程 |

### 视觉：毛玻璃 + 液态玻璃 + 水墨晕开 + 雨点式铺开

- 一格 = 一滴墨（`border-radius: 32%` + 0.3px 虚化），不再是小方块；每格 `radial-gradient(中心亮 → 本色 → 边缘更深)`，像墨落进水里化开。
- 色阶改成 **青 → 蓝 → 靛 → 紫**（`#22d3ee → #38bdf8 → #6366f1 → #8b5cf6`），**不透明度同时 55% → 95%**：色彩更丰富，但仍是单通道强度（色相只沿一条线走）。
- 顶部 `inset` 内高光 + 极淡外发光：压在玻璃卡面上有液态玻璃的厚度感；0 档是玻璃上的小凹面。
- **打开像雨点晕染**：`@keyframes hg-bloom`（`scale .4→1` / `blur 5px→0` / `opacity 0→1`），`animation-delay: calc(var(--col)*7ms + var(--row)*9ms)`，53 列约 0.4s 扫过；`prefers-reduced-motion: reduce` 时关闭。卡片上不放动画。

**实测**（`shot-heatmap`）：打开后 **160ms** 时 376 格里 **185 格**正在动画中途（`midFlight: 185`），`animationName === hg-bloom` 为真；铺满后 `overflowCount: 0`、`errorCount: 0`；`shot-sizes` / `shot-consistency` / `shot-layout` / `shot-chrome` / `shot-weather` / `shot-countdown` 同样全 0。

## v3.8.0 — 新卡片「写作热力图」：内核 SQL 取数，两栏详情看一整年

**新增**：`cards/heatmap/`（`HeatmapCard.vue` + `HeatmapPanel.vue` + `heatmap.ts` + `heatmap.css`），注册表加一行，`detail: HeatmapPanel`。

- **取数照 siyuan-dashboard 的做法**：直接 `POST /api/query/sql`，`blocks.created / updated` 取前 8 位归到天，`created` 与 `updated` 用 `UNION` 去重 → **当天新增或修改过的块数**。一条 SQL 拿到整年，卡片与详情共用，缓存 60 秒；失败给「读取写作记录失败 + 重试」。
- **分档**：0 + 主色 25/45/68/100% 四档，档位按有写的那些天的**四分位**切（个别高产日不会把整年压成一个颜色）。
- **卡片五档**：1x1 10 周 / 2x1 20 周 + 一句统计 / 2x2 18 周 + 三个数字 / 4x2 53 周（一年 + 月份 + 图例）/ 2x4 26 周 + 月份。
- **详情两栏**（`min(1040px,92vw)` × `min(360px,78vh)`）：左 762 一年热力图（月份、周一/三/五、hover 读数、图例），右 240 四个数字 + 「最近活跃」条形列表；窄屏上下两段。
- **设计走 apple-design-skill**：`charting-data`（一张图只讲一件事、细节按需展开、必备标题/图例/口径说明）、`accessibility`（不靠颜色单通道，数字与列表同时给结论）、`color`（单一色相 5 档，0 档用文字色）、`layout`（左图右数、等基线、分组留白）、`typography`（13/11/10，不用细体）、`charts`（最近活跃用条形表达总量）。

**实测**（`node tools/verify/shot-heatmap.mjs`，SQL 用确定性代答；真实库另测）：

| 尺寸 | 卡片 | body scroll | 溢出 | 周数 / 格子 |
| --- | --- | --- | --- | --- |
| 1x1 | 178×178 | 142 / 142 | 0 | 10 / 70 |
| 2x1 | 370×178 | 142 / 142 | 0 | 20 / 140 |
| 2x2 | 370×370 | 334 / 334 | 0 | 18 / 126 |
| 4x2 | 754×370 | 334 / 334 | 0 | 53 / 371（+5 图例块） |
| 2x4 | 370×754 | 718 / 718 | 0 | 26 / 182 |

详情：弹层 **1040×360**、左 **762** / 右 **240**、53 周 = **371** 格、月份标签 **12** 个、四个数字 `235 天有写 / 6 天连续 / 32 最长连续 / 25774 块合计`、最近活跃 6 行；hover 后底部读数从「单日最多 220 块」变成 `2026-11-15 · 28 块`；失败态显示占位 + 重试，点了能恢复；窄屏（面板 697）转上下两段。`overflowCount: 0`、`errorCount: 0`。

真实内核（本机 13625 个块）：同一语句 **76ms** 返回 50 个活跃日，单日峰值 **116 块**。

## v3.7.2 — 修倒数日空态：「新建第一个」按钮不居中

**问题**：空列表时「还没有倒数日 / 新建第一个」里，标题居中、按钮却偏右。量出来按钮中心比列表栏中心右移 **228px**、`margin-left` 算成 **455px**。

**根因**：`.cd-primary` 这条药丸按钮规则里带了 `margin-left: auto`——那是给工具栏「+ 新建 倒数日」靠右用的，被空态里同一个类复用，于是把按钮推到了右侧。

**改法**：`.cd-primary` 本体去掉外边距，靠右只在工具栏上下文给（`.cd-toolbar .cd-primary { margin-left: auto }`）。

**实测**（`dev-dist`，1080 弹层）：

| 面板 | 列表栏中心 | 标题中心 | 按钮中心 | 偏移 |
| --- | --- | --- | --- | --- |
| 1080（宽屏，544px 列表栏） | 670 | 670 | **670** | **0** |
| 760（窄屏，679px 列表栏） | 380 | 380 | **380** | **0** |

改前同一处：按钮中心 898、偏移 **+228**。

## v3.7.1 — 倒数日：去掉卡片白边，默认给上节日（春节按农历算）

**问题 1**：卡片外圈有一圈白边。根因是卡片吃了 `--desk-card-pad-y/-x`（12–20px 的外留白），主事件块又被 12px 圆角包住，白面在四周露出一整圈。

**改法**：`.cd-card` 的 `padding` 归零、主事件块 `border-radius: 0`（圆角交给外框裁），白的只留在块与块的缝隙里；列表行左右各留 4–10px（别贴死卡片边）。`1x1` 现在就是「整卡封面 + 标题/数字」。

**问题 2**：新装是空列表。参考实现的倒数日是带内容进入的，而且它的事件模型里本来就有 `isLunar`。

**改法**：默认写入 4 个节日（春节 / 中秋 / 国庆节 / 元旦，分类「节日」、每年重复），春节与中秋走**农历**；状态里加 `seeded` 标记，只种一次（用户全删后不再长回来）。为此新增 `core/dates.ts`（日期键 / 天数差 / 公历·农历的「下一次」），`countdown.ts` 与 `store.ts` 共用，不重复写历法。

**实测**（`shot-countdown.mjs`，单格 180 / 1440 视口）：

| 尺寸 | 卡片 | body scroll | 溢出 | 列表行 |
| --- | --- | --- | --- | --- |
| 1x1 | 178×178 | 178 / 178 | 0 | 0 |
| 2x1 | 370×178 | 178 / 178 | 0 | 0 |
| 2x2 | 370×370 | 370 / 370 | 0 | 2 |
| 4x2 | 754×370 | 370 / 370 | 0 | 3 |
| 2x4 | 370×754 | 754 / 754 | 0 | 3 |

默认内容（今天 2026-11-15）：`元旦 2027-01-01 周五 还剩47天` · `春节 2027-02-06 周六 还剩83天` · `中秋 2027-09-15 周三 还剩304天` · `国庆节 2027-10-01 周五 还剩320天`；分类计数 `全部分类4 / 节日4`。编辑春节时表单里出现「按农历」且为开、重复=每年。`overflowCount: 0`、`errorCount: 0`。

## v3.7.0 — 新卡片「倒数日」：三栏详情照 daysMatter 的源码重做

**新增**：`cards/countdown/`（`CountdownCard.vue` + `CountdownPanel.vue` + `countdown.ts`），注册表加一行，`detail: CountdownPanel`。

- **详情三栏，尺寸/间距/圆角按参考实现的 daysMatter 照抄**：左「分类」200px（7 个分类按钮：图标用分类色 + 名称 + 数量）｜中「列表」自适应（分类胶囊 + 全部/即将到来/已过去 分段 + 「+ 新建 倒数日」药丸 + 主事件大卡 + 事件行）｜右「详情」300px（128px 封面头 + 标题 + 还剩/已经 + 40px 大数字 + 日/周/月/年 分段 + 目标日/重复/置顶 + 编辑/删除）。页面留白 8、栏间距 8、三栏卡片 20px 圆角。
- **卡片五档尺寸**：1x1 标题+数字 / 2x1 +目标日 / 2x2 +2 行 / 4x2 左主事件右 3 行 / 2x4 主事件 + 5 行；主事件是「封面压暗 + 白字」大块，其余是「分类图标块 + 标题日期 + 数字」行。卡面实色（`surface: "solid"`）。
- **数据**：`core/store.ts` 第五组状态 `countdown`（键 `countdown`，`bootStore()` 读一次 + `watch` 存盘）；分类名/颜色取它的原值；天数按本地零点算；四种单位（天 / 周 / 个月 / 年）；「每年」自动取今年或明年；排序=置顶 → 未来 → 今天 → 过去。
- **框架新增一个字段**：`registry.detailSize?: { width, height }`（这个面板要 `min(1080px, 92vw)` × `min(680px, 86vh)`），默认弹层仍是 760×560。
- 编辑不弹二级弹层：详情栏整块切成表单（标题 / 日期 / 分类胶囊 / 重复 / 置顶），窄屏下面板宽 <760 时左栏收进胶囊行、详情盖在列表上并可「返回」。

**实测**（`node tools/verify/shot-countdown.mjs`，单格 180 / 1440 视口）：

| 尺寸 | 卡片 | body scroll | 溢出 | 列表行 |
| --- | --- | --- | --- | --- |
| 1x1 | 178×178 | 142 / 142 | 0 | 0 |
| 2x1 | 370×178 | 142 / 142 | 0 | 0 |
| 2x2 | 370×370 | 334 / 334 | 0 | 2 |
| 4x2 | 754×370 | 334 / 334 | 0 | 3 |
| 2x4 | 370×754 | 718 / 718 | 0 | 4（共 5 条事件） |

详情：弹层 **1080×680**、左 **200** / 中 **546** / 右 **300**、圆角 `20px`、5 条事件、分类计数 `全部分类5 / 纪念日2 / 节日1 / 生活1 / 工作1 / 目标0 / 其他0`。
新建「敦煌旅行 / 2027-05-01 / 目标」后：列表 5 → **6**、全部分类 6、目标 1、详情显示该事件；切分类「纪念日」→ 2 条；切「已过去」→ 2 条；单位 `日 12天 → 周 1周 → 月 0个月 → 年 0年`；置顶 `false → true`；删除 6 → 5。
窄屏（面板 697px）：左栏 `display:none`、胶囊行出现、详情默认隐藏 → 点一条盖上 → 「返回」收起。`overflowCount: 0`、`errorCount: 0`。

## v3.6.3 — 修 v3.6.2 的回归：详情底部动作组散架（按钮不在一条线）

**问题**：v3.6.2 里我把 `ui.css` 的 `.desk-fab`（`display:flex; align-items:center; gap:8px`）当成死代码删了 —— 判断依据是一次跑偏的 grep（`src\**\*.vue` 在 PowerShell 里不是递归匹配，结果为空）。实际有 4 处在用：`SeriesNav.vue` 的 ‹ › 翻页组，以及 每日一言 / 每日英语 / 每日诗词 三张卡详情底部的动作组。少了这条，组内按钮退回行内流，跟着各自行高落位 → 看起来不在一条线上。

**改法**：把 `.desk-fab` 规则原样放回 `ui.css`（并加注释说明谁在用）。`--desk-fab`（34px 尺寸令牌）确实没人用，保持删除。

**实测**（dev harness，详情底部）：

| 动作组 | display | gap | 组高 | 按钮 | 同一行 |
| --- | --- | --- | --- | --- | --- |
| 上一条 / 下一条 | `flex` | 8px | 28 | 28×28，y 都是 497 | `oneRow: true` |
| 喜欢 / 复制 / 换一张背景 | `flex` | 8px | 28 | 28×28，y 都是 497 | `oneRow: true` |

`shot-consistency`（三张卡 卡片↔详情同源 + 翻页）全绿；本次同时把 `.desk-fab` 写回 `DESIGN.md` 的结构示例。

## v3.6.2 — 圆形按钮只留一档：详情右上角的「全屏 / 关闭」终于一样大

**问题**：卡片详情的右上角并排两个键——「全屏」是 `GlassButton` 默认档 **34×34**（38% 深色 + `blur 18`，图标 16），「关闭」是手写 `<button>` **28×28**（45% 深色 + `blur 12` + 14% 白描边，图标 15）。大小、材质、描边、图标尺寸全不一样，位置还是用 `right: calc(12px + 28px + 8px)` 硬算出来的。

**改法**（一处真源，不再各写）：

1. `GlassButton` **删掉 `mini` 变体**，只留一档 28px（`--desk-hit`）+ 34% 深色 + `blur 12` + 26% 白描边 + 14px 图标；`--desk-fab`（34px）令牌随之删除。
2. `Sheet` 新增 `#actions` 插槽：右上角变成一行 `display:flex; gap: 8px` 的动作行，**关闭键（`GlassButton`）也在这一行里**，调用方只塞按钮，不再算位置。
3. `DeskShell` 把详情里的「全屏」塞进插槽；删除 `.desk-detail-full` 的绝对定位与 34px 覆盖；全屏层的「退出全屏」也从 34 降到 28。
4. 顺带删掉 `ui.css` 里没人用的 `.desk-fab` 规则；验证脚本里的旧选择器 `.desk-sheet-float-close` 统一改成 `.desk-sheet-close`。

**实测**（`shot-icons` / `shot-chrome` / `shot-layout` / `shot-tooltip` 真机）：

| 按钮 | 改前 | 改后 |
| --- | --- | --- |
| 详情「全屏」 | 34×34，`rgb(20 22 28/38%)`，图标 16 | **28×28**，`rgb(20 22 28/34%)`，图标 14 |
| 详情「关闭」 | 28×28，`rgb(15 23 42/45%)` + 14% 描边，图标 15 | **28×28**，同左 | 
| 全屏层「退出全屏」 | 34×34 | **28×28** |
| 位置 | `right = 12 + 28 + 8` 硬算 | 同一 flex 行，`gap: 8`（实测 全屏 x=943 / 关闭 x=979，y 都是 183） |

`shot-icons` 实测弹层与卡片上 9 个圆形键（全屏 / 更多 / 全屏 / 关闭 / 上一条 / 下一条 / 喜欢 / 复制 / 换一张背景）全部 `fill: none`、`stroke 1.7px`、`size 14`；`shot-chrome` / `shot-layout` / `shot-sizes` / `shot-consistency` / `shot-weather` 的 `errorCount` 均为 0；`shot-tooltip` 真机读 `#tooltip`，关闭键提示「关闭」、位置在按钮上方。

## v3.6.1 — 修天气卡「开机就失败」：内核代理 12s 超时不够冷启动

**现象**：刚打开思源时天气卡显示「天气加载失败」，报 `code: 8 / forward request failed … TLS handshake timeout`。

**根因**：`forwardProxy` 默认 `timeout: 12000`，而本机对 `api.open-meteo.com` 的**冷连接**（TLS 握手 + Cloudflare 边缘）要 10s 以上。实测同一个 URL、连续 5 次：

| 内核代理 timeout | 成功次数 | 单次耗时 |
| --- | --- | --- |
| 12000ms | **0 / 5** | 每次卡在 10.04s 报 TLS handshake timeout |
| 30000ms | **5 / 5** | 冷启动 5.18s，热连接 1.45–1.53s |

**改法**（`cards/weather/weather.ts`）：

1. 两个请求（天气 / 地理搜索）显式传 `30_000`，不再用 12s 默认值。
2. 刷新失败时**先用这个地点上一份缓存**（哪怕已过期）：卡片已经拿到过数据就不会再闪成失败态，下次打开再试。
3. 失败文案收成一句人话（`网络超时，稍后重试` / `天气服务暂不可用` / `天气加载失败`），不再把 Go 的整串错误塞进卡片。
4. 右侧地点列表改**并行**取（原来是串行 await）：命中缓存的地点当帧就显示，不被另一个地点的冷启动堵在后面。

**实测**：真机（真思源，1440×940）整页加载后 **8.91s** 卡片出数据（=冷启动 TLS），`failing: false`；详情左 518px / 右 240px / 小时 24 条 / 7 日 7 列；右侧两个地点都带各自温度（北京 阴 9° 最高11° 最低4°；中卫 晴 3° 最高7° 最低1°）。`shot-weather` 里失败用例已改成复刻内核真实错误形状，卡片显示「网络超时，稍后重试」+ 重试按钮，点重试能恢复；`overflowCount: 0`、`errorCount: 0`。

**同版本第二个修复：小格桌面上多日预报挤到重叠**。尺寸档只说明「几格」，像素宽度由桌面卡片数决定——6 张卡的桌面单格只有 ~76px，`4x2` 实际只有 **316×152**（不是 754×370），7 列会互相压字。改法：把排版层拆成 `.wx-body`（容器查询挂在 `.wx-card` 上、排版层在内层，因为容器不能查询自己），按**实际宽度**再降档：

| 内容宽 | 处理 |
| --- | --- |
| `≥460px` | 按尺寸档正常排 |
| `<460px` | `4x2` 退回竖版、只留 3 日、隐藏指标行；多日一律 3 列 / 3 行；`2x4` 行内只留「星期·图标·温度」 |
| `<200px` | 只剩地点 + 图标 + 温度（`2x2` 居中），`2x4` 例外（一行一天，窄也放 3 行） |

实测（`shot-weather.mjs` 新增 `small` 段落：桌面放 6 张卡、单格 ~76px）：`4x2` 335×161 显示 3 列、`2x4` 161×335 显示 3 行、`2x2` 161×161 只剩地点+温度；`scrollHeight=clientHeight`、相邻多日列 x/y 均不相交（`overlaps: []`）、`clipped: false`，`overflowCount: 0`。

## v3.6.0 — 新卡片「天气」：对齐参考实现的天空渐变卡面 + 两段式详情（天气列表）

**新增**：`cards/weather/`（`WeatherCard.vue` + `WeatherPanel.vue` + `weather.ts`），注册表加一行，`detail: WeatherPanel`。

- **样式按源码重做**：卡面与详情都铺「天气状况」渐变（晴天/多云/阴/雾/雨/雪/雷暴 × 白天/夜间共 14 套，取值照它 `.weather-*` 的渐变，rain/snow/thunder 它用 webp 贴图，这里改成同色系渐变）+ 白字；详情区块 `rgb(255 255 255 / 8%)` 圆角块、80px 温度、7 日 7 列 + 折线，右栏 `w-60`（240px）「天气列表」地点卡片（22px 温度 + 最高最低，当前项亮边）。
- 数据源（免 key）：地理搜索 `geocoding-api.open-meteo.com/v1/search`、天气 `api.open-meteo.com/v1/forecast`（当前 + `hourly` 24 小时 + 7 日，同一个接口追加 hourly 参数）；两者都走 `core/image.ts` 的 `forwardProxy`。参考实现的接口要 key、走自家代理，只借 UI 不借接口。
- 状态：`core/store.ts` 第四组状态 `weather`（键 `weather`，`bootStore()` 读一次 + `watch` 存盘），默认一个地点（北京 39.9075 / 116.39723 / Asia/Shanghai），只剩一个时不许删。
- 每个地点缓存 10 分钟（内存 Map），飞行中的请求共享一个 Promise；切地点保留旧数据到新数据到；失败显示「占位 + 重试」，不自动重试。
- WMO 天气码 26 个全映射（未知码「—」），`0/1/2` 夜间换夜间图标。
- 五档尺寸按内容裁：1x1 图标+温度 / 2x1 +地点+今日高低温 / 2x2 +描述+体感湿度风+3 日 / 4x2 左当前右 7 日 / 2x4 竖版+5 日列表；多日预报统一套白/8 圆角块。`2x4` 又窄又高，字号改用 `cqw` 跟随宽度。

**实测**（`node tools/verify/shot-weather.mjs`，单格 180 / 间距 12 / 1280 视口）：

| 尺寸 | 卡片 | scrollHeight / clientHeight | 溢出元素 | 3~7 日 |
| --- | --- | --- | --- | --- |
| 1x1 | 178×178 | 178 / 178 | 0 | — |
| 2x1 | 370×178 | 178 / 178 | 0 | — |
| 2x2 | 370×370 | 370 / 370 | 0 | 3 |
| 4x2 | 754×370 | 370 / 370 | 0 | 7 |
| 2x4 | 370×754 | 754 / 754 | 0 | 5 |

详情（760×560 弹层）：左「天气」**518px**、右「天气列表」**240px**（`rgba(255,255,255,0.07)` 底 + 毛玻璃、无分隔线）、`flexDirection: row`、圆角块 **2** 个、「天气状况」小时列 **24** 条、7 日 **7** 列、面板背景实测为当前天气的渐变（阴天 `linear-gradient(35deg, rgb(53,69,100) 30%, …)`）。
窄到 602px 弹层：`column`，右栏 `display:none`、「管理地点」出现，展开后右栏落在左栏下方（`stacked: true`）。
搜索「上海」返回 7 条候选，点第一条后地点数 1 → 2、`activeId` 切到上海、卡片标题 北京 → 上海；再点「北京」切回、`activeId` 跟回北京；右侧地点卡显示各自 `11° / 最高11° 最低4°`。`errorCount: 0`、`overflowCount: 0`。

## v3.5.0 — 列数按卡片总格数定：一行铺满整个宽度

**问题**：v3.4.0 把桌面锁成 1350px 居中，2500 宽下两侧各空 598px，行尾还空 2 格 —— 右侧看着还是空。

**根因**：列数是「按宽度推」的（参考实现那样）。参考实现桌面是几十个小图标、格子 60px，按宽度推列数行永远是满的；卡片少而大时，按宽度推出来的列数总是多于卡片需要的格数，行尾必然空一截。

**改法**：列数反过来由内容定，单格再去填满宽度：

1. `cols = clamp(Σ卡片格数, 4, 16)` —— 5 张卡共 12 格就开 12 列，一行正好装完；
2. `unit = max(48, min(appearance.cell, (容器宽 - 间距×(cols-1)) / cols))` —— 单格铺满容器，到「单格边长」上限就封顶；
3. 网格仍是定宽 + `margin: 0 auto`，只有单格顶到上限时才居中收窄（对称留白）；
4. `DEFAULT_CELL` 120 → 180；设置里去掉 v3.4.0 加的「桌面宽度」，只留「单格边长」（88–260）—— 它现在同时决定卡片大小和桌面宽度。

**实测**（5 张卡：2x2 ×4 + 4x2 = 12 格，间距 12）：

| 视口 | 单格上限 | 单格 | 网格宽 | 两侧留白 | 卡片 | 行尾 |
| --- | --- | --- | --- | --- | --- | --- |
| 2500 | 180 | 180 | 2292 | 76 / 76 | 372 ×4 · 756 | 0 |
| 1440 | 180 | 113 | 1384 | 0 / 0 | 221 ×4 · 453 | 0 |
| 1100 | 180 | 76 | 1044 | 0 / 0 | 164 ×4 · 340 | 0 |
| 2500 | 260 | 197 | 2444 | 0 / 0 | 397 ×4 · 807 | 0 |
| 2500 | 120 | 120 | 1572 | 436 / 436 | 252 ×4 · 516 | 0 |

## v3.4.0 — 桌面定宽居中：右侧不再只有一边空

**问题**：v3.3.0 把列数从「单格」推出来，但网格仍铺满整个容器。4 张卡（10 格）在 2444px 宽的画布上是 10/14 列 → 右边空出一大块，看着不协调。

**再看参考实现的 CSS**（`styles/main-hoR8XHF2.css` 的 `.app-grid`）：

```css
.app-grid {
  width: var(--app-grid-width);              /* 单格 × 列数 + 间距 × (列数-1)，像素定值 */
  grid-template-columns: repeat(cols, 60px); /* 单格是固定像素，不随容器缩放 */
  grid-auto-rows: 60px;
  grid-auto-flow: dense;
  margin: 0 auto;                            /* ← 定宽 + 居中 */
}
```

它的可用宽度是 `min(视口宽, 内容区上限 1350) - 两侧内边距`，所以**超宽屏下两侧留白对称**，卡片也不会被摊大。

**改法**：

1. `layoutDesk()` 增加 `maxWidth` 参数（默认 `DESK_MAX_WIDTH = 1350`，= 参考实现的默认内容区宽度）；
2. `appearance.width` 新设置项（设置 → 布局 → 桌面宽度，900–2400），改它即时重排；
3. 网格改成定宽：`width: cols × 单格 + 间距 × (cols-1)`，CSS `margin: 0 auto` 居中；
4. `DEFAULT_CELL` 88 → 120（2x2 卡片 252px，和参考实现的卡片观感一致），设置里「单格边长」上限 360 → 220（和代码里的夹取范围对齐）。

**实测**（4 张卡：2x2 / 2x2 / 2x2 / 4x2 = 10 格，单格 120 / 间距 12 / 宽度上限 1350）：

| 容器宽 | 列 | 网格宽 | 两侧留白 | 卡片 | 行尾 |
| --- | --- | --- | --- | --- | --- |
| 2444（2500 视口） | 10 | 1308 | 568 / 568 | 252 ×3 · 516 | 铺满 |
| 1384（1440 视口） | 10 | 1308 | 38 / 38 | 252 ×3 · 516 | 铺满 |
| 1044（1100 视口） | 8 | 1044 | 0 / 0 | 252 ×3 · 516 | 第 4 张换行 |

harness：`dev/main.ts` 补了外观预置（原来只能预置桌面，宽度/单格改不动），`shot-layout` 0 报错。

## v3.3.0 — 排版照搬参考实现：固定列网格 + 落位，卡片不拉伸

**问题**：v3.2.0 用「按行 flex + 剩余宽度按比例分给整行」来消灭右侧留白，代价是卡片尺寸随窗口乱飘（宽屏一行三张 2x2 各 453px，4x2 变 686×337），整页被三张卡占满。

**去看参考实现源码**（`reference/src/bind/globStorageState-Ci2MglOw.mjs` 的 `class P`）：

- 桌面就是一个 `cols` 列的网格，每个 widget 存 `pos { x, y, w, h }`，单位是「格」；
- `findFitPosition(w, h)` 从 y=0 逐行扫，找第一个装得下的空位；autoSort 时是 dense，会把洞填掉；
- 卡片尺寸只由格数和列宽决定，**参考实现从不拉伸卡片**，装不满的行就空着；
- 尺寸菜单只有 `1x1 / 1x2 / 2x1 / 2x2 / 2x4`。

**改法**：`packRows()` + 按行 flex 全部删掉，只留 `layoutDesk()`（`core/store.ts`）：

1. `target = clamp(单格, 160, 240)`，`cols = clamp(round((宽 + 间距) / (target + 间距)), 4, 32)`，`unit = (宽 - (cols-1) × 间距) / cols`；
2. 按卡片顺序 dense 落位，第一个装得下的空格就是位置（= 参考实现的 `findFitPosition`）；
3. `DeskShell` 用绝对定位摆 `.grid-cell`：`宽 = w × unit + (w-1) × 间距`，`高 = h × unit + (h-1) × 间距`；
4. 形状永远不变，剩下的空格就空着。

夹住单格是这一步的关键：单格 88 会推出 24 列（2x2 只有 193px），单格 360 只推出 6 列（2x2 变 792px）。

**实测**（5 张卡：2x2 / 2x2 / 2x2 / 4x2 / 4x2，容器宽 2444 / 1384 / 1044）：

| 容器宽 | 列 | 行数 | 卡片尺寸 | 右侧留白 |
| --- | --- | --- | --- | --- |
| 2444 | 14 | 1 | 339 ×3 · 690 ×2 | 0 |
| 1384 | 8 | 2 | 337 ×3 · 686 ×2 | 0 / 0 |
| 1044 | 6 | 3 | 340 ×3 · 692 · 692 | 0 / 0 / 0 |

harness：`shot-layout`（改成量绝对落位）等全 0 报错。

## v3.2.0 — 网格改成「按行 flex」：每行必然铺满，右侧不再留白

> 已被 v3.3.0 取代（按行拉伸会让卡片尺寸失控），这里只留记录。

**问题**：宽屏下第一行只排了 3 张 2x2，右侧空出一大块（`grid` 用固定列数 + 卡片固定跨列，行尾列没人用就只能空着）。上一版试过「把剩余列全给最后一张」，结果把一张 1x1 拉成 11 列宽的横幅，形状全毁。

**改法**：不再用列网格，改成**按行 flex**：

1. `packRows()`（`core/store.ts`，唯一排版算法）：按「单格」估算一行能放多少单位（`floor((宽+间距)/(单格+间距))`），从左往右装卡片，装不下换行；
2. 每行是 flex 容器，卡片 `flex: <宽度单位> 1 0%` → 剩余空间**按宽度比例分给该行所有卡片**，行必然铺满；
3. 高度由 `aspect-ratio: 宽 / 高` 跟着宽度走 → 2x2 还是方的、4x2 还是 2:1，形状不因铺满而变形；
4. 收尾：一行只剩一张时会被拉成巨型卡，所以从上一行末尾挪一张下来作伴（上一行仍 ≥2 张、装得下才挪）。

**实测**（5 张卡：2x2 / 2x2 / 2x2 / 4x2 / 4x2）：

| 容器宽 | 行数 | 每行卡片尺寸 | 右侧留白 |
| --- | --- | --- | --- |
| 1785（你的宽屏） | 1 | 248 / 248 / 248 / 496 / 496 | **0** |
| 1384 | 2 | 453 ×3 · 686 ×2 | 0 / 0 |
| 1044 | 2 | 340 ×3 · 516 ×2 | 0 / 0 |

harness：`shot-sizes` / `shot-calendar` / `shot-consistency` / `shot-chrome` / `shot-layout` 全 0 报错。

## v3.1.2 — 修：改名把外部接口域名也改了（一言/英语/诗词加载失败）

**根因**：v3.0.0 的全局改名一刀切，连**外部接口地址**也改掉了：

| 文件 | 被改成的（404） | 正确的 |
| --- | --- | --- |
| `YiyanCard.vue` | `https://base.desk.link/yiyan/random` | 服务方固定域名 + `/yiyan/random` |
| `EnglishCard.vue` | `https://base.desk.link/desk/todayEnglish` | 服务方固定域名 + 其英语路由前缀 + `/todayEnglish` |
| `ShiciCard.vue` | `https://base.desk.link/todayShici` | 服务方固定域名 + `/todayShici` |

`base.desk.link` 根本不存在（DNS 直接失败），所以一言/诗词空着。

**改法**：主机只留一处 —— `core/api.ts` 导出 `API_BASE`（服务方固定域名），
各卡写 `` `${API_BASE}/…` ``，并在常量上注明「服务方线上地址，不能跟着插件改名」。

**实测**（harness，真网络）：三张卡都出内容，请求全部命中服务方域名；产物里错误域名 0 处。

**全仓复查**：`src/` 里剩下的命中项只有 `core/api.ts` 里那两条服务方协议字符串
（域名、英语路由前缀），其余 0 处。

## v3.1.1 — 插件图标换回思桌那张彩色标

* 顶栏 / 页签图标保持现在的「整页」标（`iconDeskCards`：四个圆角方块，左上右下实心）。
* `plugin.json` 的 `icon.png`（集市/设置里显示的那张）换回思桌的彩色图标：深色圆角底 + 蓝/紫/粉/青四块。
* 实测：仓库 `icon.png` 与部署目录 `data/plugins/desk-cards/icon.png` 哈希一致（12096 B）。

## v3.1.0 — 删掉黄历封装文件；删掉所有兼容旧数据的代码

### 一、`core/almanac.ts` 整个删除（204 行）

黄历本来就全是 tyme4ts 算的，中间那层封装没有价值。现在**卡片直接问库**：

| 原函数 | 现在 |
| --- | --- |
| `getLunar(date)` | `SolarDay.fromYmd(...).getLunarDay()`（时钟、日历卡各 2 行） |
| `getAlmanac(date)` | 面板里直接组装：`getDuty/getTwentyEightStar/getTwelveStar/getNineStar/getPhase/getRecommends/getAvoids/getFestival…` |
| `getSolarTermName(date)` | 面板内 `termDayOf(date)`：`getTermDay().toString()` → 名字 + 第几天 |
| `monthDays(y, m, 周首)` | `SolarMonth.fromYm(y, m).getWeeks(...)`（月历卡与面板各 3 行） |
| `toDateKey(date)` | 删掉：改用 `YYYYMMDD` 数字键 `keyOf(date)`（比较更快，也不用格式化字符串） |
| `dayOfYear / weekOfYear / diffFromToday` | `getIndexInYear()+1` / `getSolarWeek(n).getIndexInYear()+1` / `JulianDay` 差值 |

`core/` 5 → **4** 个文件（registry / store / image / daily）；`src/` 39 → **38** 个文件。

### 二、删掉全部「兼容旧版本 / 旧数据」

插件还在开发阶段，不留后路：

- `readKey()` 不再做 `{...默认值, ...存档}` 的字段补齐，直接 `存档 ?? 默认值`；
- 删掉 `normalizeAppearance()`：旧的 `cell=260 / gap=16` 迁移、`cell/gap` 范围兜底全部去掉；
- 删掉 `localStorage` 旧键迁移（旧版本遗留的键，上一版删过一次，这次连注释痕迹也清干净）；
- `DeskShell` 里 `wallpaper.type === "gradient"` 的死分支删除（类型里根本没有 gradient）。

## v3.0.0 — 全面改名：插件里不再出现旧品牌；图标换成「整页」标

### 一、命名

| 原来 | 现在 |
| --- | --- |
| 插件 id / 名字带旧品牌 | **`desk-cards` / 「桌面卡片」（Desk Cards）** |
| 类名、`TAB_TYPE` 带旧品牌 | `DeskCardsPlugin`、`deskcards` |
| 图标 id 带旧品牌 | `iconDeskCards` |
| CSS 变量 / 类名前缀带旧品牌 | `--desk-*`、`.desk-*` |
| 桌面壳类 `.sz-*`（「思桌」遗留） | `.desk-*`（根节点 `.sz-desk` → `.desk-root`） |
| `globalThis.__*` 单例带旧品牌 | `__desk*` |
| i18n 词条带旧品牌 | `openDesk` / `insertDeskCard` |
| 内嵌属性 `data-<旧品牌>-card` | `data-desk-card` |
| `localStorage` 旧键（旧品牌前缀） | **删除**：状态只走思源插件存储 |
| `package.json` name `plugin-sample-vite-vue`、README 还是模板内容 | `desk-cards`、重写的中英 README |

`src/` + `tools/` + `dev/` + 根配置文件里 **0 个旧品牌标识符**。

### 二、图标

换成「整页」标的顶栏标（四个圆角方块：左上/右下实心、右上/左下半透明）：
`PLUGIN_ICON_SVG`（顶栏内联 SVG）、`PLUGIN_ICON_ID = iconDeskCards`（页签 + 桌面壳右上角 `<use>`）、`icon.png`（256×256 渲染图）。

### 三、数据与部署

- 插件目录：`data/plugins/desk-cards`（旧目录已删除）；
- 状态目录：`data/storage/petal/desk-cards`（旧目录三个文件已迁移过去，桌面/外观/壁纸不丢）；
- **插件 id 变了，思源需要重启一次才会加载新插件**。

## v2.17.1 — 全屏字号统一到一套令牌；退出键挪到右下角；网格只加宽半格

### 一、字号终于统一：一套令牌管所有卡片文字

原来字号上限散在 `ui.css`（19/22px）和三个卡的 scoped 里（12px / 11px / 10px / 9px 写死），全屏时全被上限卡住，所以「全屏文字还是那么小」。

现在只在一处给：

| 令牌（`styles/index.css`） | 值 | 用在哪 |
| --- | --- | --- |
| `--desk-fs-card-title` | `clamp(11px, 7.4cqh, 56px)` | `.desk-photo-title`、诗词标题 |
| `--desk-fs-card-title-wide` | `clamp(15px, 8cqh, 56px)` | 4x2 诗词标题 |
| `--desk-fs-card-text` | `clamp(11px, 8cqh, 64px)` | `.desk-photo-text`、1x1 引文/句子、2x1 诗行 |
| `--desk-fs-card-text-wide` | `clamp(16px, 9cqh, 64px)` | 4x2 正文 |
| `--desk-fs-card-meta` | `clamp(9px, 4.6cqh, 28px)` | `.desk-photo-meta`、朝代·作者、释义 |
| `--desk-fs-card-sub` | `clamp(9px, 4.4cqh, 26px)` | `.desk-photo-sub`、1x1 出处 |

三个卡的 scoped 里那 10 处写死的 `font-size: 12px/11px/10px/9px` 全部换成令牌（`ui.css` 的 5 处 clamp 也换成令牌）。
**常规尺寸不变**（实测 2x2 正文仍是 16.06px），**全屏自动放大**（实测 1440×900 下正文 64px、出处 26px）。

### 二、退出全屏键挪到右下角

右上角是思源自己的窗口/页签按钮，之前 20px 的退出键和它叠在一起。现在固定在**右下角** `right: 20px; bottom: 20px`（实测距右/下各 20px）。

顺带：全屏层改成**不透明**（`--desk-surface` 打底）——之前时钟这类半透明材质的卡全屏后能看见底下的桌面，现在不会了。

### 三、网格只加宽半格（避免把一张卡拉成横幅）

`packGrid()` 的行尾规则从「剩余列全给最后一张」改成「只给该行**最宽**的一张，且最多加它自身的一半」：

- 1x1 不加宽 → 形状永远是 1:1（之前一行只有 3 张 1x1 时，最后一张会被拉成 11 列宽的横幅）；
- 2x2 最多变 3 列、4x2 最多变 6 列，剩下的列留在行尾，不会再出现 3.6:1 的怪比例。

实测（harness）：1x1 三张全部 91×91、2x1 194×91（最宽那张 297×91）、4x2 400×194。

## v2.17.0 — `calendar-data.ts` 删除；全屏改成整卡铺满 + 详情也能全屏

### 一、`cards/calendar/calendar-data.ts` 整个删除

上一版它只剩 63 行「胶水」，这版连胶水也不留：

| 原来 | 现在 |
| --- | --- |
| `monthDays()`（3 行库调用） | 移进 `core/almanac.ts`（`SolarMonth.getWeeks()` 直出 42 格） |
| `getFestivalDates()` / `getActiveFestival()`（扫库节日表 + 按年缓存） | 移进 `CalendarPanel.vue`（只有这个面板用，`SolarYear` 扫一遍 + 缓存） |
| `FestivalDate` 类型 + `NAV_FESTIVALS` 表 | 同上，跟着进面板 |

`cards/calendar/` 现在只有 `CalendarCard.vue` / `CalendarMini.vue` / `CalendarPanel.vue` / `calendar.css`；
`src/` 39 个文件 5807 行，`check:arch` 34 文件 0 违规。

### 二、全屏：整张卡片铺满，不要外框

* 去掉 `.desk-full-box`（圆角 + 阴影 + 按宽高比缩到屏内的框）：现在 `.desk-full` 是 `fixed inset 0`，
  `.desk-full-inner` 100%×100%、`border-radius: 0`，卡片直接铺满整屏。
* 全屏层带卡片的面材质：`surface: "solid"`（日历）给实底，照片卡由卡片自己画照片。
* 日历的字号上限放宽（`clamp(…, 11px)` → 22px、大日号 40 → 110、34 → 120），全屏时数字/格子才跟着变大。
* 实测：全屏层 1440×900、`border-radius: 0px`、卡片内容 1440×900，与视口一致。

### 三、详情里也能全屏

* `Sheet` 右上角关闭键左边新增 34px「全屏」键（间距 8px，图标居中 0/0），点了先收详情再全屏。
* 实测：按钮 34×34、`aria-label="全屏"`，点击后 `.desk-full` 打开、`.desk-sheet` 关闭。

## v2.16.0 — 月视图与节日也交给库，`calendar-data` 只剩胶水

上一版把农历/节气/干支/星座/月相交给了 tyme4ts，但 42 格月视图和 7 个节日导航还是手写的。这版一并交出去：

| 原来手写 | 现在 |
| --- | --- |
| `getMonthGrid()`：算 1 号是周几、往前补几天、拼 42 个 `Date` | `SolarMonth.fromYm(y, m).getWeeks(mondayFirst ? 1 : 0).flatMap(w => w.getDays())` |
| `FESTIVAL_DEFS` 表 + 固定公历日期 + 农历月日反查 + `solarTermDate(清明)` | 扫一遍库的节日表（`SolarDay.getFestival()` / `LunarDay.getFestival()`），取「元旦/春节/清明节/劳动节/端午节/中秋节/国庆节」，按年缓存 |
| 节日 id（`yuandan` / `chunjie` …） | 直接用库给的节日名当 id（下拉值与显示名同源） |
| `core/almanac.ts` 里的 `solarTermDate()` + `SolarTerm` 依赖 | 删除（唯一调用方没了） |
| `core/date.ts`：手写日序号（含 1582 跳日修正）、年内周序、年内日序、日差 | 删除整个文件；改 `SolarDay.getIndexInYear()+1` / `SolarWeek.getIndexInYear()+1` / `JulianDay` 差值，`toDateKey` 也并进 `almanac.ts` |

* `cards/calendar/calendar-data.ts`：95 → **63** 行；`core/almanac.ts`：189 → **204** 行（并入日期工具）；`core/date.ts` 整个删除。
* `core/` 6 → **5** 个文件（registry / store / almanac / image / daily）；`src/` 5843 → **5801** 行、40 个文件。
* JS 364.15 → **363.69 kB**（gzip 130.10 kB）。
* 实测（harness）：节假日下拉 7 项 `元旦/春节/清明节/劳动节/端午节/中秋节/国庆节`，选「国庆节」跳到 `2026-10-01 周四`；四尺寸 `clipped` 全 0。
* 实测（真机）：日历四尺寸不裁、详情 42 格 + 8 行黄历（本年第 46 周 / 第 319 天仍与旧算法一致）、加卡移除复原（`restored: true`），0 报错；`check:dist` 仍只依赖 `siyuan`、`check:arch` 35 文件 0 违规。

## v2.15.0 — 日历改用 tyme4ts（和参考实现同款库），黄历能力全开

**为什么用库**：参考实现的日历本来就是 `tyme4ts` 驱动的（`reference/src/modules/Content-QrOTiqmd.mjs` 里能搜到 `tyme4ts` / `getSixtyCycleDay` / `getConstellation` / `getPhase`）。我们之前手写了农历（Intl 反查）、节气（2412 字符的 2bit hex 表）、干支基准、星座表、月相表、农历→公历逐日试探——都是库已经算好的东西，还容易算错。

### 一、删掉的手写实现

| 文件 | 行数 | 处理 |
| --- | --- | --- |
| `core/lunar.ts`（Intl 农历 + 干支 + 缓存） | 311 | **删除**，换 `core/almanac.ts`（189 行 tyme4ts 封装） |
| `cards/calendar/calendar-data.ts`（节气 hex 表 + 星座/月相/干支日 + 农历反查） | 326 → **95** | 只留「42 格月视图 + 节日导航」，其余交给库 |
| `core/calendar.ts` 里手写的星座/月相/干支 | 已在上版拆走 | 同上，全部删除 |

### 二、库里用上的能力（日历详情一次显示）

`SolarDay` / `LunarDay` / `SolarTerm` / `SixtyCycle` / `Zodiac` / `LunarYear`：

| 行 | API | 实测（2026-11-15） |
| --- | --- | --- |
| 节气 + 第几天 | `SolarDay.getTermDay()` | 立冬 · 第 9 天 |
| 生肖 | `Zodiac.fromIndex(年支)` | 马 |
| 星座 | `SolarDay.getConstellation()` | 天蝎座 |
| 月相 | `LunarDay.getPhase()` | 蛾眉月 |
| 建除 / 十二神 / 九星 | `getDuty()` / `getTwelveStar()` / `getNineStar()` | 破日 · 勾陈 · 四绿木 |
| 二十八宿 / 纳音 | `getTwentyEightStar()` / `getSixtyCycle().getSound()` | 房宿 · 纳音 长流水 |
| 宜 / 忌 | `getRecommends()` / `getAvoids()` | 破屋 坏垣 求医 治病 馀事勿取 / 嫁娶 安葬 |
| 节日 | `getFestival()`（公历 + 农历） | 元旦 / 春节 … |
| 节日导航 | `LunarYear.fromYear().getMonths()` 反查 + `SolarTerm.fromName()` | 春节 2026-02-17、端午 06-19、中秋 09-25、清明 04-05 |

### 三、代价与守卫

* 依赖：`tyme4ts@1.5.6`（进 `dependencies`，构建时打进 bundle，**不是**运行时外部依赖）。
* 体积：JS 160.68 → **364.15 kB**（gzip 59.03 → 130.24 kB）；CSS 不变 39.36 kB。
* `src/` 6176 → **5885** 行；`check:dist` 仍只允许 `siyuan` 一个外部依赖，`check:arch` 36 文件 0 违规。
* 验证：harness 四尺寸 `clipped` 全 0；真机日历 42 格 + 8 行黄历（上面那张表逐行读的是真机 DOM）；加卡/移除后桌面复原（`restored: true`），0 报错。

## v2.14.0 — 存储直接读写、全屏变通用能力、图标居中、网格铺满

### 一、存储：去掉缓存层，直接读思源 API

* 删掉 `core/persist.ts`（116 行），存储逻辑并进 `core/store.ts`：
  * 读：`bootStore()` 里 `await plugin.loadData(key)` 一次，**直接赋给 reactive**，不留副本；
  * 写：状态一变就 `plugin.saveData(key, 状态)`；滑轨这类高频变化只合并 100ms 请求，**不缓存数据**；
  * 没有 `hydrate` 缓存、没有队列、没有 `flush`，内存里的 reactive 就是唯一真源 —— 不存在「缓存和磁盘谁对」的同步问题。
* 保留两个必要件：装载完成前不写（否则默认值会盖掉用户数据）、`globalThis` 单例（思源会把 bundle 载入 20 次）。
* 老数据仍一次性迁移：新存储没该键时回退读 `desk-cards:*` 的 localStorage。
* `core/` 7 → **6** 个文件（registry / store / date / lunar / image / daily），`src/` 41 个文件 6176 行。

### 二、全屏：从时钟的私货变成框架能力

* `CardFrame` 左上角固定一个「全屏」按钮（`Maximize2`，hover 出现，与右上角「更多」成对角），emit `fullscreen`。
* `DeskShell` 新增 `.desk-full` 层：遮罩 + `blur(18px)`，`.desk-full-box` 按卡片宽高比撑到屏内（`min(92vw, 88vh × 宽高比)`），右上角 34px 玻璃圆键退出，Esc / 点空白也能退。
* 时钟的 `isFull` / `screensaver` / `sa-*` 样式 / 自己的 Esc 监听全部删除（-40 行）；现在照片卡、日历、时钟都能全屏。
* 时钟数字上限从 `64px` 放宽到 `132px`，全屏时数字才真的变大（实测 792×792 层里数字约 100px）。

### 三、图标居中：一套骨架，四处同源

* 三个原因一起修：行高（`line-height: 1` 会让 inline svg 基线下沉）、`display`（`inline` 参与行盒）、内边距。
* 骨架：按钮 `display: grid; place-items: center; padding: 0; line-height: 0;`，图标 `display: block`（`styles/index.css` 对四个插件根统一给 `button > svg { display: block }`）。
* 实测 `svg 中心 − 按钮中心`：顶栏按钮 `0/0`、顶栏品牌标 `0/0`、卡片「更多」`0/0`、卡片「全屏」`0/0`、弹层关闭键 `0/0`、全屏层关闭键 `0/0`。

### 四、网格：宽度自适应、左右留白一致、行尾铺满

* 新增 `packGrid()`（`core/store.ts`，唯一排版算法）：列数 `floor((宽 + 间距) / (单格 + 间距))`、列宽 `1fr` 均分；逐行装卡片，**行尾剩余列全给该行最后一张**（只加宽不改高度），高度 = 高单位 × 列宽 + 间距。
* `DeskShell` 用 `ResizeObserver` 量容器宽度，宽度一变就重排。
* 画布左右内边距与顶部 hero 对齐（28 / 28）。
* 实测真机（901px 宽、4 张卡）：`cols = 7 × 118px`、`leftSlack = 0`、`rightSlack = 0`；harness（1384px、6 张卡）：`13 × 95px`、`0 / 0`，且四档卡片宽高比仍为 1 / 1 / 1 / 2。

## v2.13.0 — core 瘦身：13 → 7 个文件，卡片专属的算法回到卡片

**判断标准**（写进 `ARCHITECTURE.md` 硬规则 1）：`core/` 只放**多张卡共用**的骨架；
只有一张卡用的算法，放它自己的目录。

### 一、搬回卡片：只服务日历的那两个文件

| 原位置 | 新位置 | 依据 |
| --- | --- | --- |
| `core/calendar.ts`（326 行，11 个导出） | 拆成 `core/date.ts`（5 个通用日期工具）+ `cards/calendar/calendar-data.ts` | 只有 `toDateKey` 被诗词卡用，其余 10 个（月视图/星座/月相/干支日/节日）**只有日历卡用** |
| `core/solar-terms.ts`（99 行） | 并进 `cards/calendar/calendar-data.ts` | 唯一调用方就是上面那个文件 |

### 二、合并重复：三个「图片」文件 → 一个

`core/covers.ts`（题头图清单）+ `core/wallpapers.ts`（必应/Picsum/随机）+ `core/imageProxy.ts`（直连失败走内核转发）
说的是同一件事：**一张图从哪来、拿不到怎么办**。合成 `core/image.ts`，并把两处各写一遍的
`/api/network/forwardProxy` 收成一个 `forwardProxy(url, encoding)`（text / base64 只差一个参数）。

### 三、归位：不该在 core 的搬走

| 原位置 | 新位置 | 理由 |
| --- | --- | --- |
| `core/mount.ts` | `embed/mount.ts` | 唯一调用方是文档内嵌 |
| `core/theme.ts` | 并进 `ui/style.ts`（`photoBg` + `useTheme`） | 读 `document.body` 的 UI 探测，core 的约定是「与 UI 无关」 |
| `core/layout.ts`（29 行） | 并进 `core/store.ts` | 网格几何就是外观状态的一部分，88/12 仍只声明一处 |

### 四、结果

* `core/`：13 → **7** 个文件（registry / store / persist / date / lunar / image / daily），共 **1046** 行；
* `src/`：46 → **42** 个文件、6203 → **6171** 行；`check:arch` 检查文件数 41 → **37**，0 违规；
* 产物：CSS 39.14 kB、JS 160.51 kB（与合并前基本持平，gzip 59.09 kB）；
* 验证：`shot-calendar light`（四尺寸 `clipped` 全空、0 报错）、`shot-consistency`（三张照片卡 `sameBg: true`、详情含卡片文字）、`shot-settings`（780×620、无标题栏）全绿。

## v2.12.0 — 设置并入统一弹层 + 状态改存思源插件存储（重启不再丢）

### 一、弹窗统一

* `Sheet` 从「两种长相」收敛成**一套**：一块玻璃面 + 悬浮关闭键（28pt）+ 内容自己排版。
  `variant` 参数、`.desk-sheet-head` 标题栏、`.desk-sheet-close`、`title` 插槽全部删除。
* 设置（`SettingsSheet`）改成同一套结构：外圈 `--desk-detail-inset 12`，左栏 `.nav` 与右栏 `.pane` 各 `--desk-detail-pad 20`；标题「设置」写进左栏顶部，不再有独立标题栏。
* 展开方式统一：设置也传 `origin`，从被点的那个 32×32 按钮 FLIP 放大（280ms，关闭缩回同路径）。实测关键帧 `translate(544px, -377px) scale(0.0410, 0.0516) → none`。
* 实测（真机 `shot-settings-live.mjs`）：详情 760×560、设置 780×620，两者 `head = 0`、`floatClose = 1`、`bodyPad = 0px`、`border-radius = 18px`、`backdrop-filter` 一致；设置 `inset = 12px`、`panePad = 20px`；Esc 后 `.desk-sheet` 数 0。

### 二、持久化（重启丢卡片 / 丢尺寸的根因）

* 根因两条：
  1. 原来写 `localStorage`——思源桌面端的 localStorage 会随会话丢失，重启即空；
  2. 更致命：**思源会把插件 bundle 载入多次**（同一文档实测 20 次 `onload`、20 次 `core/store.ts` 求值），每份副本都建了自己的 reactive 状态和监听，后载入的副本用默认值把前面写的数据覆盖掉——所以就算存下来也会被冲回种子。
* 改法：
  * 存储换成思源插件存储 `plugin.saveData / loadData`，落在 `<工作空间>/data/storage/petal/desk-cards/{desk,wallpaper,appearance}`（键名会变成文件名，不能带冒号）；
  * `core/persist.ts` 重写成「驱动 + 内存缓存 + 防抖 150ms 写」：`hydrate()` 在 `onload` 里 await 一次，`markReady()` 之后才允许落盘，`flush()` 在 `onunload` 补写；
  * `core/store.ts` 的状态与监听器挂到 `globalThis` 单例（`__deskDesk` / `__deskWallpaper` / `__deskAppearance` / `__deskWatching` / `__deskBooted`）：20 个副本共享同一份状态，监听只注册一次；
  * 兼容：新存储没有该键时回退读旧 `localStorage` 键（`desk-cards:*`），老用户数据一次性迁移。
* 实测（真机 `shot-persist-live.mjs`）：加日历并切 2x4 → petal 的 `desk` 文件里出现 `{"cardId":"calendar","size":"2x4"}`；整页重载后桌面仍是 2 张卡、日历仍是 2x4；移除后文件与桌面同时回到 1 张卡；`localStorage` 里插件键 **0 个**；0 报错。

## v2.11.1 — 右键菜单改用思源原生 `Menu`

* **问题**：卡片右键菜单的图标又变成实心块。根因在自绘的 `ui/primitives/Menu.vue`——它必须 `Teleport to="body"` 才能盖在卡片上，一出去就落在思源全局 `svg { fill: currentColor }` 的射程里，`styles/index.css` 给三个插件根的 `fill: none` 兜底够不着。
* **做法**：删掉自绘菜单（237 行），`CardFrame` 改用 `siyuan` 的 `Menu`：`addItem({ icon, label, click })` + `addSeparator()` + `open({x, y})`，子菜单用 `type: "submenu"` + `checked`。
* 图标换成**思源的图标名**：`iconOpen` / `iconRefresh` / `iconLayoutGrid` / `iconTrashcan`（名单取自 `conf/appearance/icons/litheness/icon.js` 的 `<symbol id>`；当前图标主题本身就是 lucide 线性描边 1.7，与插件同一语言）。子菜单的勾由思源给（`b3-menu__checked` + `#iconSelect`），不自绘。
* 坐标：右键用 `clientX/clientY`；「⋯」若是键盘/脚本触发、`clientX/Y` 为 0，落到按钮左下角 `{x: left, y: bottom + 4}`。
* 菜单的样式、行高（28px）、键盘（↑↓/Enter/Esc）、点外关闭、层级全部交给思源，插件里没有一行菜单 CSS。
* **顺手压掉**：`ui/motion.css` 63 → 20 行（`.desk-pop-*` 与 `.desk-card-frame` 无人用，`:root` 里的时长令牌和 `styles/index.css` 重复）。
* 产物：CSS 42.24 → 40.09 kB、JS 164.56 → 160.08 kB；`src/` 41 个文件（原 42）。
* 验证：
  - harness（`shot-chrome.mjs`）改为断言「交给思源的那份菜单」：`id: desk-card`、四项 + 一条分隔、尺寸子菜单 6 档且当前档 `checked: true`、右键坐标 = 光标、⋯ 坐标 = 按钮左下角；
  - 真机（新增 `shot-menu-live.mjs`）：菜单是思源自己的 `.b3-menu`，四行图标 `iconOpen / iconRefresh / iconLayoutGrid / iconTrashcan`、行高 28px、子菜单 6 档且 `2x2` 带勾、两次 Esc 后可见菜单数 0、⋯ 点开后菜单正好弹在按钮中心 `(227,193)`，0 报错。

## v2.11.0 — 日历卡按尺寸分化：1x1 就是「今日」

* **尺寸来自参考实现源码，不是自己拍的**：参考实现右键尺寸菜单是 `["1x1","1x2","2x1","2x2","2x4"]`（`reference/src/bind/d-contextmenu-CbzAeAFB.mjs`），日历默认 `size: "2x2"`（`reference/src/bind/defaultNavConfig-B7uRQ5vb.mjs`），内容组件分 `CalendarDay`（小格今日）与 `Calendar`（月历）。我们取其中能装下内容的四种：**`1x1` / `2x2` / `2x4` / `4x2`**，去掉 1x2 与 2x1。
* **`CalendarCard.vue` 重写为尺寸感知**：
  - `1x1` = 今日卡（对齐 `CalendarDay`）：日号 + 周几 + 农历，无月历、无年份；
  - `2x2` = 只月历：年月头 + 7×6 网格；
  - `2x4` = 竖版两段：月历在上，今日信息在下（日号 / 农历 / 干支·周几 / 周序·日序）；
  - `4x2` = 横版两栏：`row-reverse` 把今日信息放左、月历放右。
* **不为尺寸复制网格**：三种月历尺寸共用同一个 `CalendarMini`；`1x1` 走 `.cal-day*` 分支。
* **一处真 bug**：`.cal-today` 类名在卡片与面板里重名（面板里是「今天」按钮），1x1 卡里因此冒出一个蓝色药丸。卡片侧全部改名为 `.cal-day*` / `.cal-side*`，面板保留 `.cal-today`。
* **排版细节**：日号 `line-height: 1.15` 且三行都 `flex: 0 0 auto`——数字的墨迹框高于行框，行高更紧或允许 flex 收缩都会被判定裁切。
* 校验：`node tools/verify/shot-calendar.mjs light|dark` 循环四种尺寸，实测 **8 张截图（4 尺寸 × 明/暗）全部 `clipped: []`、0 报错**。
* **真机复核**（新增 `tools/verify/shot-calendar-live.mjs`）：真思源里加日历卡，用卡片库尺寸标签逐档切换 ——
  `1x1` 框 88×88、`2x2` 188×188、`2x4` 188×388、`4x2` 388×188，四档 `clipped` 全为空；
  详情打开有 42 个日格 + 「新建日程」；移除后桌面卡片数与加卡前一致（`restored: true`）。
* **顺手压一遍 CSS**：`calendar.css` 540 → 511 行。卡片 mini 网格与详情大网格本来是两份重复声明（7 列 × 6 行、周末红、列表归零），合并成一组 `.cal-mini-week, .cal-grid-week` / `.cal-mini-grid, .cal-grid`；`.cal-day` 与 `.cal-side` 共用「居中竖排 + 三行不许压缩」一组规则。合并后 CSS 41.99 → 41.45 kB，四档截图与量盒数字逐项不变。
* 文档：`DESIGN.md` 新增「日历卡尺寸」章节（四种版式对照表 + 类名不重名规则）；`ARCHITECTURE.md` 验证清单补一条四尺寸不裁切。

### 卡片材质：日历改成参考实现的纯白卡（不再半透明）

* **问题**：日历卡是玻璃面（白 76% × 外观不透明度 0.62 ≈ 47%），压在壁纸上发灰——4x2 左栏的大日号、月历的 1px 格线全被壁纸透上来糊掉。
* **参考实现是怎么做的**（`reference/src/bind/content.mjs`）：`.light{--bg-card:#fff}` / `.dark{--bg-card:#222}`，widget 内容区 `--d-bg-page`（`#f2f2f7` / `#111`）、面板 `--d-bg-panel`（`#ffffff` / `#1c1c1e`）——**卡片面是不透明的白/深灰**，没有 backdrop blur。
* **做法**：`CardDef` 新增 `surface?: "glass" | "solid"`（默认 `glass`），日历标 `solid`；`CardFrame` 按它切 `.frame.is-solid`：
  - 面 = `--desk-surface`（浅 `#fff` / 深 `#222`），`backdrop-filter: none`；
  - 阴影换成参考实现的轻投影 `0 1px 3px rgb(0 0 0/8%), 0 4px 16px rgb(0 0 0/4%)`（深色 `40% / 24%`），描边 `--desk-surface-stroke`；
  - 纯色面不吃「玻璃不透明度 / 玻璃模糊」，设置面板文案改成「玻璃不透明度」。
* **顺带修掉白卡上的控件**：悬浮「⋯」原来是 32% 黑玻璃，白底上糊成一片；纯色面改用 `--desk-surface-ctl`（浅色深灰 62% + 6% 黑边、深色白 16% + 白 18% 边）。
* **纯色面上的分隔线**：2x4 的上下分界、4x2 的左右分界从 `--desk-stroke`（8% 黑 ≈ #ebebeb）提到 `--desk-stroke-strong`（16% 黑），白底上才看得见；详情面板里的分隔线保持原样不动。
* 照片卡（一言/英语/诗词）保持玻璃：它们内容本身就是一张照片，玻璃是让照片边缘融进壁纸。时钟也保持玻璃。
* 实测（`shot-calendar.mjs light|dark` 新增 `material` 段）：`solidClass: true`、`background: rgb(255,255,255)` / `rgb(34,34,34)`、`backdrop: none`、`.more` 底色 `rgba(20,22,28,.62)` / `rgba(255,255,255,.16)`、hover 后 `opacity: .92`，四档 `clipped` 仍为 0。真机（`shot-calendar-live.mjs` 新增桌面全景）：日历 `bg rgb(255,255,255) / backdrop none`，旁边诗词卡仍是 `color(srgb 1 1 1 / .47) / blur(24px)`，两者并排不打架。

## v2.10.3 — 组件边界写清楚 + 机器守卫 `check:arch`

* **回答一个架构疑问**：「把三张卡的翻页抽成 `SeriesNav` 是否违背一个组件一个 Vue？」——不违背：`SeriesNav` 是 `ui/primitives/` 里的共享控件（和 `GlassButton` 同层），三张卡的 `*Card.vue` 仍各自拥有内容、排版、`load(offset)` 与背景规则；它只吃一个结构化契约 `{ step(dir) }`，不 import `core/`、不认识 cardId、没有 scoped 样式。
* **顺手修掉一处真的越界**：`photoBg()`（返回 style 对象）原来放在 `core/daily.ts`，而 core 的约定是「与 UI 无关」——移到 `src/ui/style.ts`。
* **把规则变成可执行断言**：新增 `tools/verify/check-arch.mjs`（`pnpm check:arch`），6 条检查：
  1. `core/**` 不得依赖 `ui/` `cards/` `embed/`（唯一豁免 `core/registry.ts`，它是装配点）；
  2. `ui/**` 不得依赖 `cards/`；
  3. `ui/primitives/**` 不得依赖 `core/` `cards/`（基础控件只吃 props）；
  4. `cards/<id>/**` 不得依赖别的卡片目录；
  5. `cards/**` 只允许 `core/` `ui/` 自身；
  6. 每个 `cards/<id>/` 恰有一个 `*Card.vue`。
  实测：42 个文件、5 个卡片目录、**0 违规**。
* 文档新增「二之二、组件边界（什么可以抽成共享组件）」：四问判据 + 三条「不许」+ 现有共享组件清单（`GlassButton` 纯控件 / `SeriesNav` 复合控件 / `Chips` `Segmented` `Slider` `Swatch` `Menu`）。

## v2.10.2 — 提示改用思源的 ariaLabel 机制

* **换成 `ariaLabel`**：所有提示从 `b3-tooltips b3-tooltips__n`（按钮自身的 CSS 伪元素）改成思源的 `ariaLabel` 机制——
  `class="… ariaLabel"` + `data-position="north"` + `data-tooltip-encoding="none"` + `aria-label="…"`，
  由思源在**文档根部**用 `#tooltip`（`position: fixed`）渲染，沿用思源提示样式。
* **好处**：`#tooltip` 浮在根部，**不受滚动面板 / 弹层 / 卡片外框 `overflow` 裁剪**。因此把上一版为溢出开的口子收回去：
  `.desk-sheet` 恢复 `overflow: hidden`、`.desk-sheet-body` 去掉 `border-radius: inherit`、`.frame` 恢复 `overflow: hidden`。
* 覆盖范围不变：GlassButton（详情动作条 / 卡片「更多」/ 时钟全屏）、桌面壳 3 个按钮、弹层关闭键、日历上/下月与农历格、新建日程、滑块、壁纸缩略图、色板。`GlassButton` 的 `tipSide` 参数随之删除（方向统一 `north`）。
* 真机实测（`shot-tooltip.mjs`）：五处 hover 后 `#tooltip` 均 `display: block`、`position: fixed`、文案与 `aria-label` 一致、位于控件上方；插件三个根里 `b3-tooltips` = 0、`title` = 0。

## v2.10.1 — tooltip 方向统一向上

* 所有提示改用 `b3-tooltips__n`（思源把提示顶到控件上方，`bottom: 元素高度 + 4px`），不再「上方控件朝下、下方控件朝上」分叉。
* 为让提示能溢出两个外框都不再裁切：`.desk-sheet` 从 `overflow: hidden` 改成 `visible`，内容由 `.desk-sheet-body` 自己裁（新增 `border-radius: inherit`，四角仍是圆的）；卡片外框 `.frame` 之前已是 `visible`。
* 真机实测（`shot-tooltip.mjs`）：`hero / fab / close / slider / tile` 五处 `content` 有值、`opacity: 1`、`afterBottom` 分别为 32 / 32 / 26 / 28 / 79.875px（都 > 0，即在控件上方），`title` 全为 `null`。

## v2.10.0 — 三张卡背景彻底统一（跟随内容 + 可手动换）

* **来源统一**：三张卡都只用**思源本地题头图** `/appearance/covers/cover_*.webp`。每日英语原来优先用接口给的 `picture`（远端图床），是「三张卡背景不一致」的根因——该字段已从卡片里删除。
* **跟随内容**：背景与内容一一对应（`Map<offset, url>`）。点「上一条 / 下一条」内容换了，背景跟着换；回退到同一条时拿到的是同一张。
* **手动换**：详情动作条最后一个是「换一张背景」，只重掷当前这一条，卡片与详情同步。三张卡都有（英语原来没有；同时删掉了「换一句」——接口按天返回同一句，翻页已由上一句/下一句承担）。
* **翻页组抽成组件**：`ui/primitives/SeriesNav.vue`（‹ › 两个按钮），三张卡的详情共用，标签统一成「上一条 / 下一条」。
* **顺手清理**：`daily.ts` 删掉没人用的 `ready` / `reload`；新增请求序号守卫，快速连点时只认最后一次，避免旧结果覆盖新内容。
* 实测（harness）：三张卡 `sameAsCard=true`、`changedOnNext=true`、`hasShuffle=true`、`changedOnShuffle=true`、`localCover=true`、`cardFollowsDetail=true`；真机同样 `changedOnNext / changedOnShuffle / localCover` 全 true（示例 `cover_009.webp`）。

| 指标 | 之前 | 现在 |
| --- | --- | --- |
| `src/` | 5575 行 / 47 文件 | **5588 行 / 48 文件**（+SeriesNav 14 行） |
| `core/daily.ts` | 71 行（含未用的 ready/reload） | **74 行（背景按条缓存 + 序号守卫）** |
| 三张卡详情 | 各自写 ‹ › | 共用 `SeriesNav` |

## v2.9.1 — 提示统一成思源 tooltip

* **所有提示改用思源的 tooltip**（`.b3-tooltips` + `aria-label`，思源用 `::after { content: attr(aria-label) }` 渲染），不再出现浏览器原生 `title` 小黄框。覆盖范围：
  - `GlassButton`（详情动作条、卡片「更多」、时钟全屏键）：`label` 写进 `aria-label`，新增 `tipSide` 控制方向；
  - 桌面壳右上角 3 个按钮（设置 / 添加卡片 / 品牌标）；
  - 弹层关闭键（普通 + 无缝两种）；
  - 日历：上/下月、月历格里的农历/节气、新建日程；
  - 设置面板：滑块（双击回默认值）、壁纸缩略图、色板。
* 方向按位置选：靠上的控件用 `b3-tooltips__s`（提示在下方），靠下的用 `__n`（提示在上方）。
* `CardFrame` 的 `.frame` 从 `overflow: hidden` 改成 `visible`（内容仍由 `.body` 裁切），否则「更多」的提示会被外框裁掉。
* 真机实测（`shot-tooltip.mjs` 读伪元素）：`hero / fab / slider / tile` 四处 `content` 均为对应文案、hover 后 `opacity: 1`、`background #312f35`、`border-radius 6px`、`font-size 12px`、`z-index 1000000`，且 `title` 全为 `null`（不会出现双重提示）。

## v2.9.0 — 英语/诗词补上「上一条·下一条」+ 继续收敛

**功能**
* **每日英语、每日诗词的详情现在也有「上一条 / 下一条」**（与每日一言同一位置、同一按钮）。
  - 诗词：接口支持 `?date=`，翻页 = 前一天 / 后一天的诗，按日期缓存。
  - 英语：接口只按「今天」返回一句（`?date=` 被忽略），翻页用本地 24 句句库循环；本地句子用系统语音合成朗读（接口有 `tts` 时仍播音频）。
* 翻页行为实测：三张卡 `changedOnNext = true`、`backToFirst = true`（点下一条内容确实变、点上一条能回到原处）。

**继续压（去重）**
* 三张卡的取数/缓存/游标/翻页/背景各写一份 → 统一成 `core/daily.ts` 的 `dailySeries(key, { initial, load(offset) })`：卡片只写 loader，其余全交给它。
* 三份 clipboard + execCommand 兜底（每份 12 行）→ `ui/dom.ts` 的 `copyText()`；`ui/toast.ts` 并入同一个文件。
* 三份背景样式 → `photoBg(cover, picture?)`。
* 四个设置面板各写一份 `.panel` 骨架、两个面板各写一份 `.preview` → `ui.css` 的 `.desk-panel` / `.desk-preview` / `.desk-preview-tag`。
* `CardFrame` 的 `menu?: { expand, refresh, size, remove }` 四开关从来没人传 → 删除，菜单固定四项。

| 指标 | 之前 | 现在 |
| --- | --- | --- |
| `src/` 行数 | 5543 | **5575**（多了英语句库与两个翻页，重复代码净减） |
| 卡片文件 | 一言 137 / 英语 165 / 诗词 206 | **107 / 202 / 213**（一言减 30 行；英语/诗词多出的部分是句库与翻页） |
| `core/daily.ts` | 42 行（共享状态） | **71 行（共享状态 + 序列 + 翻页 + 背景）** |
| 产物 CSS | 41.6 kB | **41.8 kB** |

## v2.8.1 — 4x2 下三张卡正文字号统一

* **问题**：4x2（388×188）时「每日英语 / 每日诗词」的字比「每日一言」小一圈。根因是字号散落在各卡 scoped 里：一言写了 `.is-4x2 .quote { font-size: clamp(16px, 9cqh, 22px) }`，诗词写的是 `clamp(12px, 6cqh, 15px)`，英语直接继承共享的 `8cqh`（≈15px）。
* **修法**：4x2 的正文字号只在 `ui/ui.css` 给一次 —— `.is-4x2 .desk-photo-text { font-size: clamp(16px, 9cqh, 22px) }`；三张卡的 scoped 里只保留行数与次要文字（出处/释义/朝代）字号。
* 连带微调：诗词 4x2 从「5 行 15px」改成「4 行 17px」，标题 15px、朝代·作者 12px；英语释义 12px —— 与一言的出处 12px 对齐。
* 实测（`shot-sizes`）：4x2 三卡正文均为 **16.74px**，次要文字均为 **12px**，无裁切（`over: false`）；2x2 / 2x1 不受影响。

## v2.8.0 — 架构收敛：删重复、删冗余、极限精简

**样式层（最大一块）**
* `tokens.css` + `cards.css` + `index.scss` + `desk.css(1233 行)` → **`styles/index.css`（令牌 + 插件根，180 行）+ `styles/desk.css`（只留桌面壳用到的，180 行）**。desk.css 里 `.desk-widget-* / .desk-recipe-* / .desk-search-* / .desk-nav-*` 等 136 个从「思桌」搬来但从未被引用的类全部删除。
* **Tailwind 整条链删除**：`@tailwind utilities`、`tailwind.config.js`、`postcss.config.js`，以及 `tailwindcss / postcss / autoprefixer / sass / glob / ts-node / @vue/tsconfig` 七个依赖——模板里从来没写过工具类，`d-flex-center / d-icon / f12 / f15` 也无人使用。
* 删掉无人引用的令牌（`--desk-dim / --desk-on-media / --desk-fw-regular / --desk-sp-5 / --desk-sp-6 / --desk-dur-slow`）与 `.desk-glass-strong`。
* 壁纸面板手写的 `.desk-chip` 一套（40 行 CSS）→ 统一用 `Chips` 组件（`catOptions` 计算属性）。

**代码层**
* **卡片配置层整条删除**：`registry.defaultConfig` + `store` 里的 `configs`/`getCardConfig` + `mount` 的 `provide/inject` —— 没有任何一张卡读过它。挂载器现在只传 props，`mountCard(el, cardId, props)` 三行核心逻辑。
* **死代码**：`calendar.ts`（`isGregorianSkippedDate`、`getWeekdayIndex`）、`lunar.ts`（`hasLunarSupport`、`clearLunarCache`、`lunarDayName`、`LUNAR_FIX_RANGES`）、`covers.ts`（`randomCover`、`FALLBACK_COVERS` 别名）全部删除；只在本文件内使用的符号不再 `export`（农历/节气/封面/图片代理/主题共 12 个）。
* **重复常量**：单格 88 / 间距 12 原来在 `layout.ts` 与 `store.ts` 各写一份 → 只在 `layout.ts` 声明（`DEFAULT_CELL` / `DEFAULT_GAP`），`gridStyle` 改成函数，`DeskShell` 不再手工覆盖 `gridTemplateColumns`。
* **重复提示条**：插入文档与新建日程各写一份 toast → `ui/toast.ts` 一处。
* **内嵌卡片 bug**：`el.style.height = el.style.height || size === "1x1" ? "220px" : "320px"` 的运算符优先级写错（`(a || b) ? … : …`），且 `data-size` 没传给卡片；现在按尺寸白名单解析并把 `size` 作为 prop 传入。`insert.ts` 的插入锚点也改成取光标所在块（原来取第一个块）。

**验证脚本**
* 28 个历史快照脚本（`shot-v3` … `shot-v18-detail`、`debug-picsum`、`extract-hig`、`list-cards`、`measure-*` 等）→ **10 个**，一文件一职责；三个真机脚本合并成 `shot-live.mjs`（图标线性 + 卡片↔详情同源 + 诗词标签，跑完复原桌面）。

**量化**

| 指标 | 之前 | 现在 |
| --- | --- | --- |
| `src/` 行数 | 6817 | **5543**（−1274） |
| `styles/` 行数 | 1233 + 167 + 29 + 10 = **1439** | **294** |
| 产物 CSS（dist） | 67.7 kB（gzip 12.0） | **41.6 kB（gzip 7.6）** |
| 产物 JS（dist） | 162.0 kB（gzip 58.4） | **161.0 kB（gzip 58.2）** |
| 依赖（devDependencies） | 24 | **17** |
| 验证脚本 | 28 | **10** |
| 构建产物 | 11 文件、只依赖 siyuan | 不变（`pnpm check:dist` 通过） |

## v2.7.2 — 真机上图标变实心（思源全局 `svg{fill:currentColor}`）

* **根因**：思源自己的全局样式里有 `svg { fill: currentColor }`。lucide 图标靠 `fill: none` + `stroke` 描边，被这条规则一填就变成实心块——所以 **harness（dev-dist）里看着正常，真机里是实心的**：详情动作按钮、设置导航、右键菜单、日历图标全都中招。
* **修法**：`styles/tokens.css` 给插件三个根加兜底 `.desk-root svg, .desk-sheet-mask svg, .desk-embed-card svg { fill: none }`，只影响插件自己的图标，不动思源。品牌标 `<g fill="none">` 不受影响。
* 实测（真机 4 倍截图 + 计算样式）：详情 5 个按钮 `fill: none`、`stroke: rgba(255,255,255,.92)`、`stroke-width: 1.7px`，每个 path/rect/circle 的 fill 也都是 `none`；`docs/screens/docs-v22-fab-icons.png` 里 5 个图标全部是描边。
* 顺带说明：这条规则以后新增任何插件内 `<svg>` 都别依赖默认 fill；需要填色就显式写。

## v2.7.1 — 诗词详情未选中标签看不清

* **根因**：`Chips.vue` 用的是 `.chip` / `.chip.active`，而 `ui.css` 里那三条「照片底 chips」规则写的是 `.desk-chip` / `.desk-chip.is-active` —— 选择器从来没匹配上，于是未选中的「译文 / 注释」用的是主题色 `--desk-text-2`（浅色主题下是深灰），压在照片上几乎看不见。
* **修法**：`Chips` 增加 `tone="plain | on-photo"`。`on-photo` 自带白字 + `rgb(16 18 24 / 52%)` 深色药丸 + 30% 白描边 + 背景模糊，选中反白（白底深字）；高度 22 → `--desk-hit`（28px），顺手补上命中区。诗词详情改用 `tone="on-photo"`；`ui.css` 里那三条无效的死规则删掉。
* 实测：harness 4 倍放大截图 + 真机复核（脚本临时加「每日诗词」→ 截图 → 移除，桌面卡片数 1 → 2 → 1 复原），未选中标签白字清晰、选中态正确互换。

## v2.7.0 — 图标线性化 / 三卡同构 / 卡片与详情同源 / 翻页牌重做

* **图标不再实心**：品牌标（顶栏 / 页签 / 桌面壳右上角）由「四个实心方块」改成线性描边的四个圆角方块（`src/icons.ts`，`<g fill="none" stroke="currentColor">`）；同时修掉 `.desk-hero-leaf svg { fill: currentColor }`——桌面右上角一直发实心就是这个规则把描边填满了。详情动作图标 `stroke-width` 1.8 → 1.7，小尺寸下更清。
* **三张每日卡同构**：新增 `ui/ui.css` 的 `.desk-photo-card / .desk-photo / .desk-photo-body / -title / -meta / -text / -sub`，一言 / 英语 / 诗词全部改成「照片 + 压暗 + 单列垂直居中」，卡片上**不再出现日期行**；英语朗读键改成右下角悬浮 `GlassButton mini`，1x1 / 2x1 空间不够时自动隐藏。
* **卡片与详情同源**：新增 `core/daily.ts`——`dailyState(key)` 共享数据、`loadOnce(key)` 只请求一次、`dailyCover(key)` 只随机一张背景、`refreshCover(key)`「换一张」两处同步。打开详情不再换句、换图；实测 `sameBg = true` 且卡片文字与详情文字一致。
* **翻页牌重做**（`cards/clock/FlipDigit.vue`）：`.inn` 改成高度 200% + `display:grid; place-items:center`，数字永远落在牌的正中（原来用 `line-height: var(--height)`，em 是按 `.inn` 自己的字号解析的，数字被顶偏、在折叠处叠出第二份）；`--radius` 同时作用于上下两半，牌四角都是圆角；中缝改成贴在上半张底边的 1–2px 暗线；`.flip` 加 `overflow:hidden` 裁掉透视溢出；`active.down` 改为显示**新数字**（原来显示旧数字，翻页的下半张一直是错的）。几何实测：上下半各 43px、两半数字层中心与牌中心完全重合。
* 尺寸矩阵重测：`1x1 88×88` / `2x1 188×88` / `4x2 388×188` 文字不再顶出卡片（行数上限统一在 `.desk-photo-text`，各尺寸覆盖 `-webkit-line-clamp`）。
* 新增验证脚本：`shot-consistency.mjs`（卡片 vs 详情同源 + 翻页牌几何/折叠帧）、`shot-flip-frames.mjs`（CDP 暂停动画逐帧）、`shot-icons.mjs`（4 倍放大看图标是否线性）；`dev/main.ts` 注入同一份 symbol，验证页也能看到品牌标。

## v2.6.1 — 尺寸复核 + 圆形控件统一 + 日历详情对齐

* **三张内容卡按 1x1 / 2x1 / 4x2 实测复核**（88 / 188×88 / 388×188）：诗词 1x1 标题收到 11px 排成一行、2x1 改成「左标题 48% ｜ 1px 分隔 ｜ 右诗句」不再被挤成两字一行；一言 2x1 出处改为单行省略（原来在 188px 里被挤成竖排）；英语 2x1 的释义列补上 1px 分隔。
* **圆形按钮统一为 `GlassButton`**：新增 `mini`（28px）变体；每日英语卡片上的「▶」文字键、`CardFrame` 的「⋯」文字键都换成 lucide 图标 + 毛玻璃圆钮，全项目不再有字符画图标。
* **日历详情重做**：面板改为单块玻璃面（只由 `Sheet` 提供材质，`--desk-detail-inset 12` / `--desk-detail-pad 20`）；工具栏翻月改 lucide 图标按钮；「一周开始」用 `Segmented`（两个等价选项）；「今天」常显、已是今天时降为 muted；日号「头像」从纯色蓝块 + 两个白点改成强调色淡染圆角方块；底部「＋ 新建日程」长条改为 `.desk-btn` + `Plus` 图标。
* **手画 SVG / 字符画清零**：桌面壳右上角两个按钮、设置面板四个导航图标、壁纸来源图标、右键菜单图标与勾选箭头、弹层关闭「×」、时钟全屏「⤢/⤡」全部换成 lucide（`Settings` / `Plus` / `Image` / `SlidersHorizontal` / `LayoutGrid` / `Info` / `ArrowRight` / `RefreshCw` / `Scaling` / `Trash2` / `Check` / `ChevronRight` / `X` / `Maximize2` / `Minimize2`）。时钟全屏键同时从 22px 字符块换成 28px `GlassButton mini`，并挪到左上角（原来和卡片右上角的「更多」重叠）。
* **死代码清理**：删除 `ui.css` 里已无引用的 `.desk-frosted` / `.desk-detail-actions(.is-float)` / `.desk-da`；删除 YiyanCard 的翻页热区、`heart-pop` 关键帧与未使用的 `bgIndex/likeCount/likePop`；`calendar.css` 去重合并（577 → 460 行），日历卡片收敛为 4x2 单版式（注册表本来就只给 4x2）。
* **新增验证脚本**：`tools/verify/shot-sizes.mjs`（三卡三尺寸 + 悬浮控件）、`shot-calendar.mjs`（日历卡与详情，支持 light/dark）、`shot-live.mjs`（真实思源 127.0.0.1:6806 实机开页签 + 开详情）。它们都标了「非源码 / 不参与打包」，`pnpm check:dist` 仍自证 dist 只有 11 个文件、入口只 `require("siyuan")`。

## v0.0.1

* [Support optional marketplace images, offline README assets, and stable releases](https://github.com/siyuan-note/siyuan/issues/19056)
* Align the manifest URL with the current repository
