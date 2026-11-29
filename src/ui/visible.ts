/**
 * 卡片可见性 —— 由桌面统一计算，卡片只读取（`CARD-SYSTEM.md` §6 / §7）
 *
 * 实现方式不是"每张卡一个 IntersectionObserver"，而是桌面根据滚动位置与格子几何直接算：
 * 卡片坐标 (x, y, w, h) 已是唯一真源，算起来 O(n)、零观察者、零布局抖动。
 * 卡片里 `useCardVisible(uid)` 拿到的就是这份结果；不在桌面上下文（内嵌 / 预览）时恒为 true。
 */
import { computed, inject, type ComputedRef, type InjectionKey } from "vue"

export interface VisibleRegistry {
  has: (uid: string) => boolean
}

export const VISIBLE_KEY: InjectionKey<VisibleRegistry> = Symbol("sipage-visible")

export function useCardVisible(uid: string | ComputedRef<string>): ComputedRef<boolean> {
  const registry = inject(VISIBLE_KEY, null)
  return computed(() => {
    if (!registry) return true
    return registry.has(typeof uid === "string" ? uid : uid.value)
  })
}
