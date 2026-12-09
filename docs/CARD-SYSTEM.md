# 卡片体系自主设计（不照搬 Homepage）

> 这份文档回答两件事：**为什么不能照搬** Homepage 的呈现层设计，以及**我们自己该长成什么样**。
> 目标顺序（按你提的要求）：扩展性 → 统一性 → 功能完整 → 标准规范 → 性能与稳定。
> 借鉴分析见 `PRESENTATION.md`；组件取舍见 `ROADMAP.md`。基线：`siyuan-sipage` v1.0.4（17 卡 / 621×2 词条 / 615 KB）。

---

## 0. 研判：照搬会害我们的五个地方

| 他们的做法 | 他们的理由 | 照搬到我们会怎样 | 我们的替代 |
| --- | --- | --- | --- |
| **运行期校验**整个 manifest（`validateWidgetPresentationManifest`、`validateWidgetDefinition`，逐字段 throw） | 主题是第三方提交的 JSON/TS，必须防脏数据 | 我们只有内置 17 卡，编译期就能确定；运行期再校验 = 每次启动白烧 CPU，还会把错误推迟到用户机器上炸 | **编译期约束**：`defineCard()` + `satisfies` + 判别联合；错误在 `pnpm check:types` 阶段就失败，运行期校验 **0 次** |
| `capabilities: { cssTokens, semanticParts, themeIcon, rendererOverride, stateful }` 一组布尔 | 主题按能力降级 | 布尔能"声明了却没实现"——声明与实现可以撒谎，最后靠人肉 review | **能力即实现**：能力字段用**代码可验证**的形式表达（`data-part` / `data-state` 属性 + `check:card` 静态扫描），写不出来就过不了护栏 |
| 主题 manifest 里给每个 widget 指定 `shell`（谁套外壳、谁不套） | 主题要有最终话语权 | 我们的"主题"是材质，不是第三方；让材质决定结构 = 结构漂移，且每加一套材质要重列一遍 widget | **结构由骨架派生**：`shell = f(skeleton, scope)`，材质**只提供值**（4 个令牌），永远不决定"套不套" |
| 20+ 字段的定义（placements 6 种、variants、rendererOverride、resolveContentVariant…） | 支撑会员、多落点、第三方主题 | 单人维护 17 卡，字段多一半是空转；每加字段所有卡都要过一遍心智 | **12 个字段封顶**，靠默认值 + 判别联合表达差异；字段准入规则：没有实现方就不加 |
| `rendererOverride`（主题替换组件实现） | 主题能做"完全不同的一套 UI" | 内容与外观耦死、调试成本翻倍，Vue 下还要处理 props/状态兼容 | **不开放替换实现**；只开放令牌、语义部件、图标三档 |

结论：**架构方向对（定义驱动 + 内容/外观分离），具体机制要换**——他们是"运行期校验 + 外部清单"，我们应是"编译期约束 + 结构派生"。

---

## 1. 设计目标与量化预算

| 目标 | 可测指标 | 现状 |
| --- | --- | --- |
| 扩展性 | 新增一张卡的改动面：新建 1 个目录 + registry 1 条 + 词条 + **0 处全局样式** | 现在还要考虑 `.frame`/材质特例 |
| 统一性 | 每张卡的"外框 / 空态 / 错误态 / 无障碍 / 持久化"由**同一套**实现提供，卡片不许自己写 | 空态各写各的；错误态只有 toast |
| 功能完整 | 每张卡都具备：详情、内嵌、空态、加载态、错误态、键盘可达、窄宽自适应 | 缺错误态、加载态不统一 |
| 标准规范 | 4 道机器护栏：`check:types` / `check:card` / `check:css` / `check:arch`；一条 `MUST/SHOULD` 清单 | 有 3 道，缺 `check:card` |
| 性能 | ① 启动校验 0 次；② 同时挂载 Protyle 实例 ≤ 2；③ 卡片样式颜色字面量 0；④ `.vue` 内样式 < 500 行；⑤ `pnpm check` < 25 s | ① 0 ✅ ② 未限（6 处 Protyle 使用点，可见性不定）③④ 未做 ⑤ 18.9 s ✅ |
| 稳定 | 单卡渲染异常不拖垮桌面（错误边界）；所有监听/定时器有统一释放路径 | 桌面整块 `createApp`，一卡抛错整屏白 |

---

## 2. 分层（L0–L5，职责单一）

