import { reactive, ref, watch } from "vue"
import { habits, hydrateHabits } from "@/core/habits"
import { LunarDay } from "tyme4ts"
import { listFavs, removeFav, saveFav, wallpaperBg } from "@/core/image"
import { t } from "@/core/i18n"
import { MIGRATIONS, SCHEMA_VERSION } from "@/core/schema"
import { pad } from "@/core/util"

/* ════════════════════════════════════════════════════════════
 * 桌面状态与几何
 *
 * 几何的唯一规则：列数与单格只由「视口宽度」决定，绝不由内容反推。
 *   cols = round(视口宽 / 目标单格)
 *   unit = 视口宽 / cols          ← 精确值，整盘宽度恒等于视口宽
 *   width = cols × unit = 视口宽   ← 永远没有半格、没有黑边
 *
 * 卡片坐标 (x, y, w, h) 是唯一位置真源；拖动只改坐标，不改几何，
 * 因此不存在「拖动 → 列数变化 → 单格变化 → 再拖动」的反馈回路。
 * ════════════════════════════════════════════════════════════ */

interface StorageDriver {
  load: (key: string) => Promise<unknown>
  save: (key: string, value: unknown) => Promise<void>
}

const LS = {
  wallpaper: "wallpaper",
  desk: "desk",
  appearance: "appearance",
  weather: "weather",
  countdown: "countdown",
  cardState: "cardState",
  habits: "habits",
} as const

let driver: StorageDriver | null = null
let ready = false
let deskPaused = false
let deskDirty = false
const pending = new Map<string, number>()
const lastWritten = new Map<string, string>()

export function useStorage(d: StorageDriver | null) {
  driver = d
}

/** 拖拽/缩放期间暂停 desk 写盘，松手后一次性落盘，避免拖动过程中频繁 IO */
export function setDeskSavingPaused(paused: boolean) {
  deskPaused = paused
  if (!paused && deskDirty) {
    deskDirty = false
    save(LS.desk, deskSnapshot())
  }
}

async function read<T extends object>(key: string, fallback: T): Promise<T> {
  let saved: unknown
  try {
    saved = await driver?.load(key)
  } catch {
    saved = undefined
  }
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return fallback
  return { ...fallback, ...(saved as object) } as T
}

function save(key: string, value: unknown) {
  if (!driver || !ready) return
  if (key === LS.desk && deskPaused) {
    deskDirty = true
    return
  }
  const timer = pending.get(key)
  if (timer) window.clearTimeout(timer)
  pending.set(
    key,
    window.setTimeout(() => {
      pending.delete(key)
      const json = JSON.stringify(value)
      if (lastWritten.get(key) === json) return
      lastWritten.set(key, json)
      void driver?.save(key, JSON.parse(json))
    }, 150),
  )
}

const G = globalThis as unknown as Record<string, any>

/* ── 焦点日期（跨卡联动）──
 * 日历点了某天、日记翻到某天，都写这里；其它卡默认跟随，自己"钉住"时才各看各的。
 * 只存日期键（YYYY-MM-DD），不存 Date，避免时区/夏令时把它挪一天。 */
const todayOf = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const focus = reactive({ date: todayOf() })

export function setFocusDate(key: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) focus.date = key
}

/* ── 结构迁移：老字段 → 当前结构（`core/schema.ts` 定义每一步）──
 * 只用 driver 直接读写，绕过防抖与 ready 守卫；任何一步失败就停在当前版本，绝不留半截数据。 */
const SCHEMA_KEY = "schema"

async function migrateSchema() {
  if (!driver) return
  try {
    const meta = (await driver.load(SCHEMA_KEY)) as { version?: number } | undefined
    let version = Number(meta?.version) || 0
    if (version >= SCHEMA_VERSION) return
    for (const step of MIGRATIONS) {
      if (step.to <= version) continue
      await step.run(
        (key) => driver!.load(key),
        (key, value) => driver!.save(key, value),
      )
      version = step.to
    }
    await driver.save(SCHEMA_KEY, { version })
  } catch (e) {
    /* 迁移失败不阻塞启动：卡片照旧用旧值跑，日志里留下版本与原因 */
    console.warn("[siyuan-sipage] 结构迁移未完成，已保留旧数据", e)
  }
}

/* ── 壁纸 ─────────────────────────────────────────────── */
interface WallpaperState {
  /** theme = 跟随思源主题色；siyuan = 思源 assets 里的图 */
  type: "cover" | "solid" | "url" | "theme" | "siyuan"
  value: string
  source?: "cover" | "bing" | "picsum" | "gitee" | "random"
  resolved?: string
  blur: number
  mask: number
  /** tab = 只在思页标签页里铺；app = 连思源的四个栏、顶栏、状态栏一起覆盖 */
  scope?: "tab" | "app"
}

