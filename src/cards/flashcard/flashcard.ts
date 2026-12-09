/**
 * 闪卡数据层 —— 思源 3.9+ 新闪卡接口（/api/flashcard/*）单一真源
 *
 * 设计要点：
 *   1. 单次 queryCards(limit: 500) 同时产出全量 FSRS 统计 + 到期队列；
 *   2. 到期卡的正反面解析用 Promise.all 并行拉取，并按 rootID 缓存同文档子块，告别串行慢请求；
 *   3. 按 uid 维护响应式共享会话快照（desktop 卡片与 detail 弹窗共享同一份队列与统计，零重复请求、实时联动）。
 */
import { reactive } from "vue"
import { t } from "@/core/i18n"
import { setCaption, stateOf } from "@/core/store"
import { post } from "@/core/util"

const API = "/api/flashcard"
const EMPTY_TEXT = "（空卡）" // i18n-keep

export type Rating = "again" | "hard" | "good" | "easy"
export type CardStage = "new" | "learning" | "review" | "relearning"

export interface ClozeSegment {
  text: string
  blank?: boolean
}

export interface RiffCard {
  cardID: string
  blockID: string
  sourceRevisionID: string
  deckID: string
  due: number
  state: CardStage
  front: string
  back: string
  cloze?: ClozeSegment[]
}

export interface FlashStats {
  total: number
  dueNow: number
  suspended: number
  byState: Record<CardStage, number>
  mature: number
  avgStability: number | null
  avgDifficulty: number | null
  totalReps: number
  totalLapses: number
  reviewedTodayApi: number
  forecast: { key: string; label: string; count: number }[]
}

export interface FlashState {
  deckID: string
  history: Record<string, { easy: number; again: number }>
  goal: number
}

export interface FlashDeck {
  id: string
  name: string
}

export interface FlashRuntime {
  cards: RiffCard[]
  stats: FlashStats
  decks: FlashDeck[]
  loading: boolean
  loaded: boolean
  deckKey: string
}

const EMPTY_STATS: FlashStats = {
  total: 0,
  dueNow: 0,
  suspended: 0,
  byState: { new: 0, learning: 0, review: 0, relearning: 0 },
  mature: 0,
  avgStability: null,
  avgDifficulty: null,
  totalReps: 0,
  totalLapses: 0,
  reviewedTodayApi: 0,
  forecast: [],
}

export function flashOf(uid: string): FlashState {
  const state = stateOf<FlashState>(uid, { deckID: "", history: {}, goal: 20 })
  if (!state.history) state.history = {}
  if (!state.goal) state.goal = 20
  return state
}

/* 按 uid 共享的运行期响应式快照：桌面卡与详情弹窗共用同一份数据 */
const runtimes = new Map<string, FlashRuntime>()
const inflight = new Map<string, Promise<void>>()
const sessions = new Map<string, string>()

export function runtimeOf(uid: string): FlashRuntime {
  let rt = runtimes.get(uid)
  if (!rt) {
    rt = reactive<FlashRuntime>({
      cards: [],
      stats: { ...EMPTY_STATS, byState: { ...EMPTY_STATS.byState }, forecast: [] },
      decks: [],
      loading: true,
      loaded: false,
      deckKey: "",
    })
    runtimes.set(uid, rt)
  }
  return rt
}

const dateKeyOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

export const todayKey = () => dateKeyOf(new Date())

/** 卡包（思源复习集 reviewSet） */
async function deckList(): Promise<FlashDeck[]> {
  const out: FlashDeck[] = [{ id: "", name: t("card.flashcard.filter.all") }]
  try {
    const res = await post<{ entities?: { entityID: string; payload?: { name?: string } }[] }>(`${API}/listEntities`, {
      entityType: "reviewSet",
      options: { limit: 50, offset: 0 },
    })
    for (const e of res?.entities || []) {
      out.push({ id: e.entityID, name: e.payload?.name || e.entityID.slice(0, 8) })
    }
  } catch {
    /* 没有复习集就只留「全部」 */
  }
  return out
}