```
L0 契约（类型）       CardSpec：一份定义，编译期校验，运行期零成本
L1 结构（骨架派生）   skeleton + scope ⇒ shell / 外框 / 空态 / 错误态 的默认实现
L2 外观（令牌）       --c-* 令牌：材质只给值；卡片只引用，不写字面量
L3 行为（生命周期）   useCardLifecycle：可见性门控、错误边界、焦点、清理
L4 内容（卡片）       每张卡只写"业务 DOM + 语义部件"
L5 宿主（桌面）       DeskShell / CardFrame / DocPane / embed —— 与卡片解耦
```

和 Homepage 的结构性差异：**它把"结构决策"放进主题 manifest（L2 决定 L1），我们把结构写死为骨架派生（L1 决定 L2）**。材质永远只能换值，不能换结构——这是"统一性"的根。

---

## 3. L0 契约：`CardSpec`（12 个字段封顶）

```ts
// src/core/card.ts —— 唯一契约
export type CardKind = "list" | "task" | "stat" | "chart" | "calendar" | "note" | "media" | "utility" | "embed" | "custom"

/** 视觉骨架：决定外框、空态、标题区、滚动边界 —— 主题只认这个 */
export type CardSkeleton =
  | "collection"   // 列表/格子（最近文档、快捷打开、快捷方式）
  | "metrics"      // 数字/统计（文档统计、热力图）
  | "editorial"    // 文本为主（一言、诗词、英语）
  | "visual"       // 图像/天气这类"画面"（天气、壁纸型）
  | "control"      // 有输入/按钮（快速记录、番茄钟）
  | "document"     // 正文就是思源文档（日记、思源块）

/** 主题接管程度：只影响外壳与控件，永远不影响内容 DOM */
export type CardScope = "full" | "chrome" | "native"

export type CardPlacement = "desk" | "embed" | "preview"

export interface CardSpec {
  /** 身份 */
  readonly id: string                       // 也是 data- 属性与 i18n 前缀
  readonly kind: CardKind
  readonly skeleton: CardSkeleton
  readonly scope?: CardScope                 // 默认 "full"
  readonly placements?: readonly CardPlacement[] // 默认 ["desk","embed","preview"]
  /** 内容 */
  readonly component: Component
  readonly detail?: Component
  readonly detailSize?: { width: string; height: string }
  /** 尺寸与版式契约（presets 阶梯预设 / grid 单元步长 / free 自由流式） */
  readonly sizing: CardSizing
  /** 行为声明（必须能机器验证，见 §7） */
  readonly states?: readonly ("empty" | "loading" | "error")[] // 默认 ["empty"]
  readonly writable?: boolean                // 能在卡里改数据
}
```

- 名字、说明、图标都不进定义：`name = t("card.<id>.name")`、`icon` 走 `icons.ts` 的 id → 组件映射。定义里**不放可翻译文本、不放组件引用以外的字符串**。
- 默认值集中在一处：`const DEFAULTS = { scope: "full", placements: ["desk","embed","preview"], states: ["empty"] }`，registry 只写差异。
- 校验靠类型：`const CARDS = [card({...}), ...] satisfies readonly CardSpec[]`；**运行期没有 validate**。

---

## 4. L1 结构：骨架派生外壳（消灭 `surface` 特例）

```ts
// src/ui/shell.ts
const SHELLS: Record<CardSkeleton, { frame: "opaque" | "glass"; title: "none"; content: "scroll" | "clip"; pad: "sm" | "md" }> = {
  collection: { frame: "glass",  content: "scroll", pad: "sm" },
  metrics:    { frame: "glass",  content: "clip",   pad: "md" },
  editorial:  { frame: "glass",  content: "clip",   pad: "md" },
  visual:     { frame: "opaque", content: "clip",   pad: "none" },   // 照片/天气：不套玻璃
  control:    { frame: "glass",  content: "clip",   pad: "md" },
  document:   { frame: "opaque", content: "scroll", pad: "none" },   // 思源文档：内容自绘
}

export const shellOf = (spec: CardSpec) => SHELLS[spec.skeleton]
```

- `scope: "native"` 时外壳退成 `opaque + pad:none`，内容自己接管（Protyle 类）。
- 删掉 `CardDef.surface`：现在 `glass|solid` 手写 17 次，是骨架信息的重复表达。
- **空态/错误态由外壳提供**：`<CardFrame><template #empty>…</template></CardFrame>`，卡片只给文案，不再各写 `.dl-empty` / `.qn-hint`。