const DEFAULT_WALLPAPER: WallpaperState = {
  scope: "tab",
  type: "cover",
  value: "/appearance/covers/cover_001.webp",
  source: "cover",
  blur: 0,
  mask: 0.18,
}

export const wallpaper: WallpaperState = (G.__sipageWallpaper ||= reactive<WallpaperState>({ ...DEFAULT_WALLPAPER }))

/** 切换图片或来源时原子替换身份与运行时图像，显示参数保持不变。 */
export function setWallpaper(type: WallpaperState["type"], value = "", source?: WallpaperState["source"], resolved?: string) {
  Object.assign(wallpaper, { type, value, source, resolved })
}

/* ── 收藏 ──────────────────────────────────────────────── */
/**
 * 一条收藏就是公开文件夹里的一个文件名 —— 地址由 favUrl(name) 推出，
 * 所以这里只存名字，磁盘就是索引本身，没有第二份数据。
 */
export const favorites: string[] = (G.__sipageFavorites ||= reactive<string[]>([]))

export const isFav = (name: string) => favorites.includes(name)

/** 收藏一张图：同名覆盖同一张，成功后就地前插（磁盘已是最新，无需回读） */
export async function addFavorite(value: string): Promise<string> {
  const name = await saveFav(value)
  const at = favorites.indexOf(name)
  if (at >= 0) favorites.splice(at, 1)
  favorites.unshift(name)
  return name
}

/** 磁盘删除成功后更新镜像，失败时保留收藏。 */
export async function dropFavorite(name: string): Promise<void> {
  await removeFav(name)
  const at = favorites.indexOf(name)
  if (at >= 0) favorites.splice(at, 1)
}

/** 收藏当前桌面壁纸；主题/纯色没有图片可存，直接返回 false */
export async function favoriteWallpaper(): Promise<boolean> {
  const { type, value } = wallpaper
  if (type === "theme" || type === "solid") return false
  await addFavorite(value)
  return true
}

/* ── 外观 ─────────────────────────────────────────────── */
/** 材质风格：液态玻璃（默认）/ 思源原生 / Material 3 */
export type DeskStyle = "liquid" | "native" | "md3"

interface Appearance {
  /** 目标单格宽度（真实单格 = 视口宽 / 列数，被钳制在 [CELL_MIN, CELL_MAX]） */
  cell: number
  radius: number
  blur: number
  opacity: number
  shadow: number
  lift: number
  paneOpacity: number
  /** 卡片下方显示标题（卡片名 / 日期 / 视图名…）；关掉后卡片占满整格 */
  cardCaptions: boolean
  /** 材质风格：整套材质令牌在 index.css 里按 data-desk-style 覆盖 */
  style: DeskStyle
  /* 动效 */
  motion: boolean
  motionDur: number      /* 入场时长 ms */
  motionStagger: number  /* 逐块阶梯 ms */
  motionChar: number     /* 逐字间隔 ms */
}

export const DEFAULT_APPEARANCE: Appearance = {
  cardCaptions: true,
  cell: 27,
  radius: 18,
  blur: 18,
  opacity: 0.62,
  shadow: 0.34,
  lift: 2,
  paneOpacity: 0.8,
  style: "liquid",
  motion: true,
  motionDur: 620,
  motionStagger: 40,
  motionChar: 30,
}

export const appearance: Appearance = (G.__sipageAppearance ||= reactive<Appearance>({ ...DEFAULT_APPEARANCE }))

/** 设置是唯一来源；桌面、卡片、预览与 Teleport 弹层消费同一套 CSS 变量。 */
/* 壁纸覆盖整个思源：挂一个类 + 三个变量，图直接铺在 body 上（不加任何额外图层） */
export function applyAppWallpaper() {
  const root = document.documentElement
  const on = wallpaper.scope === "app" && wallpaper.type !== "theme"
  root.classList.toggle("sipage-wall", on)
  if (!on) return
  const bg = wallpaperBg(wallpaper)
  const style = root.style
  style.setProperty("--sipage-wall-image", bg.backgroundImage || "none")
  style.setProperty("--sipage-wall-color", wallpaper.type === "solid" ? wallpaper.value : "transparent")
  style.setProperty("--sipage-wall-mask", String(wallpaper.mask ?? 0))
}

