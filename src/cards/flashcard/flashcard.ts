/**
 * 闪卡数据层 —— 全部读写思源原生闪卡（riff）：
 *   读：/api/riff/getRiffDecks、/api/riff/getRiffDueCards、SQL 取块内容
 *   写：/api/riff/reviewRiffCard（1 重来 / 2 困难 / 3 良好 / 4 简单）
 * 本地只额外记一份「自己复习过的流水」，用来画热力格与留存曲线（思源不提供历史接口）。
 */
import { stateOf } from "@/core/store"
import { post, sql } from "@/core/util"

export const RATING = { again: 1, hard: 2, good: 3, easy: 4 } as const
export type Rating = keyof typeof RATING

export interface RiffCard {
  deckID: string
  cardID: string
  blockID: string
  reps: number
  lapses: number
  state: number
  /** 正面：挖空处留白；背面：完整内容 */
  front: string
  back: string
}

interface FlashState {
  /** 选中的卡包（"" = 全部） */
  deckID: string
  /** 本地流水：日期 → 记对/记错次数 */
  history: Record<string, { easy: number; again: number }>
  /** 每日目标 */
  goal: number
}

export function flashOf(uid: string): FlashState {
  const state = stateOf<FlashState>(uid, { deckID: "", history: {}, goal: 20 })
  if (!state.history) state.history = {}
  if (!state.goal) state.goal = 20
  return state
}

export const todayKey = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** 卡包列表：思源的自定义卡包 + 有卡的笔记本，合并成可选项 */
export async function deckList(): Promise<{ id: string; name: string; count: number }[]> {
  const out: { id: string; name: string; count: number }[] = [{ id: "", name: "全部", count: 0 }]
  try {
    const decks = await post<{ id: string; name: string; size: number }[]>("/api/riff/getRiffDecks", {}).catch(() => [])
    for (const d of (decks || []) as { id: string; name: string; size: number }[]) out.push({ id: d.id, name: d.name || d.id, count: d.size || 0 })
  } catch {
    /* 没有自定义卡包就算了 */
  }
  return out
}

/** 去掉 markdown 行内标记，挖空（==高亮== 或 {{}}）在正面留白 */
function plain(md: string) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_~`#>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

export function frontOf(content: string) {
  const text = plain(content)
  return text.replace(/==([^=]+)==/g, "____").replace(/\{\{([^}]+)\}\}/g, "____")
}

export function backOf(content: string) {
  return plain(content).replace(/==([^=]+)==/g, "$1")
}

/** 取到期卡片：deckID 为空表示全部卡包 */
export async function loadDue(deckID: string): Promise<RiffCard[]> {
  const res = await post<{ cards?: { deckID: string; cardID: string; blockID: string; reps: number; lapses: number; state: number }[] }>(
    "/api/riff/getRiffDueCards",
    { deckID, reviewedCards: [] },
  )
  const cards = (res?.cards || []).filter((c) => c.blockID)
  if (!cards.length) return []
  const ids = [...new Set(cards.map((c) => c.blockID))]
  const rows = await sql(
    `select id, content, type from blocks where id in (${ids.map((id) => `'${id.replace(/'/g, "''")}'`).join(",")})`,
  ).catch(() => [])
  const text = new Map<string, string>()
  for (const r of rows) text.set(String(r.id), String(r.content || ""))
  return cards.map((c) => {
    const content = text.get(String(c.blockID)) || ""
    return {
      ...c,
      front: frontOf(content) || c.blockID,
      back: backOf(content) || c.blockID,
    }
  })
}

/** 打分：写回思源 */
export async function review(card: RiffCard, rating: Rating, durationMS: number, reviewed: RiffCard[]) {
  await post("/api/riff/reviewRiffCard", {
    deckID: card.deckID,
    cardID: card.cardID,
    rating: RATING[rating],
    durationMS: Math.max(0, Math.round(durationMS)),
    reviewedCards: reviewed,
  })
}

/** 记一笔本地流水（只用于图表） */
export function logReview(state: FlashState, rating: Rating) {
  const day = todayKey()
  const slot = (state.history[day] ||= { easy: 0, again: 0 })
  if (rating === "good" || rating === "easy") slot.easy += 1
  else slot.again += 1
  const days = Object.keys(state.history).sort()
  for (const old of days.slice(0, Math.max(0, days.length - 140))) delete state.history[old]
}

export const todayCount = (s: FlashState) => (s.history[todayKey()]?.easy ?? 0) + (s.history[todayKey()]?.again ?? 0)

export function streakOf(s: FlashState) {
  let n = 0
  const d = new Date()
  for (;;) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const hit = s.history[key]
    if (!hit || (!hit.easy && !hit.again)) break
    n += 1
    d.setDate(d.getDate() - 1)
  }
  return n
}

/** 最近 n 天，给热力格 */
export function recentDays(s: FlashState, n = 70) {
  const out: { key: string; easy: number; again: number }[] = []
  const d = new Date()
  d.setDate(d.getDate() - (n - 1))
  for (let i = 0; i < n; i++) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const hit = s.history[key]
    out.push({ key, easy: hit?.easy ?? 0, again: hit?.again ?? 0 })
    d.setDate(d.getDate() + 1)
  }
  return out
}

/** 留存曲线：按「第几天复习」分桶，算各档留存率 */
export function retentionCurve(s: FlashState) {
  const days = Object.values(s.history)
  const total = days.reduce((n, d) => n + d.easy + d.again, 0)
  if (!total) return [] as { x: number; y: number }[]
  const easy = days.reduce((n, d) => n + d.easy, 0)
  const base = easy / total
  /* 艾宾浩斯式衰减：R(t)=e^{-t/S}，S 由当前留存反推，画到 14 天 */
  const S = Math.max(0.6, -1 / Math.log(Math.min(0.98, Math.max(0.35, base))))
  return Array.from({ length: 15 }, (_, t) => ({ x: t, y: Math.round(Math.exp(-t / S) * 100) }))
}

/** 7 日留存 */
export function rateOf(s: FlashState, n = 7) {
  const days = recentDays(s, n)
  const all = days.reduce((k, d) => k + d.easy + d.again, 0)
  const easy = days.reduce((k, d) => k + d.easy, 0)
  return all ? Math.round((easy / all) * 100) : null
}