/* ── DOM 解析工具（清理装饰节点、保留列表/代码换行、提取挖空片段）── */
function cleanDom(html: string): HTMLElement {
  const box = document.createElement("div")
  box.innerHTML = html
  box.querySelectorAll(".protyle-attr, .protyle-action").forEach((n) => n.remove())
  return box
}

function domToText(el: Element, blank = false): string {
  const clone = el.cloneNode(true) as HTMLElement
  if (blank) {
    clone.querySelectorAll('mark, [data-type~="mark"]').forEach((m) => {
      m.textContent = "____"
    })
  }
  const items = clone.querySelectorAll('[data-type="NodeListItem"]')
  if (items.length) {
    return [...items]
      .map((li) => `• ${(li.textContent || "").replace(/\s+/g, " ").trim()}`)
      .filter((line) => line.length > 2)
      .join("\n")
  }
  if (clone.matches?.('[data-type="NodeCodeBlock"]') || clone.querySelector('[data-type="NodeCodeBlock"]')) {
    return (clone.textContent || "").replace(/\u200b/g, "").trim()
  }
  return (clone.textContent || "").replace(/\u200b/g, "").replace(/\s+/g, " ").trim()
}

function extractCloze(el: Element): ClozeSegment[] {
  const out: ClozeSegment[] = []
  const walk = (node: Node, inMark: boolean) => {
    if (node.nodeType === 3) {
      const text = (node.textContent || "").replace(/\u200b/g, "")
      if (!text) return
      const last = out[out.length - 1]
      if (last && !!last.blank === inMark) last.text += text
      else out.push(inMark ? { text, blank: true } : { text })
      return
    }
    if (node.nodeType !== 1) return
    const elem = node as Element
    const mark = inMark || elem.matches('mark, [data-type~="mark"]')
    for (const child of elem.childNodes) walk(child, mark)
  }
  walk(el, false)
  return out
    .map((s) => ({ ...s, text: s.text.replace(/\s+/g, " ") }))
    .filter((s) => s.text.trim().length > 0 || (!s.blank && s.text.length > 0))
}

async function blockDom(id: string) {
  try {
    const res = await post<{ dom?: string }>("/api/block/getBlockDOM", { id })
    return String(res?.dom || "")
  } catch {
    return ""
  }
}

async function headingChildrenDom(id: string) {
  try {
    const res = await post<string>("/api/block/getHeadingChildrenDOM", { id })
    return typeof res === "string" ? res : ""
  } catch {
    return ""
  }
}

async function nextAnswerSibling(
  blockID: string,
  rootID: string,
  flashBlockIDs: Set<string>,
  isQuestion: boolean,
  childCache: Map<string, Promise<{ id: string; type: string }[]>>,
) {
  if (!rootID) return ""
  try {
    let p = childCache.get(rootID)
    if (!p) {
      p = post<{ id: string; type: string }[]>("/api/block/getChildBlocks", { id: rootID })
        .then((res) => (Array.isArray(res) ? res : []))
        .catch(() => [])
      childCache.set(rootID, p)
    }
    const children = await p
    const idx = children.findIndex((c) => c.id === blockID)
    const next = idx >= 0 ? children[idx + 1] : undefined
    if (!next || flashBlockIDs.has(next.id)) return ""
    if (next.type !== "l" && next.type !== "b" && !isQuestion) return ""
    return await blockDom(next.id)
  } catch {
    return ""
  }
}

