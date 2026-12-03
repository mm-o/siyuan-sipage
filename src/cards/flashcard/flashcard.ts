/**
 * 闪卡数据：一面问、一面答，按「记忆强度」排下次复习。
 * 状态挂在卡片实例上（stateOf），同一张卡放多份互不影响。
 */
import { stateOf } from "@/core/store"
import { t } from "@/core/i18n"

export interface FlashItem {
  id: string
  front: string
  back: string
  /** 下次该复习的时间戳；0 = 立刻 */
  due: number
  /** 当前间隔（天） */
  ivl: number
  /** 已复习次数 */
  seen: number
}

export interface FlashStats {
  /** 统计归属的那一天（跨天自动归零） */
  day: string
  /** 当天「记住」与「忘记」的次数 */
  easy: number
  again: number
}

interface FlashState {
  items: FlashItem[]
  stats: FlashStats
  /** 每天的成绩（只留最近 120 天）：连续天数、7 日留存、mini 柱状图都从这里算 */
  history: Record<string, { easy: number; again: number }>
  /** 每日复习目标（张），详情里可调 */
  goal: number
}

const MIN = 60_000
const DAY = 86_400_000
export type Grade = "again" | "hard" | "good" | "easy"

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function flashOf(uid: string): FlashState {
  const state = stateOf<FlashState>(uid, { items: [], stats: { day: today(), easy: 0, again: 0 }, history: {}, goal: 20 })
  if (!state.items.length) state.items = seed()
  if (!state.stats) state.stats = { day: today(), easy: 0, again: 0 }
  if (!state.history) state.history = {}
  if (!state.goal) state.goal = 20
  /* 跨天：昨天的成绩不算今天的 */
  if (state.stats.day !== today()) state.stats = { day: today(), easy: 0, again: 0 }
  return state
}

function seed(): FlashItem[] {
  const now = Date.now()
  return [
    { front: "「心流」的三个前提是什么？", back: "目标清晰、即时反馈、难度与能力匹配", due: now, ivl: 0, seen: 0 },
    { front: "abandon", back: "v. 放弃；抛弃；遗弃", due: now, ivl: 0, seen: 0 },
    { front: "为什么间隔重复有效？", back: "在「快忘记」的临界点复习，记忆提取强度被拉高，遗忘曲线变缓", due: now, ivl: 0, seen: 0 },
  ].map((c, i) => ({ ...c, id: `seed-${i}` }))
}

export const newItem = (front = "", back = ""): FlashItem => ({
  id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  front,
  back,
  due: Date.now(),
  ivl: 0,
  seen: 0,
})

/** 排一次就固定的学习顺序：按到期时间，没到期的排后面；含空卡过滤 */
export function queueOf(state: FlashState): FlashItem[] {
  return [...state.items].filter((c) => c.front || c.back).sort((a, b) => a.due - b.due || a.ivl - b.ivl)
}

/** 打分：更新间隔、下次到期时间，并记一笔当天成绩 */
/** 四档的间隔倍数与下限，口味接近 FSRS：重来重新开始，简单给得多 */
const PLAN: Record<Grade, { k: number; min: number }> = {
  again: { k: 0, min: 0 },
  hard: { k: 1.2, min: 1 },
  good: { k: 2.5, min: 1 },
  easy: { k: 3.5, min: 2 },
}

export function grade(item: FlashItem, g: Grade) {
  const now = Date.now()
  item.seen += 1
  const plan = PLAN[g]
  if (g === "again") {
    item.ivl = 0
    item.due = now + 10 * MIN
    return
  }
  const base = item.ivl > 0 ? item.ivl : 1
  item.ivl = Math.min(60, Math.max(plan.min, base * plan.k))
  item.due = now + Math.max(1, item.ivl) * DAY
}

/** 打一次分：既改卡片，也记当天成绩 */
export function rate(state: FlashState, item: FlashItem, g: Grade) {
  grade(item, g)
  if (state.stats.day !== today()) state.stats = { day: today(), easy: 0, again: 0 }
  /* 记对：良好 / 简单；记错：重来 / 困难 */
  const day = today()
  const slot = (state.history[day] ||= { easy: 0, again: 0 })
  if (g === "good" || g === "easy") {
    state.stats.easy += 1
    slot.easy += 1
  } else {
    state.stats.again += 1
    slot.again += 1
  }
  /* 只留最近 120 天，别让历史无限长 */
  const days = Object.keys(state.history).sort()
  for (const old of days.slice(0, Math.max(0, days.length - 120))) delete state.history[old]
}

export const dueCount = (state: FlashState) => state.items.filter((c) => c.due <= Date.now()).length
/** 已掌握：间隔 ≥ 21 天（Anki 的老卡门槛） */
export const isMature = (item: FlashItem) => item.ivl >= 21
/** 连续学习天数：从今天往前数，哪天没复习就断 */
export function streakOf(state: FlashState) {
  let n = 0
  const d = new Date()
  for (;;) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const hit = state.history[key]
    if (!hit || (!hit.easy && !hit.again)) break
    n += 1
    d.setDate(d.getDate() - 1)
  }
  return n
}

/** 最近 n 天的成绩，给 mini 柱状图 */
export function recentDays(state: FlashState, n = 14) {
  const out: { key: string; easy: number; again: number }[] = []
  const d = new Date()
  d.setDate(d.getDate() - (n - 1))
  for (let i = 0; i < n; i++) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const hit = state.history[key]
    out.push({ key, easy: hit?.easy ?? 0, again: hit?.again ?? 0 })
    d.setDate(d.getDate() + 1)
  }
  return out
}

/** 最近 n 天的留存率 */
export function rateOf(state: FlashState, n = 7) {
  let easy = 0
  let all = 0
  for (const day of recentDays(state, n)) {
    easy += day.easy
    all += day.easy + day.again
  }
  return all ? Math.round((easy / all) * 100) : null
}

/** 记住率（当天）：没有记录时返回 null，界面上显示 — */
export const hitRate = (state: FlashState) => {
  const total = state.stats.easy + state.stats.again
  return total ? Math.round((state.stats.easy / total) * 100) : null
}
/** 最长间隔：干劲指标 */
export const maxIvl = (state: FlashState) => Math.max(0, ...state.items.map((c) => c.ivl))

export function dueLabel(item: FlashItem) {
  const left = item.due - Date.now()
  if (left <= 0) return t("card.flashcard.now")
  if (left < DAY) return `${Math.round(left / MIN)} ${t("card.flashcard.minute")}`
  return `${Math.round(left / DAY)} ${t("card.flashcard.day")}`
}