function applyAppearanceVars() {
  const style = document.documentElement.style
  const vars = {
    "--desk-r-card": `${appearance.radius}px`,
    "--desk-blur-regular": `${appearance.blur}px`,
    "--desk-card-opacity": String(appearance.opacity),
    "--desk-card-shadow": String(appearance.shadow),
    "--desk-lift": `${-appearance.lift}px`,
    "--desk-pane-opacity": String(appearance.paneOpacity),
    "--desk-enter-dur": appearance.motion ? `${appearance.motionDur}ms` : "0ms",
    "--desk-char-step": appearance.motion ? `${appearance.motionChar}ms` : "0ms",
    "--desk-seq-step": appearance.motion ? `${appearance.motionStagger}ms` : "0ms",
  }
  for (const [name, value] of Object.entries(vars)) style.setProperty(name, value)
  /* 风格挂在 body 上：Teleport 出去的弹层也一起换材质；同时给 ui 层一个初值，
     控件据此决定用自己的 DOM 还是思源的 b3-* 组件（ui 不能依赖 core） */
  document.body.dataset.deskStyle = appearance.style
  ;(G as Record<string, unknown>).__sipageStyle = appearance.style
  applyAppWallpaper()
}

export function resetAppearance() {
  Object.assign(appearance, DEFAULT_APPEARANCE)
}

/* ── 卡片下方的标题文本 ──
 * 卡片把自己的"标题行"（日期 / 视图名 / 目标文档…）写进这里，由桌面统一显示在卡片下方，
 * 卡片内部就不用再占一行。没写的卡片回落到 registry 里的名字。 */
export const captions = reactive<Record<string, string>>({})

export function setCaption(uid: string, text: string) {
  captions[uid] = text
}

/* ── 卡片实例状态（每张卡一份）────────────────────────────
 * 同一张卡可以放多张，各有各的数据：状态按实例 uid 存，卡组件与详情弹窗拿 uid 取自己那一份。
 * 新实例第一次取用时用 defaults 建一份；之后这份状态就归这个实例自己。
 */
interface CardStateBox {
  data: Record<string, Record<string, unknown>>
}

const cardStates: CardStateBox = (G.__sipageCardStates ||= reactive<CardStateBox>({ data: {} }))

/** 取某个实例的状态：缺字段补默认值，已有值一概不动 */
export function stateOf<T extends object>(uid: string, defaults: T): T {
  const bag = (cardStates.data[uid] ||= {})
  for (const [key, value] of Object.entries(defaults)) {
    if (!(key in bag)) bag[key] = structuredClone(value)
  }
  /* 从 reactive 父对象上再取一次：拿到的是 Proxy，组件里的读写才有响应 */
  return cardStates.data[uid] as T
}

/** 卡片请求打开自己的详情（卡片不能开弹层，交给 DeskShell 执行） */
export const detailRequest = ref<{ cardId: string; patch?: Record<string, unknown>; at: number } | null>(null)

/** 卡片请求打开某张卡的详情，可带一小份实例状态（如「哪一天」「哪一组」） */
export function requestDetail(cardId: string, patch?: Record<string, unknown>) {
  /* at 让同一张卡连点也能触发一次新的请求 */
  detailRequest.value = { cardId, patch, at: Date.now() }
}
/** 卡片从桌面移除时连带清掉它的状态，避免越攒越多 */
function dropState(uid: string) {
  delete cardStates.data[uid]
}

/* ── 桌面 ─────────────────────────────────────────────── */
interface CardInstance {
  uid: string
  cardId: string
  /** 占格数（列 × 行） */
  w: number
  h: number
  /** 自定义名称：空 = 用卡片默认名（同一张卡放多张时可以分别命名） */
  label?: string
  /** 格坐标（左上角） */
  x: number
  y: number
  /** true = 位置由布局自动决定（时钟居中 / 工具组最右）；用户拖动后置 false */
  auto?: boolean
}

interface DeskState {
  cards: CardInstance[]
  /** 已经"认领"过的卡片 id：新版本新增的卡会自动补一张，用户删过的不会再回来 */
  known?: string[]
  /** 最近一次列数（添加卡片时用它跑一遍一键整理） */
  cols?: number
}

/** 单格宽度区间：只有这个范围参与列数计算 */
export const CELL_MIN = 24
export const CELL_MAX = 36
const DEFAULT_CELL = 27
export const PANEL_CLOCK = "@clock"
export const PANEL_TOOLS = "@tools"

export const desk: DeskState = (G.__sipageDesk ||= reactive<DeskState>({ cards: [] }))

/* 新卡兜底尺寸（8×6 黄金比例，与整行 h=6 模数对齐） */
const ADD_W = 8
const ADD_H = 6

let seq = 0

