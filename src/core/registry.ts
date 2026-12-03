/**
 * 卡片注册表 —— 唯一的扩展点（定义走 `core/card.ts` 的 `card()`）
 *
 * 加一张新卡片：
 *   1. 在 `src/cards/<dir>/` 写组件（只管自己的内容，外框/菜单/弹层/内嵌/持久化都由框架处理）
 *   2. 在下面 `CARDS` 里加一条 `card({ id, kind, skeleton, component, ... })`
 *   3. 补 `card.<id>.name` / `.desc` 词条（`pnpm check:card` 会拦）
 *
 * 外框、右键菜单、尺寸、弹窗、文档内嵌、持久化 —— 全部由框架统一处理。
 */
import { card, type CardSize, type CardSpec } from "@/core/card"
import BookShelfCard from "@/cards/bookshelf/BookShelfCard.vue"

import { cardDesc, cardName } from "@/core/i18n"
import { BarChart3, Filter, Search, CalendarClock, CalendarDays, Clock, CloudSun, Boxes, FolderOpen, Grid3x3, History, Zap, Languages, ListTodo, NotebookPen, Layers, Quote, ScrollText, SquarePen, Timer, CheckCircle2, BookOpen } from "lucide-vue-next"
import DailyCard from "@/cards/daily/DailyCard.vue"
import DailyPanel from "@/cards/daily/DailyPanel.vue"
import QuickNoteCard from "@/cards/quicknote/QuickNoteCard.vue"
import QuickNotePanel from "@/cards/quicknote/QuickNotePanel.vue"
import CalendarCard from "@/cards/calendar/CalendarCard.vue"
import CalendarPanel from "@/cards/calendar/CalendarPanel.vue"
import ClockCard from "@/cards/clock/ClockCard.vue"
import ClockPanel from "@/cards/clock/ClockPanel.vue"
import CountdownCard from "@/cards/countdown/CountdownCard.vue"
import CountdownPanel from "@/cards/countdown/CountdownPanel.vue"
import EnglishCard from "@/cards/english/EnglishCard.vue"
import HeatmapCard from "@/cards/heatmap/HeatmapCard.vue"
import HeatmapPanel from "@/cards/heatmap/HeatmapPanel.vue"
import DocStatsCard from "@/cards/docstats/DocStatsCard.vue"
import DocStatsPanel from "@/cards/docstats/DocStatsPanel.vue"
import MemoCard from "@/cards/memo/MemoCard.vue"
import MemoPanel from "@/cards/memo/MemoPanel.vue"
import PomodoroCard from "@/cards/pomodoro/PomodoroCard.vue"
import PomodoroPanel from "@/cards/pomodoro/PomodoroPanel.vue"
import QuickPickCard from "@/cards/quickpick/QuickPickCard.vue"
import QuickPickPanel from "@/cards/quickpick/QuickPickPanel.vue"
import HabitCard from "@/cards/habit/HabitCard.vue"
import HabitPanel from "@/cards/habit/HabitPanel.vue"
import ConditionCard from "@/cards/condition/ConditionCard.vue"
import ConditionPanel from "@/cards/condition/ConditionPanel.vue"
import QuickSearchCard from "@/cards/quicksearch/QuickSearchCard.vue"
import QuickSearchPanel from "@/cards/quicksearch/QuickSearchPanel.vue"
import FlashcardCard from "@/cards/flashcard/FlashcardCard.vue"
import FlashcardPanel from "@/cards/flashcard/FlashcardPanel.vue"
import RecentDocsCard from "@/cards/recent/RecentCard.vue"
import BlockCard from "@/cards/block/BlockCard.vue"
import BlockPanel from "@/cards/block/BlockPanel.vue"
import ShiciCard from "@/cards/shici/ShiciCard.vue"
import ShortcutCard from "@/cards/shortcut/ShortcutCard.vue"
import ShortcutPanel from "@/cards/shortcut/ShortcutPanel.vue"
import WeatherCard from "@/cards/weather/WeatherCard.vue"
import WeatherPanel from "@/cards/weather/WeatherPanel.vue"
import YiyanCard from "@/cards/yiyan/YiyanCard.vue"

export type { CardConstrain, CardKind, CardPlacement, CardScope, CardSkeleton, CardSpec, CardState } from "@/core/card"
export type { CardSize }

/**
 * 卡片分类：卡片库按它分组，顺序即分组顺序。
 * @deprecated 阶段 2 起改为按 `skeleton` 分组后删除。
 */
type CardCategory = "note" | "task" | "time" | "data" | "life" | "system"
export const CARD_CATEGORIES: CardCategory[] = ["note", "task", "time", "data", "life", "system"]


