/**
 * 外壳表 —— 由「视觉骨架」派生出卡片外壳（`CARD-SYSTEM.md` §4 / §10 阶段 2）
 *
 * 材质只能改令牌值，**不能改结构**：所以"套不套玻璃、内容怎么滚"写在这张表里，
 * 而不是每张卡自己声明（旧字段 `surface` 已降级为过渡字段）。
 *
 * 加一套材质 = 改 `styles/index.css` 的令牌；加一种骨架 = 在这张表加一行。
 */
import type { CardScope, CardSkeleton, CardSpec } from "@/core/card"

export interface CardShell {
  /** 外壳材质：opaque = 厚实卡面（纯色/近不透明），glass = 半透明玻璃（照片、图文） */
  frame: "opaque" | "glass"
  /** 内容滚动边界：clip = 内容自己裁切，scroll = 允许内容区滚动 */
  content: "clip" | "scroll"
}

/**
 * 骨架 → 外壳。这张表就是"结构"的唯一来源：
 *   - editorial / visual：内容是图文/画面，玻璃才透得出来；
 *   - collection / metrics / control / document：厚实面，保证列表与数字的对比度。
 */
const SHELLS: Record<CardSkeleton, CardShell> = {
  collection: { frame: "opaque", content: "scroll" },
  metrics: { frame: "opaque", content: "clip" },
  editorial: { frame: "glass", content: "clip" },
  visual: { frame: "glass", content: "clip" },
  control: { frame: "opaque", content: "clip" },
  document: { frame: "opaque", content: "scroll" },
}

/** native 卡片（正文是思源文档）由内容自己接管滚动，外壳只留裁切 */
const NATIVE_SCOPE: Pick<CardShell, "content"> = { content: "clip" }

export function shellOf(spec?: Pick<CardSpec, "skeleton" | "scope"> | null): CardShell {
  const base = SHELLS[spec?.skeleton ?? "collection"] ?? SHELLS.collection
  const scope: CardScope = spec?.scope ?? "full"
  return scope === "native" ? { ...base, ...NATIVE_SCOPE } : base
}