/** 同一张卡可以重复添加：每次生成独立 uid，互不影响 */
/** 往桌面插一张卡（唯一实现）：先落左上角，再交给 flowDesk 找空位 */
function pushCard(cardId: string, w = ADD_W, h = ADD_H) {
  desk.cards.push({ uid: `${cardId}-${Date.now().toString(36)}-${(seq++).toString(36)}`, cardId, w, h, x: 0, y: 0 })
}

/** 持久化快照：只落盘 cards 与 known，排除纯运行期的 cols 避免视口变化触发无谓写盘 */
const deskSnapshot = () => ({ cards: desk.cards, known: desk.known })

/** 运行期当前列数（不落盘） */
let runtimeCols = 0
export function setRuntimeCols(cols: number) {
  if (cols > 0) runtimeCols = cols
}

export function addToDesk(cardId: string, dims?: { w: number; h: number }) {
  addBatchToDesk([{ cardId, dims }])
}

/** 批量添加多张卡片，按视觉顺序只执行一次自动整理 */
export function addBatchToDesk(items: ReadonlyArray<{ cardId: string; dims?: { w: number; h: number } }>): number {
  if (!items.length) return 0
  const uids = items.map((item) => {
    pushCard(item.cardId, item.dims?.w ?? ADD_W, item.dims?.h ?? ADD_H)
    return desk.cards[desk.cards.length - 1].uid
  })
  flowDesk(runtimeCols || desk.cols || 24, uids)
  return uids.length
}

/** 清空桌面所有普通卡片（保留顶部时钟与工具组） */
export function clearDeskCards(): number {
  const uids = desk.cards.filter((c) => !c.cardId.startsWith("@")).map((c) => c.uid)
  for (const uid of uids) removeFromDesk(uid)
  return uids.length
}

/**
 * 新版本里新增的卡片：自动补一张到桌面。
 * 用 `known` 记住"认领过"的卡——用户删掉的不会再回来，只有真正新加的才会出现。
 */
export function adoptNewCards(ids: readonly string[]) {
  /* 全新安装：默认桌面已经摆好，整份标记为「认领」即可，不额外补卡 */
  if (!desk.known && seededNow) {
    desk.known = [...ids]
    return
  }
  const known = new Set(desk.known ?? [])
  let added = false
  const fresh: CardInstance[] = []
  for (const id of ids) {
    if (known.has(id)) continue
    known.add(id)
    added = true
    if (desk.cards.some((c) => c.cardId === id)) continue
    pushCard(id)
    fresh.push(desk.cards[desk.cards.length - 1])
  }
  if (added) desk.known = [...known]
  if (!fresh.length) return
  /* 只摆新来的那几张，已摆好的位置一律不动 */
  const cols = runtimeCols || desk.cols || 24
  const clock = desk.cards.find((c) => c.cardId === PANEL_CLOCK)
  const top = (clock ? clock.y + clock.h : 0) + 1
  const freshSet = new Set(fresh.map((c) => c.uid))
  const placed: DeskRect[] = desk.cards
    .filter((c) => !c.cardId.startsWith("@") && !freshSet.has(c.uid) && c.x >= 0 && c.y >= 0)
    .map((c) => ({ x: c.x, y: c.y, w: c.w, h: c.h }))
  for (const card of fresh) {
    const slot = findFreeSlot(placed, cols, top, card.w, card.h)
    card.x = slot.x
    card.y = slot.y
    placed.push(slot)
  }
}

/** 某张卡当前在桌面上有几个实例 */
export function countOnDesk(cardId: string) {
  return desk.cards.reduce((n, c) => (c.cardId === cardId ? n + 1 : n), 0)
}

/** 同一张卡允许重复添加，所以按 uid 单独移除 */
export function removeFromDesk(uid: string) {
  const i = desk.cards.findIndex((c) => c.uid === uid)
  if (i >= 0) desk.cards.splice(i, 1)
  dropState(uid)
  delete captions[uid]
}

/** 改卡片名称（只改这一张实例） */
export function renameCard(uid: string, label: string) {
  const card = desk.cards.find((c) => c.uid === uid)
  if (card) card.label = label.trim().slice(0, 24)
}

/** 改尺寸（格）：按卡片自身上限钳制，不做任何避让（自由摆放） */
export function setDeskDims(uid: string, w: number, h: number, maxW = 20, maxH = 20) {
  const card = desk.cards.find((c) => c.uid === uid)
  if (!card) return
  card.w = Math.max(1, Math.min(maxW, Math.round(w)))
  card.h = Math.max(1, Math.min(maxH, Math.round(h)))
}

export function resetDesk() {
  desk.cards = []
}

/* ── 几何：纯函数，输入只有「卡片 + 视口宽 + 目标单格」 ── */
export interface DeskRect {
  x: number
  y: number
  w: number
  h: number
}

