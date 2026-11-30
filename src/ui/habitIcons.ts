/**
 * 习惯图标：一套 lucide 线条图标（对齐倒数日的图标样式——圆角小方块的柔和底色 + 线条图标）
 *
 * 只存 key（`water` / `read`…），渲染时再取组件；软底色由 CSS 变量给，切主题不用改代码。
 */
import {
  BookOpen, Brush, Droplets, Dumbbell, Flower2, Moon, Music, PenLine, Salad, Target,
  type LucideIcon,
} from "lucide-vue-next"

export interface HabitIcon {
  key: string
  icon: LucideIcon
}

export const HABIT_ICONS: HabitIcon[] = [
  { key: "water", icon: Droplets },
  { key: "read", icon: BookOpen },
  { key: "run", icon: Dumbbell },
  { key: "meditate", icon: Flower2 },
  { key: "sleep", icon: Moon },
  { key: "write", icon: PenLine },
  { key: "eat", icon: Salad },
  { key: "target", icon: Target },
  { key: "music", icon: Music },
  { key: "clean", icon: Brush },
]

const BY_KEY = new Map(HABIT_ICONS.map((item) => [item.key, item.icon]))

/** 老数据里存的是 emoji：按表情映射回 key，认不出就用 target */
const FROM_EMOJI: Record<string, string> = {
  "💧": "water", "📖": "read", "🏃": "run", "🧘": "meditate", "🌙": "sleep",
  "✍️": "write", "🥗": "eat", "🎯": "target", "🎸": "music", "🧹": "clean",
}

export function iconKey(value: string | undefined): string {
  if (!value) return "target"
  if (BY_KEY.has(value)) return value
  return FROM_EMOJI[value] ?? "target"
}

export function iconOf(value: string | undefined) {
  return BY_KEY.get(iconKey(value)) ?? Target
}
