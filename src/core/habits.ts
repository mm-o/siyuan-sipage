/**
 * 习惯打卡：全局状态（日历详情、习惯卡共用同一份）
 *
 * 放在 core 而不是卡片里，是为了让"日历详情右侧"也能显示并打卡——卡片之间不允许互相依赖，
 * 共享数据只能落在 core。只存"每天一个数值"：勾选型 0/1、计数型 0…target，
 * 连续天数 / 本周 / 总计都由数值算出，不存派生值。
 */
import { reactive } from "vue"

export type HabitColor = "blue" | "green" | "amber" | "violet" | "rose" | "cyan"
export type HabitGoal = "check" | "count"

export interface Habit {
  id: string
  name: string
  color: HabitColor
  goal: HabitGoal
  /** 计数型目标值；勾选型恒为 1 */
  target: number
  /** 计数型每次 +多少 */
  step: number
  /** 计数型单位（杯 / 页 / 次…） */
  unit: string
  /** 日期键 → 当天数值（勾选 0/1） */
  values: Record<string, number>
  createdAt: string
}

export interface HabitBox {
  list: Habit[]
  activeId: string
}

export const COLORS: HabitColor[] = ["blue", "green", "amber", "violet", "rose", "cyan"]

const pad = (n: number) => (n < 10 ? `0${n}` : String(n))

/** 本地日期键（不用 toISOString，避免时区把它挪一天） */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split("-").map(Number)
  const date = new Date(y, (m ?? 1) - 1, d ?? 1)
  date.setDate(date.getDate() + delta)
  return dayKey(date)
}

export const habits: HabitBox = reactive<HabitBox>({ list: [], activeId: "" })

function seed(): Habit[] {
  const today = dayKey()
  const make = (id: string, color: HabitColor, goal: HabitGoal, target: number, unit = ""): Habit => ({
    id, name: "", color, goal, target, step: 1, unit, values: {}, createdAt: today,
  })
  return [
    make("water", "blue", "count", 8, "杯"),
    make("read", "green", "count", 30, "页"),
    make("move", "amber", "check", 1),
  ]
}

/** 老数据（days 数组）当场折成 values：不写迁移脚本，也不丢打卡记录 */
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

/** 点一下：勾选型切换 0/1；计数型 +step，到目标封顶，再点归零重来 */
export function bump(habit: Habit, key: string): void {
  const current = valueOf(habit, key)
  if (habit.goal === "check") {
    habit.values[key] = current > 0 ? 0 : 1
    return
  }
  const next = current + habit.step
  habit.values[key] = next > habit.target ? 0 : next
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

/** 某个月里每天的状态：给日历组件上色用 */
export function monthLevels(habit: Habit, month: string): Record<string, number> {
  const out: Record<string, number> = {}
  const [y, m] = month.split("-").map(Number)
  if (!y || !m) return out
  const days = new Date(y, m, 0).getDate()
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${pad(m)}-${pad(d)}`
    const level = progressOf(habit, valueOf(habit, key))
    if (level > 0) out[key] = level
  }
  return out
}

export function totalDone(habit: Habit): number {
  return Object.keys(habit.values).filter((key) => progressOf(habit, habit.values[key]) >= 1).length
}

export function addHabit(name: string): Habit {
  const habit: Habit = {
    id: `h-${Date.now().toString(36)}`,
    name: name.trim(),
    color: COLORS[habits.list.length % COLORS.length],
    goal: "check",
    target: 1,
    step: 1,
    unit: "",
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