interface DeskGrid {
  cols: number
  rows: number
  unit: number
  width: number
  height: number
}

/** 仅由视口宽与目标单格算列数与单格像素（O(1) 纯函数） */
export function computeCols(viewport: number, cell = DEFAULT_CELL): { cols: number; unit: number } {
  const target = Math.min(CELL_MAX, Math.max(CELL_MIN, cell))
  const cols = viewport > 0 ? Math.max(1, Math.round(viewport / target)) : 1
  const unit = viewport > 0 ? viewport / cols : target
  return { cols, unit }
}

const rectsOverlap = (x: number, y: number, w: number, h: number, o: DeskRect) =>
  x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h

/**
 * 唯一二维无碰撞寻位引擎（projectDeskLayout / placeNewCards / flowDesk 共用）：
 *   - 卡片四周留 1 格呼吸间距，绝不重叠；
 *   - 窄视口（w >= cols）安全钳制到 x = 0，并设置行上限，绝不死循环。
 */
function findFreeSlot(placed: readonly DeskRect[], cols: number, top: number, rawW: number, h: number, fromX = 0): DeskRect {
  const w = Math.max(1, Math.min(rawW, Math.max(1, cols)))
  const padSide = cols - w >= 2 ? 1 : 0
  const startX = padSide
  const endX = Math.max(startX, cols - w - padSide)
  const isFree = (x: number, y: number) => !placed.some((p) => rectsOverlap(x - 1, y - 1, w + 2, h + 2, p))

  for (let y = Math.max(0, top); y < top + 500; y++) {
    const x0 = y === top ? Math.max(startX, fromX) : startX
    for (let x = x0; x <= endX; x++) {
      if (isFree(x, y)) return { x, y, w, h }
    }
  }
  const bottom = placed.reduce((m, p) => Math.max(m, p.y + p.h), top)
  return { x: startX, y: bottom + 1, w, h }
}

/**
 * 视口无碰撞投影（纯函数，不修改持久坐标 desk.cards）：
 *   - 界内卡片 100% 原样保留用户手动坐标；
 *   - 视口变窄（如打开侧边栏）导致越界的卡片，仅在视图层无碰撞折行到下方空位；
 *   - 视口恢复（关闭侧边栏）时自动 100% 精准还原，绝不覆盖坐标、绝不重叠。
 */
export function projectDeskLayout(cards: readonly CardInstance[], cols: number): Map<string, DeskRect> {
  const out = new Map<string, DeskRect>()
  if (cols <= 0) {
    for (const c of cards) out.set(c.uid, { x: c.x, y: c.y, w: c.w, h: c.h })
    return out
  }

  let clockBottom = 0
  for (const c of cards) {
    if (!c.cardId.startsWith("@")) continue
    const x = c.auto
      ? c.cardId === PANEL_CLOCK
        ? Math.max(0, Math.floor((cols - c.w) / 2))
        : Math.max(0, cols - c.w - 1)
      : Math.max(0, Math.min(c.x, Math.max(0, cols - c.w)))
    const y = c.auto ? 1 : Math.max(0, c.y)
    out.set(c.uid, { x, y, w: c.w, h: c.h })
    if (c.cardId === PANEL_CLOCK) clockBottom = y + c.h
  }

  const placed: DeskRect[] = []
  const overflow: CardInstance[] = []
  for (const c of cards) {
    if (c.cardId.startsWith("@")) continue
    if (c.x >= 0 && c.x + c.w <= cols) {
      const rect = { x: c.x, y: Math.max(0, c.y), w: c.w, h: c.h }
      out.set(c.uid, rect)
      placed.push(rect)
    } else {
      overflow.push(c)
    }
  }

  if (!overflow.length) return out

  /* 越界卡片按原顺序（先上后下、先左后右）无碰撞折行到下方空位 */
  overflow.sort((a, b) => a.y - b.y || a.x - b.x)
  const top = clockBottom + 1
  for (const c of overflow) {
    const slot = findFreeSlot(placed, cols, top, c.w, c.h)
    out.set(c.uid, slot)
    placed.push(slot)
  }

  return out
}

export function computeGrid(cards: CardInstance[], viewport: number, cell = DEFAULT_CELL, projected?: Map<string, DeskRect>): DeskGrid {
  const { cols, unit } = computeCols(viewport, cell)
  const rows = cards.reduce((m, c) => {
    const r = projected?.get(c.uid) ?? c
    return Math.max(m, r.y + r.h)
  }, 1)
  return { cols, rows, unit, width: viewport, height: rows * unit }
}

/* ── 默认桌面 ─────────────────────────────────────────── */