/** 统一 5 级正反面解析：多角色引用 → 挖空 → 标题下属 → 容器子块 → 问句/解答同级块 */
async function resolveCardSides(
  refs: { entityType: string; entityID: string; role?: string }[],
  fallbackBlockID: string,
  sourceRootID: string,
  flashBlockIDs: Set<string>,
  childCache: Map<string, Promise<{ id: string; type: string }[]>>,
): Promise<{ blockID: string; front: string; back: string; cloze?: ClozeSegment[] }> {
  const blockRefs = refs.filter((r) => r.entityType === "block" && r.entityID)
  const frontRef = blockRefs.find((r) => r.role === "front" || r.role === "question")
  const backRef = blockRefs.find((r) => r.role === "back" || r.role === "answer")

  if (frontRef && backRef && frontRef.entityID !== backRef.entityID) {
    const [fHtml, bHtml] = await Promise.all([blockDom(frontRef.entityID), blockDom(backRef.entityID)])
    const front = fHtml ? domToText(cleanDom(fHtml)) : ""
    const back = bHtml ? domToText(cleanDom(bHtml)) : ""
    return { blockID: frontRef.entityID, front: front || EMPTY_TEXT, back: back || front || EMPTY_TEXT }
  }

  const blockID = blockRefs[0]?.entityID || fallbackBlockID
  if (!blockID) return { blockID: "", front: EMPTY_TEXT, back: EMPTY_TEXT }

  const html = await blockDom(blockID)
  if (!html) return { blockID, front: EMPTY_TEXT, back: EMPTY_TEXT }

  const box = cleanDom(html)
  const root = box.firstElementChild || box
  const nodeType = root.getAttribute("data-type") || ""

  if (box.querySelector('mark, [data-type~="mark"]')) {
    return {
      blockID,
      front: domToText(box, true) || EMPTY_TEXT,
      back: domToText(box, false) || EMPTY_TEXT,
      cloze: extractCloze(box),
    }
  }

  if (nodeType === "NodeHeading") {
    const front = domToText(root)
    const childHtml = await headingChildrenDom(blockID)
    const back = childHtml ? domToText(cleanDom(childHtml)) : ""
    return { blockID, front: front || EMPTY_TEXT, back: back || front || EMPTY_TEXT }
  }

  if (nodeType === "NodeListItem" || nodeType === "NodeSuperBlock" || nodeType === "NodeBlockquote") {
    const kids = [...root.children].filter((el) => el.hasAttribute("data-node-id"))
    if (kids.length >= 2) {
      const front = domToText(kids[0])
      const back = kids.slice(1).map((k) => domToText(k)).filter(Boolean).join("\n")
      return { blockID, front: front || EMPTY_TEXT, back: back || front || EMPTY_TEXT }
    }
  }

  const front = domToText(box)
  const isQuestion = /[?？]\s*$/.test(front)
  let rootID = sourceRootID
  if (!rootID) {
    try {
      const info = await post<{ rootID?: string }>("/api/block/getBlockInfo", { id: blockID })
      rootID = info?.rootID || ""
    } catch {}
  }
  const sibHtml = await nextAnswerSibling(blockID, rootID, flashBlockIDs, isQuestion, childCache)
  const back = sibHtml ? domToText(cleanDom(sibHtml)) : ""

  return { blockID, front: front || EMPTY_TEXT, back: back || front || EMPTY_TEXT }
}

interface RawCard {
  card: { id: string; sourceID: string }
  reviewState: {
    state: string | number
    due: number
    suspended: boolean
    stateRevisionID: string
    stability?: number
    difficulty?: number
    reps?: number
    lapses?: number
    lastReview?: number
  }
  source?: { defaultPresetID?: string }
  sourceBlockID?: string
  sourceRootID?: string
}

function normalizeStage(raw: string | number | undefined): CardStage {
  if (raw === 1 || raw === "learning") return "learning"
  if (raw === 2 || raw === "review") return "review"
  if (raw === 3 || raw === "relearning") return "relearning"
  return "new"
}

