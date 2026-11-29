# 呈现层借鉴：把 Homepage 的「定义 → 解析 → 宿主」三层搬过来

> 结论先说：Homepage 真正值钱的不是 37 个组件，而是**一张卡怎么被描述、怎么被主题覆盖、怎么被外壳包住**这三件事的契约化。
> 本文只谈**借鉴分析**：他们是怎么做的、哪些能学、哪些学不得。
> **我们自己的设计不照搬**，见 **[CARD-SYSTEM.md](CARD-SYSTEM.md)**（编译期契约、骨架派生外壳、统一生命周期、4 道护栏）；组件清单与取舍见 `ROADMAP.md`。
> 参照源码：`Glaube-TY/siyuan-homepage` v5.1.24（抓取 2026-11-28）。
>
> 我方基线：`siyuan-sipage` v1.0.4（17 张卡、621×2 词条、入口 615 KB）。

---

## 1. 它的三层结构（按源码拆）

### 1.1 定义层：`defineWidget()`

`src/components/utils/widgetBlock/widgetDefinitionRegistry.ts` 里，每个组件登记一份定义，并由 `validateWidgetDefinition()` 强校验。真正影响呈现的字段：

| 字段 | 取值 | 作用 |
| --- | --- | --- |
| `type` / `kind` | `kind`：list / task / stat / chart / calendar / note / media / utility / embed / complex / custom | **业务功能**分类 |
| `presentationCategory` | collection / metrics / visualization / editorial / media / control / embedded / workspace / intrinsic | **视觉骨架**分类，与 `kind` **正交**——主题只看这一类，不需要懂业务 |
| `supportedPlacements` | homepage / sidebar / mobile / mobile-runtime / preview / dock | 同一份内容能出现在哪些落点 |
| `defaultPresentationScope` | `full` / `chrome` / `native` | 主题接管到什么程度（native = 完全交给原生组件） |
| `frame` | `title: optional\|none`、`content: scrollable\|contained` | **滚动边界由框架统一**，不由每张卡自己猜 |
| `capabilities` | `cssTokens` / `semanticParts` / `themeIcon` / `rendererOverride` / `stateful` | 声明这张卡支持哪些主题能力 |
| `responsiveProfile` | `compact` / `wide` 两个断点 | 卡片自己声明断点，而不是主题猜 |
| `presentationVariants` | 稳定变体 id（如 `timedate.dial`） | 同一组件的多种呈现 |
| `resolveContentVariant` | 函数 | 从**实例配置**解析出语义变体，主题只消费解析结果 |
| `contextMenuActions` | 数组 | 右键菜单项也进定义 |

要点：**「业务分类」与「视觉骨架」是两套坐标系**。主题覆盖只依赖骨架与 scope，所以换肤不会碰业务逻辑。

### 1.2 解析层：`WidgetPresentationRegistry` + manifest

主题侧写一份 `WidgetPresentationManifest`（`theme/builtins/card/widgets/manifest.ts` 是范例），结构：

```ts
{
  contractVersion: 1,                 // 契约版本，校验不符直接抛错
  generic: { id: "card.workspace.generic" },
  categories: { collection: { id: "..." }, metrics: {...}, ... },
  kinds:      { list: {...}, task: {...}, ... },      // 旧主题兼容
  variants:   { "timedate.dial": {...} },             // 变体优先
  widgets:    { "latest-docs": { id: "...", scope: "full" }, weather: { ..., scope: "native" } },
  icons:      { "task.list": "iconCheck", ... },       // 主题可换组件图标
  shell:      { id, tokens: { background, border, borderRadius, boxShadow }, variants: 3, exclude: {...} },
}
```

解析顺序（从 `mode` 与校验逻辑可见）：**specific（widgets）→ variant → category → kind → generic → semantic/classic/legacy**。也就是"越具体越优先，缺省逐级回退"，每个组件永远能拿到一个呈现。

`shell` 是外壳层：只接受 4 个 CSS 令牌、**有安全校验**（拒绝 `;{}<>\r\n`）、挂在主页根节点、不写进组件 `style`、不进布局持久化；`exclude` 可以按 widget/category/kind/scope/变体把某些卡排除在外壳之外（照片卡、原生卡就是这样跳过的）。

### 1.3 宿主层：主题区域组件

`theme/index.ts` 导出 `HomepageThemeRegion / HomepageIdentity / HomepageBanner / HomepageStatus / HomepageActions / HomepageSections`——**主题接管"页"的骨架，组件只提供内容**。这是"外观与内容分离"落到 DOM 上的形态。