/** 默认版式：用户调好的布局（坐标为细分后格子），面板位置自动 */
const SEED: [string, number, number, number, number][] = [
  ["clock", 6, 6, 11, 20],
  ["calendar", 8, 4, 2, 6],
  ["english", 8, 6, 18, 20],
  ["yiyan", 10, 6, 13, 6],
  ["shici", 8, 6, 31, 6],
  ["weather", 8, 4, 27, 20],
  ["countdown", 7, 6, 9, 13],
  ["heatmap", 8, 6, 40, 6],
  ["pomodoro", 6, 6, 35, 13],
  ["memo", 8, 6, 26, 13],
  ["docstats", 6, 6, 2, 13],
  ["quickopen", 8, 6, 2, 20],
  ["recent", 6, 6, 42, 13],
  ["shortcut", 6, 6, 24, 6],
  ["block", 8, 6, 17, 13],
]

/** 是否刚刚才种下默认桌面（全新安装）：这种情况下不额外补卡 */
let seededNow = false

/** 没设置地点时给一个默认城市（北京），避免天气卡永远"加载中" */
/** 没设置地点时给一个默认城市（北京），避免天气卡永远"加载中" */
function seedWeather() {
  if (weather.locations.length) return
  const place = { id: placeId(39.9042, 116.4074), name: "北京", lat: 39.9042, lon: 116.4074, admin: "" }
  weather.locations = [place]
  weather.activeId = place.id
}

function seedDefaultDesk() {
  if (desk.cards.length) return
  seededNow = true
  desk.cards = [
    { uid: "panel-clock", cardId: PANEL_CLOCK, w: 12, h: 4, x: 0, y: 0, auto: true },
    { uid: "panel-tools", cardId: PANEL_TOOLS, w: 2, h: 2, x: 0, y: 0, auto: true },
    ...SEED.map(([cardId, w, h, x, y]) => ({ uid: `${cardId}-seed`, cardId, w, h, x, y })),
  ]
}

/** 按当前列数摆放「自动」面板：时钟居中、工具组最右（幂等，随时可调） */
/**
 * 一键整理 / 添加卡片自动整理（严格按顺序流式排布）：
 *   - 既有卡片按视觉阅读顺序（先上后下、同行先左后右）保持相对次序，不按面积乱排；
 *   - 传入 `tailUids` 时，对应新卡固定排在末尾；
 *   - 游标单调推进（优先接在前一张右侧，放不下则换到下一可用行），不回头乱插前面小缝；
 *   - 卡片四周留 1 格呼吸间距、左右留 1 格边距，绝不重叠。
 */
export function flowDesk(cols: number, tailUids: readonly string[] = []) {
  if (cols <= 0) return
  alignPanels(cols, true)
  const tailSet = new Set(tailUids)
  const existing = desk.cards
    .filter((c) => !c.cardId.startsWith("@") && !tailSet.has(c.uid))
    .sort((a, b) => a.y - b.y || a.x - b.x)
  const tails = desk.cards.filter((c) => !c.cardId.startsWith("@") && tailSet.has(c.uid))
  const ordered = [...existing, ...tails]
  if (!ordered.length) return

  const clock = desk.cards.find((c) => c.cardId === PANEL_CLOCK)
  const top = (clock ? clock.y + clock.h : 0) + 1
  const placed: DeskRect[] = []
  let cursorY = top
  let cursorX = 1

  for (const card of ordered) {
    const slot = findFreeSlot(placed, cols, cursorY, card.w, card.h, cursorX)
    card.x = slot.x
    card.y = slot.y
    placed.push(slot)
    cursorY = slot.y
    cursorX = slot.x + slot.w + 1
  }
}

function alignPanels(cols: number, force = false) {
  if (cols <= 0) return
  for (const c of desk.cards) {
    if (!c.auto && !force) continue
    /* 顶部留 1 格；时钟居中，工具组贴右（右侧留 1 格） */
    if (c.cardId === PANEL_CLOCK) c.x = Math.max(0, Math.floor((cols - c.w) / 2))
    else c.x = Math.max(0, cols - c.w - 1)
    c.y = 1
  }
}

/* ── 倒数日 ───────────────────────────────────────────── */
export type CountdownCategory = "anniversary" | "holiday" | "life" | "work" | "goal" | "other"

export interface CountdownEvent {
  id: string
  title: string
  date: string
  category: CountdownCategory
  repeat: "none" | "year"
  lunar: boolean
  pinned: boolean
}

interface CountdownState {
  events: CountdownEvent[]
  seeded: boolean
}

export const countdown: CountdownState = (G.__sipageCountdown ||= reactive<CountdownState>({ events: [], seeded: false }))

/** 新增事件：id 由 store 生成，调用方只给内容 */
let countdownSeq = 0