---

## 5. L2 外观：单一令牌命名空间

规范（MUST）：全局样式与卡片样式只允许引用 `--c-*`，禁止颜色/圆角/阴影字面量。

| 令牌 | 含义 | 谁给 |
| --- | --- | --- |
| `--c-surface` / `--c-surface-2` | 卡片面 / 次级面 | 材质 |
| `--c-border-color` / `--c-border-width` | 描边 | 材质 |
| `--c-radius` / `--c-radius-sm` | 圆角 | 材质 + 骨架默认 |
| `--c-shadow` | 投影 | 材质 |
| `--c-gap` / `--c-pad` | 间距 | 骨架默认 |
| `--c-text` / `--c-text-2` / `--c-text-3` | 文字层级 | 材质 |
| `--c-accent` | 强调色 | 材质 |
| `--c-item-h` | 列表行高（命中区 ≥ 28px） | 骨架默认 |

- 三套材质只写这张表；卡片不写颜色。`check:css` 用棘轮基线（`tools/verify/style-baseline.json`）保证"只减不增"。
- **单一令牌命名空间（v1.1.0 起）**：原 `--dg-*` 已全部改名 `--c-*`（304 处引用），现在只有两套：
  `--c-*` 管颜色/面/字段/圆角/阴影，`--desk-*` 管布局、字号、层级与动效。卡片里出现 `--dg-` 一律视为错误（基线已归零）。

---

> 关于"颜色字面量清零"：研判后不作为目标。**外壳/文字/描边/圆角/阴影必须走令牌**，
> 但热力图格子、统计四宫格、天气渐变这类**内容调色板**本来就是数据语义色，
> 抽成令牌只会让令牌表变成调色盘。它们保留字面量，由棘轮基线保证"不新增"（当前 80 条）。

## 6. L3 行为：统一生命周期 + 错误边界

```ts
// src/ui/useCardLifecycle.ts
export function useCardLifecycle(spec: CardSpec, opts: { heavy?: boolean }) {
  const state = ref<"idle" | "visible" | "error">("idle")
  // 1) 可见性门控：IntersectionObserver（desk 级共享一个实例，见 §7）
  // 2) 错误边界：onErrorCaptured → state = "error"，渲染 <CardError>，不影响其他卡
  // 3) 清理登记：定时器 / 监听 / 观察者统一登记，onBeforeUnmount 一次释放
  // 4) 焦点与键盘：详情打开时 focus 到标题，Esc 关闭由 Sheet 统一处理
  return { state, visible, fail }
}
```

- 所有卡片 MUST 通过它拿到 `visible`；重内容（Protyle、canvas、定时器）SHOULD 以 `visible` 为开关。
- 错误态统一为骨架提供的 `<CardError>`（一句人话 + 重试），不再各自 toast。
- 这比 Homepage 的 `stateful: boolean` 更强：**它们只声明状态，我们提供状态**。

---

## 7. 性能与稳定：可执行的约束

现状测量（v1.0.4）：

| 项 | 现状 | 预算 |
| --- | --- | --- |
| `ResizeObserver` 实例 | 2（`MemoCard` 每卡一个 + `DeskShell` 一个） | **1**（desk 级共享，卡片订阅） |
| Protyle 使用点 | 6（日历详情 / 日记卡 / 日记详情 / 快速记录卡 / 快速记录详情 / 思源块） | 同时挂载 **≤ 2**：非可见不挂、卡小于 4×4 不挂 |
| `watch(..., { deep: true })` | 5 处（Countdown ×2、store ×3） | 只允许在"小对象"上；大状态用路径订阅 |
| `pnpm check` | 18.9 s | < 25 s（加 `check:card` 后仍达标） |
| 运行期清单校验 | 0 | **保持 0** |
| 入口体积 | 615 KB | ≤ 650 KB |

实现约束（MUST）：
1. **Protyle 惰性**：`visible && w*h >= 16` 才挂；卸载即 `destroy()`（`DocPane` 已有，需接门控）。
2. **观察者共享**：`useDeskObserver()` 在 `DeskShell` 建一个 `ResizeObserver` + 一个 `IntersectionObserver`，卡片通过注入订阅；禁止卡片里 `new ResizeObserver`。
3. **静态样式**：运行期只允许写令牌（`style.setProperty("--c-*")`），禁止注入 `<style>`、禁止拼选择器。
4. **非响应式重对象**：Protyle 实例、闭包句柄用 `markRaw` / 普通变量，绝不进 `reactive`。
5. **持久化**：沿用现有 150ms 防抖 + `JSON.parse(JSON.stringify())` 去 Proxy；写入只发生在 `ready` 之后。
6. **网格**：`computeGrid` 纯函数、按 (cols, cell, cards.length) 记忆化；拖动期间只改坐标不重算几何（现状已如此，写进规范防回归）。

