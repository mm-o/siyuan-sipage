/**
 * 卡片契约 —— 唯一的定义入口（`CARD-SPEC.md` §3 / `CARD-SYSTEM.md` §3）
 *
 * 设计要点：
 *   1. **编译期校验**：`card()` 只做默认值合并与冻结，不做运行期逐字段校验
 *      （错误的字段名/取值由 `pnpm check:types` 拦住，登记遗漏由 `pnpm check:card` 拦住）。
 *   2. **两套分类正交**：`kind` 是业务功能，`skeleton` 是视觉骨架；外壳、空态、密度只认骨架。
 *   3. **定义里不放可翻译文本**：名字与说明一律走 `card.<id>.name` / `.desc`（过渡期保留可选字段）。
 */
import type { Component } from "vue"
import type { CardSizing } from "@/core/sizing"

export type { CardPreset, CardSizing } from "@/core/sizing"

/** 契约版本：字段改名/语义变化时递增，并配一个 codemod（见 CARD-SYSTEM.md §9.4） */
export const CARD_SPEC_VERSION = 1 as const

/** 业务功能分类：只用于"这张卡是干什么的"，不参与外观决策 */
export type CardKind =
  | "list"
  | "task"
  | "stat"
  | "chart"
  | "calendar"
  | "note"
  | "media"
  | "utility"
  | "embed"
  | "custom"

/**
 * 视觉骨架：决定外框材质、标题区、滚动边界、空态/错误态与默认间距。
 * 主题（材质）只能改令牌值，不能改这里选择的骨架。
 */
export type CardSkeleton =
  | "collection" // 列表/格子：最近文档、快捷打开、日程备忘、倒数日
  | "metrics"    // 数字与图表：文档统计、写作热力图
  | "editorial"  // 图文为主：每日一言、诗词、英语
  | "visual"     // 画面为主：时钟、天气
  | "control"    // 有输入/按钮：快速记录、番茄钟、快捷方式
  | "document"   // 正文就是思源文档：日记、思源块

/** 主题接管程度：只影响外壳与控件，永远不影响内容 DOM */
export type CardScope = "full" | "chrome" | "native"

/** 同一份内容能出现的落点（落点协议，见 CARD-SYSTEM.md §9.4） */
export type CardPlacement = "desk" | "embed" | "preview"

/** 卡片声明的状态：声明了就必须实现（`check:card` 会扫 `data-state`） */
export type CardState = "empty" | "loading" | "error"

/** 尺寸标识：桌面壳按实际格数算出来（如 "4x2"、"12x6"），卡片据此切版式 */
export type CardSize = `${number}x${number}`

export interface CardSpec {
  /** 唯一 id：同时是内嵌属性值、i18n 前缀、目录与验证选择器 */
  readonly id: string
  readonly kind: CardKind
  readonly skeleton: CardSkeleton
  readonly scope?: CardScope
  readonly placements?: readonly CardPlacement[]
  readonly states?: readonly CardState[]
  /** 卡片组件：只负责内容渲染，props 收到 { size, w, h, uid } */
  readonly component: Component
  /** 详情组件（可选；没有则用 component 放大） */
  readonly detail?: Component
  /** 详情弹层尺寸（只有三栏这类需要横向空间的卡才给） */
  readonly detailSize?: { readonly width: string; readonly height: string }
  /** 尺寸与版式契约（presets 阶梯预设 / grid 单元步长 / free 自由流式） */
  readonly sizing: CardSizing
  /** 卡片的线性图标（对话框标题栏与卡片库共用） */
  readonly icon?: Component
  /** 裸卡：内容自己就是卡面（如闪卡），外壳不再画底色 / 描边 / 阴影 */
  readonly bare?: boolean
  /** 能在卡片里直接动数据（追加 / 勾选 / 执行动作） */
  readonly writable?: boolean
  /** @deprecated 过渡期：卡片库分组仍按 category；阶段 2 改为按 skeleton 分组后删除 */
  readonly category?: string
  /**
   * @deprecated 过渡期：定义里不放可翻译文本；阶段 2 起消费方改读 `cardName(id)` / `cardDesc(id)`
   * （保留字段是为了这一阶段零行为变化）
   */
  readonly name?: string
  readonly desc?: string
}

const DEFAULTS = {
  scope: "full",
  placements: ["desk", "embed", "preview"],
  states: [],
} as const satisfies Pick<CardSpec, "scope" | "placements" | "states">

/**
 * 定义一张卡：补默认值并冻结。
 * 不做任何运行期校验——类型与构建期护栏已经覆盖（见 `tools/verify/check-card.mjs`）。
 */
export function card(spec: CardSpec): CardSpec {
  return Object.freeze({
    ...spec,
    scope: spec.scope ?? DEFAULTS.scope,
    placements: Object.freeze([...(spec.placements ?? DEFAULTS.placements)]),
    states: Object.freeze([...(spec.states ?? DEFAULTS.states)]),
  })
}
