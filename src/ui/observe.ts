/**
 * 共享尺寸观察 —— 全插件只保留一个 ResizeObserver（`CARD-SYSTEM.md` §7）
 *
 * 卡片不允许自己 `new ResizeObserver`（`check:perf` 会拦）：需要"元素多大"就订阅这里，
 * 一个实例带多个订阅者，回调合并到每帧一次。
 */
type SizeCallback = (width: number, height: number) => void

let observer: ResizeObserver | null = null
const subscribers = new Map<Element, SizeCallback>()

function ensure(): ResizeObserver {
  if (observer) return observer
  observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const cb = subscribers.get(entry.target)
      if (!cb) continue
      const box = entry.contentRect
      cb(box.width, box.height)
    }
  })
  return observer
}

/** 订阅某个元素的尺寸变化；返回取消函数（务必在卸载时调用） */
export function observeSize(el: Element, cb: SizeCallback): () => void {
  ensure().observe(el)
  subscribers.set(el, cb)
  /* 先给一次当前尺寸，省掉调用方自己量一遍 */
  const box = el.getBoundingClientRect()
  cb(box.width, box.height)
  return () => {
    subscribers.delete(el)
    observer?.unobserve(el)
  }
}