---

## 8. 规范（MUST / SHOULD，可机器检查）

**MUST**
- 每张卡有 `CardSpec`（12 字段内），`id` 与目录名、i18n 前缀、`data-card` 值三处一致。
- 卡片只渲染业务 DOM + 语义部件（`data-part="root|header|body|item|empty|error"`）。
- 卡片不写颜色/圆角/阴影字面量；只用 `--c-*`。
- 卡片不 `new ResizeObserver / IntersectionObserver / setInterval`，一律走 `useCardLifecycle`。
- 卡片不直接 `import` 另一张卡；跨卡共享走 `core/*` 或 `ui/*`。
- 新增卡必须同时提供：卡片名/说明词条（中英）、空态文案、README 卡片表一行。

**SHOULD**
- 列表型卡片复用 `data-part="item"` 的行高令牌（`--c-item-h`），命中区 ≥ 28px。
- 重内容（Protyle、图表）延迟到可见再挂。
- 详情里能完成的操作不要逼用户回卡片（写操作双向可用）。

**护栏映射**

| 护栏 | 检查内容 | 现状 |
| --- | --- | --- |
| `check:types` | 类型、未用导入/变量 | ✅ |
| `check:arch` | core/ui/cards 分层、控件只吃 props | ✅ |
| `check:card`（新） | 每张卡：registry 条目完整、`data-part`/`data-state` 覆盖声明的 states、i18n 三键齐全、README 有该行、目录内文件齐全 | ⬜ |
| `check:css` | 全局首层类名 `desk-` 前缀；**新增**：卡片样式无颜色字面量 | ✅ / ⬜ |

---

## 9. 四个方向：借鉴 / 升级 / 优化 / 创新

> 这四个词不是口号，每一格都要落到可执行的设计决策上；"创新"一节是参照物没有、我们要加的东西。

### 9.1 借鉴（学结构，不学实现）

| 借鉴点 | 我们学的是什么 | 不学的是什么 |
| --- | --- | --- |
| 定义驱动 | 一张卡 = 一份声明；外框、菜单、弹层、持久化由框架统一 | 20+ 字段、运行期校验 |
| 内容与外观分离 | 语义部件 + 令牌，主题只碰令牌 | 主题 manifest 决定结构 |
| 外壳统一 | 标题区、滚动边界、空态由外壳定 | 6 种落点、rendererOverride |
| 契约意识 | 版本化 + 校验 + 文档 | 运行期逐字段 throw |

### 9.2 升级（在参照物的机制上做得更硬）

| 参照物 | 我们的升级 | 可验证方式 |
| --- | --- | --- |
| 运行期校验 manifest | **编译期契约 + 构建期护栏**，运行期 0 次校验 | `check:types` + `check:card` |
| `capabilities` 布尔（会撒谎） | **能力即实现**：`data-part` / `data-state` 与 `states` 声明交叉扫描 | `check:card` 静态分析 |
| 主题清单指定 shell | **骨架派生 shell**：材质只能换值，不能换结构 | 加一套材质只改 `shell.ts` |
| `stateful: boolean` | **统一生命周期**：可见性门控 + 错误边界 + 清理登记 | 注入抛错卡片，桌面其余卡照常 |
| 6 落点一把梭 | **落点协议**：每落点声明 frame/密度，卡片不写落点判断 | 新增 `sidebar` 落点只改一处 |

### 9.3 优化（对着我们现状的账本改）