/** 弹窗尺寸：整体压低，内容自适应（日历那种 6 行的才不会被拉得过高） */
const DETAIL_WIDE = { width: "min(1040px, 94vw)", height: "min(560px, 76vh)" } as const
const DETAIL_STD = { width: "min(900px, 92vw)", height: "min(520px, 74vh)" } as const
const DETAIL_NARROW = { width: "min(760px, 92vw)", height: "min(480px, 72vh)" } as const

export const CARDS: CardSpec[] = [
  card({
    id: "clock",
    category: "time",
    kind: "utility",
    skeleton: "metrics",
    name: cardName("clock"),
    desc: cardDesc("clock"),
    component: ClockCard,
    detail: ClockPanel,
    icon: Clock,
    constrain: { min: 3, max: 16 },
  }),
  card({
    id: "calendar",
    category: "time",
    kind: "calendar",
    skeleton: "collection",
    name: cardName("calendar"),
    desc: cardDesc("calendar"),
    component: CalendarCard,
    icon: CalendarDays,
    detail: CalendarPanel,
    /* 左黄历 240 + 中月历 + 右「日程 / 日记」上下各半 */
    detailSize: DETAIL_WIDE,
    constrain: { step: 1, min: 2, max: 16 },
    // iTab 的日历是白卡（--bg-card: #fff / #222），不是玻璃
  }),
  card({
    id: "english",
    category: "life",
    kind: "note",
    skeleton: "editorial",
    name: cardName("english"),
    desc: cardDesc("english"),
    component: EnglishCard,
    icon: Languages,
  }),
  card({
    id: "yiyan",
    category: "life",
    kind: "note",
    skeleton: "editorial",
    name: cardName("yiyan"),
    desc: cardDesc("yiyan"),
    component: YiyanCard,
    icon: Quote,
  }),
  card({
    id: "shici",
    category: "life",
    kind: "note",
    skeleton: "editorial",
    name: cardName("shici"),
    desc: cardDesc("shici"),
    component: ShiciCard,
    icon: ScrollText,
  }),
  card({
    id: "weather",
    category: "life",
    kind: "utility",
    skeleton: "visual",
    name: cardName("weather"),
    desc: cardDesc("weather"),
    component: WeatherCard,
    icon: CloudSun,
    detail: WeatherPanel,
    constrain: { step: 1, min: 2, max: 16 },
    states: ["loading", "error"],
  }),
  card({
    id: "countdown",
    category: "life",
    kind: "task",
    skeleton: "collection",
    name: cardName("countdown"),
    desc: cardDesc("countdown"),
    component: CountdownCard,
    icon: CalendarClock,
    detail: CountdownPanel,
    // 详情是三栏（200 / 自适应 / 300），要宽一点才站得住
    detailSize: DETAIL_STD,
    // 对齐 iTab 的倒数日：白卡片面，不是玻璃
    states: ["empty"],
  }),
  card({
    id: "heatmap",
    category: "data",
    kind: "stat",
    skeleton: "metrics",
    name: cardName("heatmap"),
    desc: cardDesc("heatmap"),
    component: HeatmapCard,
    icon: Grid3x3,
    detail: HeatmapPanel,
    // 一年 53 周 + 右侧统计栏，弹层要宽、别太高（格子高度按宽度推）
    detailSize: DETAIL_NARROW,
    // 和日历一样是纯色卡面
  }),
  card({
    id: "pomodoro",
    category: "task",
    kind: "utility",
    skeleton: "control",
    name: cardName("pomodoro"),
    desc: cardDesc("pomodoro"),
    component: PomodoroCard,
    icon: Timer,
    detail: PomodoroPanel,
    detailSize: DETAIL_NARROW,
  }),
  card({
    id: "daily",
    category: "note",
    kind: "note",
    skeleton: "document",
    scope: "native",
    name: cardName("daily"),
    desc: cardDesc("daily"),
    component: DailyCard,
    icon: NotebookPen,
    detail: DailyPanel,
    constrain: { step: 1, min: 2, max: 16 },
    detailSize: DETAIL_WIDE,
    states: ["empty"],
  }),
  card({
    id: "quicknote",
    category: "note",
    kind: "note",
    skeleton: "control",
    scope: "native",
    name: cardName("quicknote"),
    desc: cardDesc("quicknote"),
    component: QuickNoteCard,
    icon: SquarePen,
    detail: QuickNotePanel,
    writable: true,
    /* 详情是两栏（目标文档 / 格式与历史），不需要三栏那么宽 */
    detailSize: DETAIL_WIDE,
    states: ["empty"],
  }),
  card({
    id: "memo",
    category: "task",
    kind: "task",
    skeleton: "collection",
    name: cardName("memo"),
    desc: cardDesc("memo"),
    component: MemoCard,
    icon: ListTodo,
    detail: MemoPanel,
    writable: true,
    // 左分组 / 中列表 / 右编辑，编辑栏带日期与时间，要留够横向空间
    detailSize: DETAIL_WIDE,
    states: ["empty"],
  }),
  card({
    id: "docstats",
    category: "data",
    kind: "stat",
    skeleton: "metrics",
    name: cardName("docstats"),
    desc: cardDesc("docstats"),
    component: DocStatsCard,
    icon: BarChart3,
    detail: DocStatsPanel,
    detailSize: DETAIL_WIDE,
    constrain: { step: 3, min: 3, max: 12 },
  }),
  card({
    id: "quickopen",
    category: "note",
    kind: "list",
    skeleton: "collection",
    name: cardName("quickopen"),
    desc: cardDesc("quickopen"),
    component: QuickPickCard,
    icon: FolderOpen,
    detail: QuickPickPanel,
    detailSize: DETAIL_STD,
    states: ["empty"],
  }),
  card({
    id: "recent",
    category: "note",
    kind: "list",
    skeleton: "visual",
    name: cardName("recent"),
    desc: cardDesc("recent"),
    component: RecentDocsCard,
    icon: History,
    detail: RecentDocsCard,
    detailSize: DETAIL_WIDE,
  }),
  card({
    id: "shortcut",
    category: "system",
    kind: "utility",
    skeleton: "control",
    name: cardName("shortcut"),
    desc: cardDesc("shortcut"),
    component: ShortcutCard,
    icon: Zap,
    detail: ShortcutPanel,
    writable: true,
    constrain: { step: 2, min: 2, max: 16 },
    detailSize: DETAIL_WIDE,
  }),
  card({
    id: "block",
    category: "note",
    kind: "embed",
    skeleton: "document",
    scope: "native",
    name: cardName("block"),
    desc: cardDesc("block"),
    component: BlockCard,
    icon: Boxes,
    detail: BlockPanel,
    detailSize: DETAIL_WIDE,
    states: ["empty"],
  }),
  card({
    id: "quicksearch",
    category: "note",
    kind: "list",
    skeleton: "collection",
    name: cardName("quicksearch"),
    desc: cardDesc("quicksearch"),
    component: QuickSearchCard,
    icon: Search,
    detail: QuickSearchPanel,
    writable: true,
    constrain: { step: 1, min: 2, max: 16 },
    detailSize: DETAIL_STD,
    states: ["empty", "loading", "error"],
  }),
  card({
    id: "condition",
    category: "note",
    kind: "list",
    skeleton: "collection",
    name: cardName("condition"),
    desc: cardDesc("condition"),
    component: ConditionCard,
    icon: Filter,
    detail: ConditionPanel,
    writable: true,
    constrain: { step: 1, min: 2, max: 16 },
    detailSize: DETAIL_WIDE,
    states: ["empty", "loading", "error"],
  }),
  card({
    id: "habit",
    category: "task",
    kind: "task",
    skeleton: "collection",
    name: cardName("habit"),
    desc: cardDesc("habit"),
    component: HabitCard,
    icon: CheckCircle2,
    detail: HabitPanel,
    writable: true,
    constrain: { step: 1, min: 2, max: 16 },
    detailSize: DETAIL_WIDE,
    states: ["empty"],
  }),
  card({
    id: "flashcard",
    category: "note",
    kind: "list",
    skeleton: "visual",
    name: cardName("flashcard"),
    desc: cardDesc("flashcard"),
    component: FlashcardCard,
    icon: Layers,
    detail: FlashcardPanel,
    detailSize: DETAIL_WIDE,
    writable: true,
    bare: true,
  }),
  card({
    /* 书架：数据来自思阅（sireader:request-books 事件桥），画法为等轴测 2.5D */
    id: "bookshelf",
    category: "life",
    kind: "list",
    skeleton: "visual",
    name: cardName("bookshelf"),
    desc: cardDesc("bookshelf"),
    component: BookShelfCard,
    detail: BookShelfCard,
    detailSize: DETAIL_WIDE,
    icon: BookOpen,
    constrain: { step: 1, min: 2, max: 20 },
    states: ["empty", "loading", "error"],
  }),
]

export function getCard(id: string): CardSpec | undefined {
  return CARDS.find((c) => c.id === id)
}