function computeStats(all: RawCard[]): FlashStats {
  const now = Date.now()
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const dayStart = startOfToday.getTime()
  const DAY_MS = 86_400_000

  const byState: Record<CardStage, number> = { new: 0, learning: 0, review: 0, relearning: 0 }
  const buckets = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(dayStart + i * DAY_MS)
    return { key: dateKeyOf(d), label: i === 0 ? t("common.today") : `${d.getMonth() + 1}/${d.getDate()}`, count: 0 }
  })

  let dueNow = 0
  let suspended = 0
  let mature = 0
  let stabilitySum = 0
  let stabilityN = 0
  let difficultySum = 0
  let difficultyN = 0
  let totalReps = 0
  let totalLapses = 0
  let reviewedTodayApi = 0

  for (const item of all) {
    const rs = item.reviewState
    if (rs.suspended) { suspended += 1; continue }
    const stage = normalizeStage(rs.state)
    byState[stage] += 1

    if (typeof rs.stability === "number" && rs.stability > 0) {
      stabilitySum += rs.stability
      stabilityN += 1
      if (rs.stability >= 21) mature += 1
    } else if (stage === "review") {
      mature += 1
    }
    if (typeof rs.difficulty === "number" && rs.difficulty > 0) {
      difficultySum += rs.difficulty
      difficultyN += 1
    }
    if (typeof rs.reps === "number") totalReps += rs.reps
    if (typeof rs.lapses === "number") totalLapses += rs.lapses
    if (typeof rs.lastReview === "number" && rs.lastReview >= dayStart) reviewedTodayApi += 1

    const due = Number(rs.due) || 0
    if (due <= now) {
      dueNow += 1
      buckets[0].count += 1
    } else {
      const offset = Math.floor((due - dayStart) / DAY_MS)
      if (offset >= 0 && offset < 7) buckets[offset].count += 1
    }
  }

  return {
    total: all.length,
    dueNow,
    suspended,
    byState,
    mature,
    avgStability: stabilityN ? Math.round((stabilitySum / stabilityN) * 10) / 10 : null,
    avgDifficulty: difficultyN ? Math.round((difficultySum / difficultyN) * 10) / 10 : null,
    totalReps,
    totalLapses,
    reviewedTodayApi,
    forecast: buckets,
  }
}

/**
 * 统一加载（带并发去重）：一次 queryCards 同时更新 stats 与并行解析到期队列，
 * 桌面卡片与详情弹窗共享同一份 runtime，绝不重复拉取。
 */
export async function syncFlashRuntime(uid: string, opts: { force?: boolean; withDecks?: boolean; limit?: number } = {}) {
  const state = flashOf(uid)
  const rt = runtimeOf(uid)
  const deckID = state.deckID || ""
  const deckChanged = rt.deckKey !== deckID
  if (deckChanged) sessions.delete(uid)

  if (!opts.force && !deckChanged && rt.loaded) {
    if (opts.withDecks && !rt.decks.length) rt.decks = await deckList().catch(() => [])
    return
  }

  const existing = inflight.get(uid)
  if (existing && !opts.force && !deckChanged) return existing

  const task = (async () => {
    rt.loading = true
    try {
      const payload: Record<string, unknown> = { limit: 500 }
      if (deckID) payload.reviewSetID = deckID

      const [res, decks] = await Promise.all([
        post<{ cards?: RawCard[] }>(`${API}/queryCards`, payload),
        opts.withDecks || !rt.decks.length ? deckList().catch(() => rt.decks) : Promise.resolve(rt.decks),
      ])

      const all = res?.cards || []
      rt.stats = computeStats(all)
      rt.decks = decks
      rt.deckKey = deckID

      const flashBlockIDs = new Set(all.map((c) => c.sourceBlockID).filter((id): id is string => !!id))
      const childCache = new Map<string, Promise<{ id: string; type: string }[]>>()
      const now = Date.now()
      const due = all
        .filter((c) => !c.reviewState.suspended && c.reviewState.due <= now)
        .sort((a, b) => a.reviewState.due - b.reviewState.due)
        .slice(0, opts.limit ?? 16)

      /* 并行解析每张到期卡的正反面（比串行快 5~10 倍） */
      const resolved = await Promise.all(
        due.map(async (raw): Promise<RiffCard> => {
          const model = await post<{ references?: { entityType: string; entityID: string; role?: string }[] }>(`${API}/getRenderModel`, {
            cardID: raw.card.id,
          }).catch(() => null)
          const { blockID, front, back, cloze } = await resolveCardSides(
            model?.references || [],
            raw.sourceBlockID || "",
            raw.sourceRootID || "",
            flashBlockIDs,
            childCache,
          )
          return {
            cardID: raw.card.id,
            blockID,
            sourceRevisionID: raw.reviewState.stateRevisionID,
            deckID,
            due: raw.reviewState.due,
            state: normalizeStage(raw.reviewState.state),
            front,
            back,
            cloze,
          }
        }),
      )

      rt.cards = resolved
      rt.loaded = true
      setCaption(uid, t("card.flashcard.caption", { n: rt.cards.length }))
    } catch {
      rt.cards = []
    } finally {
      rt.loading = false
      inflight.delete(uid)
    }
  })()

  inflight.set(uid, task)
  return task
}