| 现状 | 优化目标 | 手段 |
| --- | --- | --- |
| 4.1k 行样式压在 `.vue` | < 500 行 | 样式外置 + 令牌化（阶段 4） |
| 空态/错误态 4 套各写 | 1 套 | 外壳 `#empty` / `#error` 插槽（阶段 2） |
| `ResizeObserver` 2 个（含每卡一个） | 1 个 | desk 级共享订阅（阶段 5） |
| Protyle 常驻挂载（6 个使用点） | 同屏 ≤ 2 | 可见性 + 尺寸门控（阶段 5） |
| 5 处 `deep` 监听 | 只许小对象 | 路径订阅（阶段 5） |
| `surface: glass\|solid` 手写 17 次 | 0 处 | 骨架派生（阶段 2） |
| 单卡抛错整屏白 | 局部降级 | 错误边界（阶段 5） |
| 新增卡片可能改全局样式 | 0 处 | 骨架 + 令牌 + `check:card`（阶段 1/2） |

### 9.4 创新（参照物没有的四件事）

1. **可验证的能力声明**：`states: ["empty","error"]` 不是注释，`check:card` 会扫模板里有没有对应的 `data-state` 分支；声明了不实现直接失败。
2. **落点协议（placement contract）**：落点不是布尔数组，而是"每个落点带一份 frame/密度契约"（desk 全出血 / embed 自适应 / preview 静态 / 以后的 sidebar 竖排）。卡片永远不写落点判断。
3. **性能预算入护栏**：新增 `check:perf` —— 卡片里出现 `new ResizeObserver/IntersectionObserver/setInterval`、对大对象 `deep` 监听、或绕过 `DocPane` 直接 `new Protyle`，构建即失败。把"性能约定"变成"编译期错误"。
4. **契约版本 + 迁移脚本**：`CARD_SPEC_VERSION = 1`，字段改名时提供 codemod（`scripts/migrate-card-spec.mjs`），而不是像参照物那样堆 `historicalDefaultTitles` 之类的兼容字段。

> 这四条也直接是集市的差异化卖点：**别人是"能换肤"，我们是"换肤有护栏、加卡有契约、性能有预算"**。

---

## 10. 改造步骤（六阶段，每阶段独立可发布）

依赖关系：`0 → 1 → 2 → 3 → 4`，`5` 可与 `4` 并行，`6` 收口。

### 阶段 0 — 契约落地（半天，零行为变化）

- 新建 `src/core/card.ts`：`CardKind` / `CardSkeleton` / `CardScope` / `CardPlacement` / `CardSpec` / `defineCard()` / `DEFAULTS` / `CARD_SPEC_VERSION`。
- `registry.ts` 的 17 条改成 `card({ ... })`，字段名保持现状（`surface` 暂留）。
- 验收：`check:types` 通过；`dist` 体积变化 < 1 KB；桌面行为完全一致。
- 回滚：单文件回退，无数据影响。

### 阶段 1 — 定义补全 + 第一道护栏（1 小时）

- 17 张卡标注 `kind` / `skeleton` / `scope` / `placements` / `states`（纯数据）。
- 新增 `tools/verify/check-card.mjs`（`pnpm check:card`）：
  1. registry 每项的必填字段齐全、`id` 与目录名一致；
  2. `card.<id>.name` / `.desc` 词条存在（中英）；
  3. `states` 里声明的状态在模板里能找到 `data-state="…"`；
  4. README 中英卡片表各有一行。
- 验收：17 卡全绿；故意删一条词条 → 构建失败。

### 阶段 2 — 结构统一：骨架派生外壳 + 状态标注 ✅ 已完成

- `src/ui/shell.ts`：`SHELLS: Record<CardSkeleton, {frame, content, pad}>` + `shellOf()`。
- `CardFrame` 读 `shellOf()`；`surface` 仅作兼容读取（与骨架冲突时以骨架为准并打 warning）。
- 空态/错误态统一为 `data-state="empty|loading|error"` 标注（7 张卡落地：daily / quicknote / memo / countdown / quickopen / weather / block）；`check:card` 的 states 检查升级为失败项。外壳插槽留到阶段 4 与样式外置一起做。
- `CardFrame` 输出 `data-skeleton` / `data-scope` / `data-surface` / `data-content`，供样式与调试按骨架选择，不再按卡片写特例。
- 验收：三套材质视觉无变化（`shot-ui` / `shot-theme` / `shot-daily` / `shot-quicknote` 回归 + `check:card` 的 `surface与骨架冲突: []`）；新增第四套材质只改 `shell.ts` + 令牌表。

### 阶段 3 — 令牌统一 ✅ 已完成

- `styles/index.css` 增加 `--c-*` 表，值先映射到现有 `--desk-*` / `--dg-*`（零视觉变化）。
- 三套材质只覆盖 `--c-*`；卡片样式逐步从 `--dg-*` 迁到 `--c-*`。
- `check:css` 增加两条：卡片样式不得出现颜色字面量；不得直接引用 `--dg-*`（存量进白名单）。
- 验收：`check:css` 白名单只减不增；材质切换无差异。