---

## 2. 我们现在的对照

| 维度 | Homepage | 我们（v1.0.4） | 差距 |
| --- | --- | --- | --- |
| 定义字段 | 20+（含 kind / skeleton / placements / scope / frame / capabilities / variants） | `id` `name` `desc` `category` `writable` `component` `icon` `surface` `constrain` `detail` `detailSize`（11） | 缺骨架分类、落点、scope、frame、能力声明 |
| 解析层 | 6 级回退 + 契约版本 + 校验 | **没有**：只有 `surface: glass \| solid` 一个开关 | 主题无法"按卡片/按骨架"覆盖，只能整体换 |
| 外壳层 | `shell.tokens` + `variants` + `exclude`（带安全校验） | 写死在 `CardFrame.vue`（`.frame.is-solid` 改 `--dg-surface-fill`） | 加第四套材质要改组件 |
| 语义部件 | 14 个 `WidgetSemanticPart` | 无；卡片各写各的类名 | 主题无法只改"行/头/空态" |
| 令牌 | 组件给 `cssTokens`，主题给值 | `index.css` 全局一套 `--desk-*` / `--dg-*`，三套材质按 `body[data-desk-style]` 覆盖 | 令牌有层次，但卡片样式仍压在 `.vue` 里（约 4.1k 行） |
| 图标 | 主题可换（`icons` 表） | lucide 直连 | 换图标要改卡片 |
| 落点 | 6 种 | 3 种（desk / embed / preview） | 侧栏、移动端没有入口 |

一句话：**我们只有"定义 + 全局令牌"两层，缺中间那层"解析"。** 所以现在换肤只能整体覆盖，且必须改卡片样式。

---

## 3. 借鉴方案（三步，每步独立可发布）

### 步骤 A — 定义层补齐（无视觉变化，半天）

目标：让"视觉骨架"和"落点/能力"变成声明，而不是约定。

```ts
// src/core/registry.ts
export type CardKind = "list" | "task" | "stat" | "chart" | "calendar" | "note" | "media" | "utility" | "embed" | "custom"
export type CardSkeleton = "collection" | "metrics" | "visualization" | "editorial" | "media" | "control" | "embedded" | "workspace" | "intrinsic"
export type CardScope = "full" | "chrome" | "native"      // native = 内容自己就是思源原生（Protyle 类）
export type CardPlacement = "desk" | "embed" | "preview"  // 以后才加 sidebar / mobile

interface CardDef {
  /* 现有 */
  id: string; name: string; desc?: string; category: CardCategory
  component: Component; icon?: Component; detail?: Component; detailSize?: {...}; constrain?: CardConstrain
  /* 新增 */
  kind: CardKind                 // 业务分类（与 category 合并考核：category 是"放哪个库分组"，kind 是"它是什么"）
  skeleton: CardSkeleton         // 视觉骨架：主题只认这个
  placements?: CardPlacement[]   // 默认 ["desk", "embed", "preview"]
  scope?: CardScope              // 默认 "full"；block/daily/quicknote 这类给 "native"
  frame?: { title?: "shown" | "none"; content?: "scroll" | "contained" }
  capabilities?: { writable?: boolean; stateful?: boolean; tokens?: boolean }
}
```

迁移：17 张卡逐条标注（`surface: solid` 与 `scope: native` 有重叠，见步骤 C）。
护栏：新增 `pnpm check:def`，断言"每张卡都有 kind/skeleton、placement 合法、scope 合法、`writable` 与 `capabilities.writable` 不打架"——等价于他们的 `validateWidgetDefinition`。
收益：卡片库分组改用 `skeleton`（比现在的 `category` 更贴主题）；以后加侧栏/移动端只需补 placement，不用改卡片。

### 步骤 B — 语义部件 + 令牌收口（1–2 天）

目标：把"换皮不改卡"变成**可验证**的约束。

1. 定一套最小语义部件（先 5 个，别一上来 14 个）：
   `root / header / body / item / empty`，落到 `data-part="item"`（属性比类名更省冲突，也不会被 `check:css` 前缀规则误伤）。
2. `styles/index.css` 增加基础层：`.desk-surface [data-part="item"] { gap: var(--card-item-gap); ... }`，三套材质只覆盖令牌。
3. 卡片 `styles.css` 逐步只留**布局**，颜色/圆角/阴影/间距一律走 `var(--card-*)`。
4. 护栏升级：`check:css` 增加一条——`src/cards/**/*.css` 里**不得出现颜色字面量**（`#`、`rgb(`、`hsl(`、`oklch(`），且所有 `border-radius` / `box-shadow` 必须引用令牌。
   验收：`.vue` 内样式从 ~4.1k 行降到 < 500 行；三套材质切换截图无差异。

