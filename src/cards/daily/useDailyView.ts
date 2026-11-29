/**
 * 日记卡与详情共用的一份「看哪天」状态（`CARD-SYSTEM.md` 的共用件原则）
 *
 * 日期来自全局「焦点日期」（`store.focus`）：日历点了哪天，日记与快速记录都跟着走。
 * 「读」永远是只读的（`loadDaily`），要写才调用 `ensureDaily`——卡片渲染不能凭空建文档。
 */
import { computed, ref, watch } from "vue"
import { focus } from "@/core/store"
import { keyDate } from "@/core/agenda"
import { loadDaily, type DailyPreview } from "@/core/dailyNote"

export function useDailyView(uid: string) {
  const date = computed(() => keyDate(focus.date))
  const preview = ref<DailyPreview | null>(null)

  /** 读这一天；没有日记就是 null，不创建 */
  async function load() {
    preview.value = await loadDaily(date.value).catch(() => null)
    return preview.value
  }

  /* 焦点日期一变就重读（跨卡联动的落点） */
  watch(() => focus.date, () => void load())

  return { uid, date, preview, load }
}
