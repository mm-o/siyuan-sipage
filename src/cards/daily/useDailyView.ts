/**
 * 日记卡与详情共用的一份「看哪天」状态（`CARD-SYSTEM.md` 的共用件原则）
 *
 * 只回答三件事：看的是哪天、那天的预览数据、怎么读一次。
 * 「读」永远是只读的（`loadDaily`），要写才调用 `ensureDaily`——卡片渲染不能凭空建文档。
 */
import { computed, ref } from "vue"
import { stateOf } from "@/core/store"
import { dayOf, loadDaily, type DailyPreview } from "@/core/dailyNote"

export function useDailyView(uid: string) {
  /** 每张卡一份：相对今天的偏移（0 = 今天） */
  const state = stateOf<{ offset: number }>(uid, { offset: 0 })
  const date = computed(() => dayOf(state.offset))
  const preview = ref<DailyPreview | null>(null)

  /** 读这一天；没有日记就是 null，不创建 */
  async function load() {
    preview.value = await loadDaily(date.value).catch(() => null)
    return preview.value
  }

  return { state, date, preview, load }
}