export function addCountdownEvent(event: Omit<CountdownEvent, "id">) {
  /* 同一毫秒批量创建（例如首次种示例）也不能撞 id，所以带自增序号 */
  const created = { ...event, id: `cd-${Date.now().toString(36)}-${(countdownSeq++).toString(36)}` } as CountdownEvent
  countdown.events.push(created)
  return created.id
}

/** 局部更新：只改传进来的字段 */
export function updateCountdownEvent(id: string, patch: Partial<CountdownEvent>) {
  const hit = countdown.events.find((e) => e.id === id)
  if (hit) Object.assign(hit, patch)
}

export function removeCountdownEvent(id: string) {
  const i = countdown.events.findIndex((e) => e.id === id)
  if (i >= 0) countdown.events.splice(i, 1)
}

/**
 * 内置示例倒数日：首次启动种 4 条，让空白面板有东西可看。
 * 公历用「今年没过就今年」，农历用 tyme4ts 的 LunarDay 推下一次。
 */
function seedCountdown() {
  if (countdown.seeded || countdown.events.length) return
  const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const today = key(new Date())

  /** 公历固定日：今年过了就明年 */
  const nextSolar = (month: number, day: number) => {
    const y = new Date().getFullYear()
    const thisYear = `${y}-${pad(month)}-${pad(day)}`
    return thisYear >= today ? thisYear : `${y + 1}-${pad(month)}-${pad(day)}`
  }

  /** 农历固定日：往后找最近的匹配（多试两年兜住腊月跨年） */
  const nextLunar = (month: number, day: number) => {
    const y = new Date().getFullYear()
    const hits: string[] = []
    for (const yy of [y, y + 1, y + 2]) {
      const solar = LunarDay.fromYmd(yy, month, day).getSolarDay()
      hits.push(`${solar.getYear()}-${pad(solar.getMonth())}-${pad(solar.getDay())}`)
    }
    return hits.filter((k) => k >= today).sort()[0] ?? hits[0]
  }

  const samples: Omit<CountdownEvent, "id">[] = [
    { title: t("core.countdown.seedNewYear"), date: nextSolar(1, 1), category: "holiday", repeat: "year", lunar: false, pinned: false },
    { title: t("core.countdown.seedSpringFestival"), date: nextLunar(1, 1), category: "holiday", repeat: "year", lunar: true, pinned: false },
    { title: t("core.countdown.seedMidAutumn"), date: nextLunar(8, 15), category: "holiday", repeat: "year", lunar: true, pinned: false },
    { title: t("core.countdown.seedAnniversary"), date: key(new Date(Date.now() + 100 * 86_400_000)), category: "anniversary", repeat: "none", lunar: false, pinned: false },
  ]
  for (const item of samples) addCountdownEvent(item)
}

/* ── 天气 ─────────────────────────────────────────────── */
export interface WeatherPlace {
  id: string
  name: string
  lat: number
  lon: number
  /** 行政区划（省 / 市 / 区县），县级定位靠它区分同名地点 */
  admin?: string
  /** 国内区县的 AREAID（中国天气网），有它就优先走国内源 */
  code?: string
}

interface WeatherState {
  locations: WeatherPlace[]
  activeId: string
}

export const placeId = (lat: number, lon: number) => `${lat.toFixed(2)},${lon.toFixed(2)}`

export const weather: WeatherState = (G.__sipageWeather ||= reactive<WeatherState>({ locations: [], activeId: "" }))

export function addWeatherPlace(place: WeatherPlace) {
  if (!weather.locations.some((p) => p.id === place.id)) weather.locations.push(place)
  weather.activeId = place.id
}

export function removeWeatherPlace(id: string) {
  const i = weather.locations.findIndex((p) => p.id === id)
  if (i >= 0) weather.locations.splice(i, 1)
  if (weather.activeId === id) weather.activeId = weather.locations[0]?.id || ""
}

/** 置顶：把该地点挪到列表第一位 */
export function pinWeatherPlace(id: string) {
  const i = weather.locations.findIndex((p) => p.id === id)
  if (i > 0) weather.locations.unshift(weather.locations.splice(i, 1)[0])
}

export function selectWeatherPlace(id: string) {
  weather.activeId = id
}

/* ═══ 存储层（唯一入口）════════════════════════════════════
 * 用户状态 → 思源 petal（plugin.loadData/saveData），桌面 / 外观 / 壁纸 / 领域数据 / 各卡状态都在这里
 * 派生缓存 → `core/cache`（可丢可重建，只给天气这类响应加速）
 */

