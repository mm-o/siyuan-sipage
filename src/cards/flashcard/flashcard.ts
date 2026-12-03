/**
 * 闪卡数据层 —— 读写思源 3.9 的新闪卡接口（/api/flashcard/*）：
 *   queryCards 取卡与 FSRS 状态 → getRenderModel 找块引用 → getBlockDOM 取内容
 *   startSession / reviewCard 写回评分
 * 本地只记一份「复习流水」，用来画留存曲线与热力格（思源未开放历史接口）。
 */
import { stateOf } from "@/core/store"
import { post } from "@/core/util"

const API = "/api/flashcard"
/** 四档评分：思源新接口用名字，不用 1-4 */
export type Rating = "again" | "hard" | "good" | "easy"

export interface RiffCard {
  cardID: string
  sourceRevisionID: string
  deckID: string
  due: number
  state: string
  front: string
  back: string
}

interface FlashState {
  deckID: string
  history: Record<string, { easy: number; again: number }>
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

/** 卡包（思源叫复习集 reviewSet） */
export async function deckList(): Promise<{ id: string; name: string; count: number }[]> {
  const out = [{ id: "", name: "全部", count: 0 }]
  try {
    const res = await post<{ entities?: { entityID: string; payload?: { name?: string } }[] }>(`${API}/listEntities`, {
      entityType: "reviewSet",
      options: { limit: 50, offset: 0 },
    })
    for (const e of res?.entities || []) out.push({ id: e.entityID, name: e.payload?.name || "卡包", count: 0 })
  } catch {
    /* 没有复习集就只留「全部」 */
  }
  return out
}

/** 块 DOM → 纯文本；blank=true 时把 <mark> 挖空 */
function toText(html: string, blank: boolean) {
  const box = document.createElement("div")
  box.innerHTML = html
  /* 思源的高亮在 DOM 里是 <mark data-type="mark">，两种都当挖空 */
  box.querySelectorAll('mark, [data-type="mark"]').forEach((m) => {
    if (blank) m.textContent = "____"
  })
  return (box.textContent || "").replace(/\s+/g, " ").trim()
}

async function blockText(id: string) {
  try {
    const res = await post<{ dom?: string }>("/api/block/getBlockDOM", { id })
    return String(res?.dom || "")
  } catch {
    return ""
  }
}

interface RawCard {
  card: { id: string; sourceID: string }
  reviewState: { state: string; due: number; suspended: boolean; stateRevisionID: string }
  source?: { defaultPresetID?: string }
}

/** 取到期卡片（含正面/背面文本） */
export async function loadDue(deckID: string, limit = 12): Promise<RiffCard[]> {
  const res = await post<{ cards?: RawCard[] }>(`${API}/queryCards`, { limit: 200 })
  const now = Date.now()
  const due = (res?.cards || [])
    .filter((c) => !c.reviewState.suspended && c.reviewState.due <= now)
    .sort((a, b) => a.reviewState.due - b.reviewState.due)
    .slice(0, limit)
  const out: RiffCard[] = []
  for (const raw of due) {
    const model = await post<{ references?: { entityType: string; entityID: string }[] }>(`${API}/getRenderModel`, {
      cardID: raw.card.id,
    }).catch(() => null)
    const ref = model?.references?.find((r) => r.entityType === "block")
    const html = ref ? await blockText(ref.entityID) : ""
    out.push({
      cardID: raw.card.id,
      sourceRevisionID: raw.reviewState.stateRevisionID,
      deckID: deckID,
      due: raw.reviewState.due,
      state: raw.reviewState.state,
      front: toText(html, true) || "（空卡）",
      back: toText(html, false) || "（空卡）",
    })
  }
  return out
}

/* ── 复习会话：思源要求先开一次会话，再逐张 reviewCard ── */
const sessions = new Map<string, string>()

async function sessionOf(uid: string, cardIDs: string[]) {
  const hit = sessions.get(uid)
  if (hit) return hit
  const now = Date.now()
  const sessionID = crypto.randomUUID()
  await post(`${API}/startSession`, {
    operationID: crypto.randomUUID(),
    sessionID,
    reviewSetID: "",
    reviewSetIDs: [],
    cardIDs,
    query: null,
    reviewMode: "normal",
    seed: sessionID,
    now,
    newLimit: 200,
    reviewLimit: 200,
    includeSuspended: false,
  })
  sessions.set(uid, sessionID)
  return sessionID
}

/** 打分：写回思源（rating 用名字） */
export async function review(uid: string, card: RiffCard, rating: Rating, durationMS: number, queue: RiffCard[]) {
  const sessionID = await sessionOf(uid, queue.map((c) => c.cardID))
  await post(`${API}/reviewCard`, {
    operationID: crypto.randomUUID(),
    cardID: card.cardID,
    stateRevisionID: card.sourceRevisionID,
    rating,
    reviewedAt: Date.now(),
    durationMS: Math.max(0, Math.round(durationMS)),
    sessionID,
    reviewSetID: "",
    reviewMode: "normal",
    buryUntil: 0,
    answerResult: rating === "again" || rating === "hard" ? "wrong" : "correct",
  })
}

/** 本地流水（只喂图表） */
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

/** 留存曲线：按当前留存反推衰减系数，画到 14 天 */
export function retentionCurve(s: FlashState) {
  const days = Object.values(s.history)
  const total = days.reduce((n, d) => n + d.easy + d.again, 0)
  if (!total) return [] as { x: number; y: number }[]
  const easy = days.reduce((n, d) => n + d.easy, 0)
  const base = easy / total
  const S = Math.max(0.6, -1 / Math.log(Math.min(0.98, Math.max(0.35, base))))
  return Array.from({ length: 15 }, (_, t) => ({ x: t, y: Math.round(Math.exp(-t / S) * 100) }))
}

export function rateOf(s: FlashState, n = 7) {
  const days = recentDays(s, n)
  const all = days.reduce((k, d) => k + d.easy + d.again, 0)
  const easy = days.reduce((k, d) => k + d.easy, 0)
  return all ? Math.round((easy / all) * 100) : null
}
