/**
 * 习惯打卡：模型 + 读写（每张卡一份状态，跟着工作空间同步）
 *
 * 对齐 iTab / Homepage 的习惯打卡：每个习惯有颜色、目标类型（勾选 / 计数）、目标值与单位，
 * 每天记一个数值（勾选就是 0/1，计数就是 0…target）。连续天数、完成度都由数值算出来，不存派生值。
 */
import { stateOf } from "@/core/store"

export type HabitColor = "blue" | "green" | "amber" | "violet" | "rose" | "cyan"
export type HabitGoal = "check" | "count"

export interface Habit {
  id: string
  name: string
  color: HabitColor
  goal: HabitGoal
  /** 计数型的目标值；勾选型恒为 1 */
  target: number
  /** 计数型每次点一下加多少 */
  step: number
  /** 计数型的单位（杯 / 页 / 次…） */
  unit: string
  /** 日期键 → 当天数值（勾选 0/1） */
  values: Record<string, number>
  createdAt: string
}

interface HabitState {
  habits: Habit[]
  activeId: string
}

/** 旧版本用 `days: string[]`：读进来时折成 values，不丢用户数据 */
type LegacyHabit = Habit & { days?: string[] }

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

function normalise(habit: LegacyHabit): Habit {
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

function seed(): Habit[] {
  const today = dayKey()
  const make = (id: string, name: string, color: HabitColor, goal: HabitGoal, target: number, unit = ""): Habit => ({
    id, name, color, goal, target, step: 1, unit, values: {}, createdAt: today,
  })
  return [
    make("water", "", "blue", "count", 8, "杯"),
    make("read", "", "green", "count", 30, "页"),
    make("move", "", "amber", "check", 1),
  ]
}

export function habitOf(uid: string): HabitState {
  const state = stateOf<HabitState>(uid, { habits: seed(), activeId: "water" })
  /* 每次取用都过一遍 normalise：老数据（days 数组）当场升级，不写迁移脚本 */
  for (const habit of state.habits as LegacyHabit[]) normalise(habit)
  if (!state.habits.length) state.habits = seed()
  return state
}

export function activeHabit(state: HabitState): Habit | undefined {
  return state.habits.find((h) => h.id === state.activeId) ?? state.habits[0]
}

export function valueOf(habit: Habit, key: string): number {
  return habit.values[key] ?? 0
}

/** 0–1 的完成度（勾选型就是 0/1） */
export function progressOf(habit: Habit, value: number): number {
  if (habit.goal === "check") return value > 0 ? 1 : 0
  return habit.target > 0 ? Math.min(1, value / habit.target) : 0
}

export function isDone(habit: Habit, key: string): boolean {
  return progressOf(habit, valueOf(habit, key)) >= 1
}

/** 点一下：勾选型切换 0/1；计数型加一个 step（到目标封顶，再点一次归零重来） */
export function bump(habit: Habit, key: string): void {
  const current = valueOf(habit, key)
  if (habit.goal === "check") {
    habit.values[key] = current > 0 ? 0 : 1
    return
  }
  const next = current + habit.step
  habit.values[key] = next > habit.target ? 0 : next
}

export function setValue(habit: Habit, key: string, value: number): void {
  const v = Math.max(0, Math.min(habit.target, Math.round(value)))
  if (v) habit.values[key] = v
  else delete habit.values[key]
}

/** 连续完成天数：从今天（没完成就从昨天）往前数 */
export function streakOf(habit: Habit, today = dayKey()): number {
  let cursor = isDone(habit, today) ? today : shiftDay(today, -1)
  let n = 0
  while (isDone(habit, cursor)) {
    n += 1
    cursor = shiftDay(cursor, -1)
  }
  return n
}

/** 最近 n 天里完成了几次 */
export function recentCount(habit: Habit, n: number, today = dayKey()): number {
  let hit = 0
  for (let i = 0; i < n; i++) if (isDone(habit, shiftDay(today, -i))) hit += 1
  return hit
}

/** 最近 n 天（从早到晚），给详情格子用 */
export function recentDays(habit: Habit, n: number, today = dayKey()) {
  const out: { key: string; value: number; progress: number }[] = []
  for (let i = n - 1; i >= 0; i--) {
    const key = shiftDay(today, -i)
    const value = valueOf(habit, key)
    out.push({ key, value, progress: progressOf(habit, value) })
  }
  return out
}

export function addHabit(state: HabitState, name: string): Habit {
  const habit: Habit = {
    id: `h-${Date.now().toString(36)}`,
    name: name.trim(),
    color: COLORS[state.habits.length % COLORS.length],
    goal: "check",
    target: 1,
    step: 1,
    unit: "",
    values: {},
    createdAt: dayKey(),
  }
  state.habits.push(habit)
  state.activeId = habit.id
  return habit
}

export function removeHabit(state: HabitState, id: string): void {
  state.habits = state.habits.filter((h) => h.id !== id)
  if (state.activeId === id) state.activeId = state.habits[0]?.id ?? ""
}