### 步骤 C — 外壳令牌化（shell）

目标：把 `CardFrame.vue` 里写死的材质搬成一张表。

```ts
// src/ui/shell.ts
export interface CardShell {
  tokens: { background?: string; border?: string; borderRadius?: string; boxShadow?: string } // 同他们：只接受 CSS 值并做安全校验
  variants?: number                                    // 外壳材质套数（对应现在三套风格）
  exclude?: { cardIds?: string[]; skeletons?: CardSkeleton[]; scopes?: CardScope[] } // 照片卡 / 原生卡不套外壳
}
```

- `CardFrame` 读 shell 生成 `--dg-surface-fill` 等，不再判断 `surface === "solid"`；`surface` 字段删除，由 `scope`/`exclude` 表达。
- 收益：加第四套材质只改一张表；"照片卡不套外壳"从特例变成声明。

### 步骤 D（暂缓）— 变体与主题 SDK

- `presentationVariants` / `resolveContentVariant`：我们现在没有"同一组件多种呈现"的真实需求（时钟点阵/翻页是内部切换），先不引入。
- 主题 SDK（区域组件 + 注册表）：我们的"主题"目前是材质，不是整页骨架；等卡片 > 25 张、或有第三方要做主题时再开。

### 明确不抄

| 不抄 | 原因 |
| --- | --- |
| `rendererOverride`（主题直接替换组件实现） | 把内容与主题耦死，Vue 下调试成本高，收益只在"主题作者 = 组件作者"时成立 |
| `mobile-runtime` / `dock` 等 6 落点 | 先保 3 个（desk/embed/preview），移动端另立阶段 |
| 会员/权益闸门、AI、机器人、通知中心 | 不属于呈现层 |
| 14 个语义部件一次到位 | 17 张卡用不到那么多，先 5 个，按需扩 |

---

## 4. 与现有路线图的合并

原「阶段 4：样式与内容分离」**已升级为六阶段改造**（见 `CARD-SYSTEM.md` §10，包含编译期契约、骨架派生、生命周期与性能预算）；下面的 A/B/C 只作历史记录：

| 步骤 | 动作 | 验收 |
| --- | --- | --- |
| A | 定义层补齐 + `check:def` + 卡片库按 skeleton 分组 | 17 张卡全标注；`pnpm check` 多一道护栏；卡片库分组文案不变 |
| B | 语义部件（root/header/body/item/empty）+ 令牌收口 + `check:css` 禁止颜色字面量 | `.vue` 样式 < 500 行；三套材质截图一致 |
| C | `CardFrame` 读 shell 表 + `exclude`，删 `surface` | 新增第四套材质只改一张表；照片卡/原生卡由声明排除 |

顺序理由：A 是"声明"，B 是"把样式挪到声明能覆盖的位置"，C 才有意义——反过来会先卡在"卡片样式根本不认令牌"。

---

## 5. 风险与取舍

- **Protyle 不受令牌控制**：`block` / `daily` / `quicknote` 的正文层永远是思源自己的样式，给它们 `scope: native` 是诚实的表达，别硬套外壳。
- **17 张卡、单人维护**：字段先落 6 个（kind / skeleton / placements / scope / frame / capabilities），不要照搬 20 个。他们字段多是因为有会员、多落点、第三方主题。
- **语义部件是长期承诺**：一旦对外暴露 `data-part`，改名就是破坏性变更。先内部用，等确定要开放主题再写进文档。
- **`check:css` 的颜色字面量规则会挡住渐变/阴影调试**：允许 `// css-literal-ok` 行尾豁免，和 i18n 的 `i18n-keep` 同一个套路。

---

## 6. 参考

| 用途 | 路径 |
| --- | --- |
| 定义与强校验 | `src/components/utils/widgetBlock/widgetDefinitionRegistry.ts` |
| 呈现契约 | `src/homepage/theme/widgetPresentation/types.ts` |
| 解析与校验 | `src/homepage/theme/widgetPresentation/presentationRegistry.ts` |
| 主题 manifest 范例 | `src/homepage/theme/builtins/card/widgets/manifest.ts` |
| 主题区域组件 | `src/homepage/theme/index.ts` |
| 我方定义 | `src/core/registry.ts`（`CardDef`）、`src/ui/CardFrame.vue`、`src/styles/index.css` |
