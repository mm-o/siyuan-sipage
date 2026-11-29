/**
 * 习惯打卡：模型 + 读写（每张卡一份状态，跟着工作空间同步）
 *
 * 只存"哪些天打过卡"（`YYYY-MM-DD`），不存计数/连续天数——那些都能从日期算出来，
 * 存了反而会随时间失真。日期键与日记 / 焦点日期用同一套格式，跨卡联动时不用转换。
 */
import { stateOf } from "@/core/store"

export interface Habit {
  id: string
  name: string
  emoji: string
  /** 每周目标次数（1–7），只用于"本周 3/5"这类文案 */
  target: number
  /** 打过卡的日期键，升序 */
  days: string[]
  createdAt: string
}

interface HabitState {
  habits: Habit[]
  activeId: string
}

const EMOJI = ["💧", "📖", "🏃", "🧘", "🌙", "✍️", "🥗", "🎯"]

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

function seed(): Habit[] {
  const today = dayKey()
  return [
    { id: "water", name: "", emoji: "💧", target: 7, days: [], createdAt: today },
    { id: "read", name: "", emoji: "📖", target: 5, days: [], createdAt: today },
    { id: "move", name: "", emoji: "🏃", target: 3, days: [], createdAt: today },
  ]
}

export function habitOf(uid: string): HabitState {
  const state = stateOf<HabitState>(uid, { habits: seed(), activeId: "water" })
  if (!state.habits.length) state.habits = seed()
  return state
}

export function activeHabit(state: HabitState): Habit | undefined {
  return state.habits.find((h) => h.id === state.activeId) ?? state.habits[0]
}

export function isDone(habit: Habit, key: string): boolean {
  return habit.days.includes(key)
}

/** 打卡 / 取消打卡（今天），返回新状态 */
export function toggleDay(habit: Habit, key: string): void {
  const at = habit.days.indexOf(key)
  if (at >= 0) habit.days.splice(at, 1)
  else {
    habit.days.push(key)
    habit.days.sort()
  }
}

/** 连续打卡天数：从今天（没打就从昨天）往前数 */
export function streakOf(habit: Habit, today = dayKey()): number {
  const set = new Set(habit.days)
  let cursor = set.has(today) ? today : shiftDay(today, -1)
  let n = 0
  while (set.has(cursor)) {
    n += 1
    cursor = shiftDay(cursor, -1)
  }
  return n
}

/** 最近 n 天里打了几次 */
export function recentCount(habit: Habit, n: number, today = dayKey()): number {
  const set = new Set(habit.days)
  let hit = 0
  for (let i = 0; i < n; i++) if (set.has(shiftDay(today, -i))) hit += 1
  return hit
}

/** 最近 n 天（从早到晚），给详情里的格子用 */
export function recentDays(habit: Habit, n: number, today = dayKey()) {
  const set = new Set(habit.days)
  const out: { key: string; done: boolean }[] = []
  for (let i = n - 1; i >= 0; i--) {
    const key = shiftDay(today, -i)
    out.push({ key, done: set.has(key) })
  }
  return out
}

export function addHabit(state: HabitState, name: string): Habit {
  const habit: Habit = {
    id: `h-${Date.now().toString(36)}`,
    name: name.trim(),
    emoji: EMOJI[state.habits.length % EMOJI.length],
    target: 7,
    days: [],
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

export { EMOJI }