/* ── 复习会话与评分 ───────────────────────────────────── */
async function sessionOf(uid: string, cardIDs: string[], deckID: string) {
  const hit = sessions.get(uid)
  if (hit) return hit
  const sessionID = crypto.randomUUID()
  await post(`${API}/startSession`, {
    operationID: crypto.randomUUID(),
    sessionID,
    reviewSetID: deckID,
    reviewSetIDs: deckID ? [deckID] : [],
    cardIDs,
    query: null,
    reviewMode: "normal",
    seed: sessionID,
    now: Date.now(),
    newLimit: 200,
    reviewLimit: 200,
    includeSuspended: false,
  })
  sessions.set(uid, sessionID)
  return sessionID
}

/** 评分写回思源 + 乐观更新共享队列与统计 */
export async function submitReview(uid: string, card: RiffCard, rating: Rating, durationMS: number) {
  const state = flashOf(uid)
  const rt = runtimeOf(uid)
  const queueIDs = rt.cards.map((c) => c.cardID)

  /* 乐观更新：立刻移除当前卡、更新本地流水、待学数与标题，桌面与弹窗同步生效 */
  logReview(state, rating)
  rt.cards = rt.cards.filter((c) => c.cardID !== card.cardID)
  if (rt.stats.dueNow > 0) rt.stats.dueNow -= 1
  if (rt.stats.forecast[0] && rt.stats.forecast[0].count > 0) rt.stats.forecast[0].count -= 1
  rt.stats.totalReps += 1
  if (rating === "again") rt.stats.totalLapses += 1
  setCaption(uid, t("card.flashcard.caption", { n: rt.cards.length }))

  try {
    const sessionID = await sessionOf(uid, queueIDs, card.deckID)
    await post(`${API}/reviewCard`, {
      operationID: crypto.randomUUID(),
      cardID: card.cardID,
      stateRevisionID: card.sourceRevisionID,
      rating,
      reviewedAt: Date.now(),
      durationMS: Math.max(0, Math.round(durationMS)),
      sessionID,
      reviewSetID: card.deckID || "",
      reviewMode: "normal",
      buryUntil: 0,
      answerResult: rating === "again" || rating === "hard" ? "wrong" : "correct",
    })
  } catch {
    /* 网络/会话异常时不阻塞 UI */
  }
}

/** 本地流水（补全 10 周热力格与 7 日留存） */
function logReview(state: FlashState, rating: Rating) {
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
    const hit = s.history[dateKeyOf(d)]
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
    const key = dateKeyOf(d)
    const hit = s.history[key]
    out.push({ key, easy: hit?.easy ?? 0, again: hit?.again ?? 0 })
    d.setDate(d.getDate() + 1)
  }
  return out
}

/** 留存曲线：优先使用思源 FSRS 平均稳定度，否则按本地留存反推衰减系数 */
export function retentionCurve(s: FlashState, stability?: number | null) {
  if (typeof stability === "number" && stability > 0) {
    const S = Math.max(0.8, stability)
    return Array.from({ length: 15 }, (_, t) => ({ x: t, y: Math.round(Math.exp(-t / S) * 100) }))
  }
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