### 阶段 4 — 样式外置 + 语义部件 ✅ 已完成

- 批 1：`calendar` / `heatmap` / `docstats`（最大的三张）。
- 批 2：`weather` / `countdown` / `memo` / `daily`。
- 批 3：其余 10 张。
- 列表类卡片改用 `data-part="item"` + `--c-item-h`（命中区 ≥ 28px）。
- 落地：33 个 `.vue` 的样式全部外置为 32 个 `<Component>.css`，每个文件用 `:is([data-card="<id>"][data-view="card|detail"])` 包裹，等价于原来的 scoped 隔离；`.vue` 内样式行数 **0**；颜色字面量 80 记入基线，只减不增。

### 阶段 5 — 生命周期与性能 ✅ 已完成

- `src/ui/useCardLifecycle.ts`：可见性门控（注入 `visible`）+ 错误边界（`onErrorCaptured` → `data-state="error"`）+ 清理登记。
- `DeskShell` 建 desk 级 `ResizeObserver` + `IntersectionObserver`，卡片订阅；删掉 `MemoCard` 里的独立 `ResizeObserver`。
- Protyle 门控：`DocPane` 在 `visible && w*h >= 16` 才挂；同屏实例 ≤ 2。
- 新增 `check:perf`：禁止卡片内直接 `new ResizeObserver/IntersectionObserver/setInterval`、禁止绕过 `DocPane` 的 Protyle。
- 验收：`pnpm check` < 25 s；注入抛错卡片后桌面其余卡可用；同屏 Protyle 实例计数断言。

### 阶段 6 — 收口 ✅ 代码已完成（发布待确认）

- 删除 `CardSpec.surface` 与 `--dg-surface-fill` / `--dg-card-regular` 间接（材质现在直接写 `--c-surface-solid` → `.frame.is-solid` 覆盖 `--c-surface`）；`check:card` 的 surface 一致性检查随之移除。
- 更新 `ARCHITECTURE.md`（新分层）、`ROADMAP.md`（阶段 4 标记完成）、`CHANGELOG.md`。
- 版本：`1.1.0`（结构性升级，minor）。
- 验收：`pnpm check` + `check:browser` 全绿；集市 Release 带 `package.zip`；真机三材质各看一遍。

---

## 11. 与 Homepage 的最终差异（一句话版）

| 维度 | Homepage | 我们 |
| --- | --- | --- |
| 校验时机 | 运行期逐字段校验 | **编译期**，运行期 0 次 |
| 结构决策 | 主题 manifest 决定 shell | **骨架派生**，材质只给值 |
| 能力声明 | 布尔，可撒谎 | 属性 + 静态扫描，可验证 |
| 组件实现 | 主题可替换（rendererOverride） | 不开放替换，只开放令牌/部件/图标 |
| 状态 | `stateful` 标志 | 统一生命周期 + 错误边界 |
| 落点 | 6 种 | 3 种（desk/embed/preview），按需扩 |
| 性能手段 | 运行期 host + premium gate | desk 级观察者共享 + Protyle 惰性 + 静态样式 |
| 规范 | 契约版本 + validate | 类型 + 4 道护栏 + MUST/SHOULD 清单 |

---

## 7. 卡片布局契约（标题外置之后）

标题搬到卡片下方之后，卡片内部只剩"内容"，所以版式可以收敛成**两个根变体 + 四个插槽 + 一套令牌**。所有卡片都按这张表来，不再各写一套。

### 7.1 两个根变体（必须二选一）

| 类 | 用于 | 提供什么 |
| --- | --- | --- |
| `desk-card-col` | **内容卡**：日记 / 快速记录 / 备忘 / 快速搜索 / 条件文档 / 习惯打卡 | `container-type`、纵向 flex、整格尺寸、`--c-pad` 内边距、`--c-gap` 间距、正文色 |
| `desk-card-bleed` | **出血卡**：时钟 / 天气 / 日历 / 番茄钟 / 倒数日 / 热力图 / 文档统计 / 思源块 | `container-type`、整格尺寸、`overflow: hidden`；内边距与间距由各卡自行控制（图文三卡使用 `PhotoCardShell.vue` + `.desk-photo-card`） |