/* ── 卡片自己的状态：与桌面 / 外观走同一套 petal 存储 ──
 * 模块加载时建 reactive 对象并挂上自己的写盘 watcher，bootStore 里一次性灌入已保存的值。
 */
const boxes = new Map<string, { state: object; defaults: object }>()

export function persisted<T extends object>(key: string, defaults: T): T {
  const state = reactive({ ...defaults }) as T
  boxes.set(key, { state, defaults })
  /* 每个 key 自己盯自己：store 先于各模块加载，集中在这里注册才不会漏掉后建的盒子 */
  watch(state, () => save(key, state), { deep: true })
  return state
}

/* ── 启动 ── */
export async function bootStore(cardIds: readonly string[] = []) {
  if (G.__sipageBooted) return
  G.__sipageBooted = true
  await migrateSchema()
  const [w, d, a, wx, cd, cs] = await Promise.all([
    read(LS.wallpaper, DEFAULT_WALLPAPER),
    read<DeskState>(LS.desk, { cards: [] }),
    read(LS.appearance, DEFAULT_APPEARANCE),
    read<WeatherState>(LS.weather, { locations: [], activeId: "" }),
    read<CountdownState>(LS.countdown, { events: [], seeded: false }),
    read<CardStateBox>(LS.cardState, { data: {} }),
  ])
  Object.assign(wallpaper, w)
  Object.assign(appearance, a)
  /* 单格只允许落在细网格区间内，越界值直接归位到默认 */
  appearance.cell = Math.min(CELL_MAX, Math.max(CELL_MIN, appearance.cell || DEFAULT_CELL))
  desk.cards = Array.isArray(d.cards) ? d.cards : []
  /* known（认领过的卡）与 cols（最近列数）也要跟着恢复：漏了它们会重复补卡 / 摆放丢参考 */
  desk.known = Array.isArray(d.known) ? d.known : undefined
  desk.cols = typeof d.cols === "number" ? d.cols : undefined
  weather.locations = Array.isArray(wx.locations) ? wx.locations : []
  seedWeather()
  weather.activeId = wx.activeId || weather.locations[0]?.id || ""
  countdown.events = Array.isArray(cd.events) ? cd.events : []
  cardStates.data = cs?.data && typeof cs.data === "object" ? cs.data : {}
  const savedHabits = await read<Record<string, unknown>>(LS.habits, {})
  const legacyHabits = Object.values(cardStates.data).find((box) => box && Array.isArray((box as { habits?: unknown }).habits))
  hydrateHabits(
    savedHabits as never,
    legacyHabits ? ({ list: (legacyHabits as { habits: never[] }).habits, activeId: "" } as never) : undefined,
  )
  /* 卡片自己的状态（日程、番茄钟、统计缓存）：同一个 driver、同一个前缀，和桌面一起存 */
  await Promise.all([...boxes].map(async ([key, box]) => {
    Object.assign(box.state, await read(key, box.defaults as Record<string, unknown>))
  }))
  /* 收藏没有第二份状态：公开文件夹里有什么，收藏就是什么。
     新装的工作区里这个目录还不存在（readDir 会返回 404），收藏就是空的——
     绝不能因为"还没有收藏目录"就让整个 bootStore 抛错（那会把插件卡在加载阶段）。 */
  try {
    favorites.splice(0, favorites.length, ...(await listFavs()))
  } catch {
    favorites.splice(0, favorites.length)
  }
  seedCountdown()
  countdown.seeded = true
  seedDefaultDesk()
  /* 新版本新增的卡片自动补到桌面（用户删掉过的不会再回来） */
  if (cardIds.length) adoptNewCards(cardIds)
  ready = true
}

/* ── 保存：哪块状态变了就只写它自己那一个文件 ──
 * 一次改动只落一个 petal 文件，别把七份状态整盘重写一遍。
 * wallpaper 只写 value（地址），resolved 是运行时下载的 data URL，几百 KB，
 * 写进存储既慢又会撑爆配额，所以永远不落盘，重启后按 value 重新取。 */
const PERSISTED: [object, string, () => unknown][] = [
  [
    wallpaper,
    LS.wallpaper,
    () => {
      const { type, value, source, blur, mask, scope } = wallpaper
      return { type, value, source, blur, mask, scope }
    },
  ],
  [desk, LS.desk, deskSnapshot],
  [appearance, LS.appearance, () => appearance],
  [weather, LS.weather, () => weather],
  [countdown, LS.countdown, () => countdown],
  [habits, LS.habits, () => habits],
  [cardStates, LS.cardState, () => cardStates],
]

for (const [source, key, snapshot] of PERSISTED) watch(source, () => save(key, snapshot()), { deep: true })
watch([appearance, wallpaper], applyAppearanceVars, { deep: true, immediate: true })
