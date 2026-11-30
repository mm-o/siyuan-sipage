/**
 * 习惯打卡：全局状态（日历详情、习惯卡共用同一份）
 *
 * 完全体模型：目标类型（勾选 / 计数 / 时长）、目标值与单位、每周哪几天、备注、归档。
 * 只存"每天一个数值"（勾选 0/1、计数 0…target、时长 0…分钟），
 * 连续天数 / 本周 / 总计都由数值算出，不存派生值。
 */
import { reactive } from "vue"

export type HabitColor = "blue" | "green" | "amber" | "violet" | "rose" | "cyan"
export type HabitGoal = "check" | "count" | "duration"

export interface Habit {
  id: string
  name: string
  /** 表情图标 */
  icon: string
  color: HabitColor
  goal: HabitGoal
  /** 计数型：目标次数；时长型：目标分钟；勾选型恒为 1 */
  target: number
  /** 每次点一下加多少（计数型步长 / 时长型每次加多少分钟） */
  step: number
  /** 计数型单位（杯 / 页 / 次…） */
  unit: string
  /** 每周哪几天要做：0=周日 … 6=周六；空数组 = 每天 */
  weekdays: number[]
  note: string
  archived: boolean
  /** 日期键 → 当天数值 */
  values: Record<string, number>
  createdAt: string
}

export interface HabitBox {
  list: Habit[]
  activeId: string
}

export const COLORS: HabitColor[] = ["blue", "green", "amber", "violet", "rose", "cyan"]
/** 图标 key（渲染在 ui/habitIcons.ts） */
export const ICONS = ["water", "read", "run", "meditate", "sleep", "write", "eat", "target", "music", "clean"]

const pad = (n: number) => (n < 10 ? `0${n}` : String(n))

/** 本地日期键（不用 toISOString，避免时区把它挪一天） */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function keyDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1)
}

export function shiftDay(key: string, delta: number): string {
  const date = keyDate(key)
  date.setDate(date.getDate() + delta)
  return dayKey(date)
}

export const habits: HabitBox = reactive<HabitBox>({ list: [], activeId: "" })

function seed(): Habit[] {
  const today = dayKey()
  const make = (id: string, icon: string, color: HabitColor, goal: HabitGoal, target: number, unit = ""): Habit => ({
    id, name: "", icon, color, goal, target, step: 1, unit, weekdays: [], note: "", archived: false, values: {}, createdAt: today,
  })
  return [
    make("water", "water", "blue", "count", 8, "杯"),
    make("read", "read", "green", "duration", 30, "分钟"),
    make("move", "run", "amber", "check", 1),
  ]
}

/** 老的 emoji 图标 → key，认不出就 target */
const EMOJI_KEY: Record<string, string> = {
  "💧": "water", "📖": "read", "🏃": "run", "🧘": "meditate", "🌙": "sleep",
  "✍️": "write", "🥗": "eat", "🎯": "target", "🎸": "music", "🧹": "clean",
}

function normaliseIcon(value: string | undefined): string {
  if (!value) return "target"
  if (ICONS.includes(value)) return value
  return EMOJI_KEY[value] ?? "target"
}

/** 老数据（days 数组 / 缺字段）当场升级：不写迁移脚本，也不丢打卡记录 */
type LegacyHabit = Habit & { days?: string[] }

export function normaliseHabit(habit: LegacyHabit): Habit {
  if (habit.days?.length) {
    habit.values ??= {}
    for (const day of habit.days) habit.values[day] = Math.max(1, habit.values?.[day] ?? 0)
    delete habit.days
  }
  habit.values ??= {}
  habit.color ??= "blue"
  habit.goal ??= "check"
  habit.target ??= 1
  habit.step ??= 1
  habit.unit ??= ""
  habit.icon = normaliseIcon(habit.icon)
  habit.weekdays ??= []
  habit.note ??= ""
  habit.archived ??= false
  return habit as Habit
}

/** 启动时灌入存储里的数据（可以是老格式） */
export function hydrateHabits(saved: Partial<HabitBox> | null | undefined, fallback?: Partial<HabitBox>) {
  const source = saved?.list?.length ? saved : fallback
  const list = (source?.list ?? []).map((h) => normaliseHabit({ ...h } as LegacyHabit))
  habits.list = list.length ? list : seed()
  habits.activeId = source?.activeId || habits.list[0]?.id || ""
}

export function activeHabit(): Habit | undefined {
  return habits.list.find((h) => h.id === habits.activeId) ?? habits.list[0]
}

export function valueOf(habit: Habit, key: string): number {
  return habit.values[key] ?? 0
}

export function progressOf(habit: Habit, value: number): number {
  if (habit.goal === "check") return value > 0 ? 1 : 0
  return habit.target > 0 ? Math.min(1, value / habit.target) : 0
}

export function isDone(habit: Habit, key: string): boolean {
  return progressOf(habit, valueOf(habit, key)) >= 1
}

/** 这一天要不要做：没选星期 = 每天 */
export function dueOn(habit: Habit, key: string): boolean {
  if (habit.archived) return false
  return !habit.weekdays.length || habit.weekdays.includes(keyDate(key).getDay())
}

/** 今天要做的习惯 */
export function dueToday(today = dayKey()): Habit[] {
  return habits.list.filter((h) => dueOn(h, today))
}

/** 点一下：勾选切换；计数 / 时长 +step，到目标封顶，再点归零重来（长按之类的先不做） */
export function bump(habit: Habit, key: string): void {
  const current = valueOf(habit, key)
  if (habit.goal === "check") {
    habit.values[key] = current > 0 ? 0 : 1
    return
  }
  const next = current + habit.step
  habit.values[key] = next > habit.target ? 0 : next
}

/** 今天这一条的文案：3 / 8 杯、25 / 30 分钟、已完成 / 待完成 */
export function metaOf(habit: Habit, key: string, label: (h: Habit) => string, dict: { done: string; pending: string }): string {
  if (habit.goal === "check") return isDone(habit, key) ? dict.done : dict.pending
  const unit = habit.goal === "duration" ? `${habit.unit || "分钟"}` : habit.unit
  void label
  return `${valueOf(habit, key)} / ${habit.target} ${unit}`.trim()
}

export function streakOf(habit: Habit, today = dayKey()): number {
  let cursor = isDone(habit, today) ? today : shiftDay(today, -1)
  let n = 0
  while (isDone(habit, cursor)) {
    n += 1
    cursor = shiftDay(cursor, -1)
  }
  return n
}

export function recentCount(habit: Habit, n: number, today = dayKey()): number {
  let hit = 0
  for (let i = 0; i < n; i++) if (isDone(habit, shiftDay(today, -i))) hit += 1
  return hit
}

export function totalDone(habit: Habit): number {
  return Object.keys(habit.values).filter((key) => progressOf(habit, habit.values[key]) >= 1).length
}

export function addHabit(name: string): Habit {
  const habit: Habit = {
    id: `h-${Date.now().toString(36)}`,
    name: name.trim(),
    icon: ICONS[habits.list.length % ICONS.length],
    color: COLORS[habits.list.length % COLORS.length],
    goal: "check",
    target: 1,
    step: 1,
    unit: "",
    weekdays: [],
    note: "",
    archived: false,
    values: {},
    createdAt: dayKey(),
  }
  habits.list.push(habit)
  habits.activeId = habit.id
  return habit
}

export function removeHabit(id: string): void {
  habits.list = habits.list.filter((h) => h.id !== id)
  if (habits.activeId === id) habits.activeId = habits.list[0]?.id ?? ""
}