配套公共工具类：`.desk-ellipsis`（单行省略）、`.desk-num`（等宽数字）、`.desk-list-reset`（列表重置）。版式切换统一由 `CardFrame` 输出的 `data-layout` + `props.layout` 驱动，非当前档位的重型子模块使用 `v-if` 按需挂载。

### 7.2 四个插槽（按顺序，都可选）

| 插槽 | 类 | 说明 |
| --- | --- | --- |
| 顶部一行 | `desk-card-head` + `desk-card-name` / `desk-card-count` | 只放"这一卡当下很重要"的一行（视图名 + 条数、阶段 + 轮次）；标题本身在卡片下方，不再重复 |
| 主体 | `desk-card-body` 或 `desk-card-rows` | 吃掉剩余高度；列表用 `desk-card-rows` + `desk-card-row`（行高 `--c-item-h`，悬停/选中统一） |
| 底部操作 | `desk-card-foot` | 靠底的行内按钮组（番茄钟、图文卡的悬浮操作条） |
| 状态 | `desk-state`（`data-state`） | 空 / 加载 / 错误三态共用一份视觉，由 `desk-empty` 承担 |

### 7.3 标题（卡片外）

- 卡片用 `setCaption(uid, text)` 公布一行摘要；没公布就回落到 registry 里的卡片名。
- 桌面在 `.desk-caption-layer` 里统一画（绝对定位、`z-index: 6`、不参与布局、不改卡片尺寸）；
- 字号/颜色/阴影与时钟日期一致（`rgba(255,255,255,.78)` + `0 2px 12px rgb(0 0 0 / 38%)`），主题背景自动换 `--desk-text-3`；
- 设置项 `appearance.cardCaptions` 控制整层显示。

### 7.4 全部卡片对照表

| 卡片 | 根变体 | 标题（卡片下方） | 内部结构 |
| --- | --- | --- | --- |
| clock 时钟 | bleed | 卡片名 | 大时间 + 日期（自绘） |
| calendar 日历 | bleed | `29 · 周六` | 今日格 + 月网格 |
| weather 天气 | bleed | `北京 · 18° · 多云` | 天空背景 + 主温度 + 预报 |
| countdown 倒数日 | bleed | 事件名 | 主事件 + 列表 |
| heatmap 热力图 | bleed | 卡片名 | 年格 + 统计（自绘） |
| docstats 文档统计 | bleed | 卡片名 | 四宫格（数据色自绘） |
| shortcut 快捷方式 | bleed | 卡片名 | 九宫格瓷贴 |
| quickopen 快捷打开 | bleed | 卡片名 | `desk-card-rows` 文档行 |
| recent 最近文档 | bleed | 卡片名 | `desk-card-rows` 文档行 |
| block 思源块 | bleed | 卡片名 | 文档 / 提示 |
| english / yiyan / shici | bleed | 卡片名 | 照片 + 文字 + 底部操作条（`data-no-expand`） |
| daily 日记 | col | `今天 · 周日 · 128 字 · 2 待办` | 文档本体（DocPane） |
| quicknote 快速记录 | col | `今天 · 0 条` | 输入条 + 文档本体 |
| memo 日程备忘 | col | `今天 · 周日 · 1 项` | `desk-card-rows` + 输入条 |
| quicksearch 快速搜索 | col | 卡片名 | 输入条 + `desk-card-rows` |
| condition 条件文档 | col | `7 天没更新 · 2 篇` | `desk-card-rows` |
| pomodoro 番茄钟 | col | 阶段 · 第几轮 | 圆盘 + 底部操作条 |

### 7.5 新增一张卡时照抄的骨架

```vue
<template>
  <div class="xx-card desk-card-col">
    <!-- 需要才留：<header class="xx-head desk-card-head"> … </header> -->
    <ul class="xx-list desk-card-rows">
      <li class="xx-row desk-card-row" data-part="item">…</li>
    </ul>
    <!-- 需要才留：<footer class="xx-foot desk-card-foot"> … </footer> -->
  </div>
</template>
```

配套规则：
1. `setCaption(uid, text)` 公布一行摘要，别在卡片里再画标题；
2. 行高用 `--c-item-h`，间距用 `--c-gap`，内边距用 `--c-pad`，不写字面量；
3. 状态用 `data-state` + `desk-empty`；
4. 卡片 CSS 只写本卡独有的：根变体 + 独有类（前缀必须有连字符）。
