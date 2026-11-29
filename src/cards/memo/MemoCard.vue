<template>
  <div class="mm-card">
    <div class="mm-body">
      

      <ul ref="list" class="mm-list desk-seq">
        <template v-for="row in rows" :key="row.key">
          <li v-if="row.kind === 'head'" class="mm-sec" @click.stop="openGroup(row.group)">
            <span>{{ row.text }}</span>
            <span class="mm-sec-count">{{ row.count }}</span>
          </li>
          <li v-else class="mm-row is-link" :class="{ 'is-done': row.item.done }" @click.stop="openGroup(row.group)">
            <button
              class="mm-dot"
              type="button"
              role="checkbox"
              :aria-checked="row.item.done"
              :aria-label="row.item.done ? t('common.markUndone') : t('common.markDone')"
              @click.stop="toggleItem(row.item.id)"
            />
            <span v-if="row.item.time" class="mm-time">{{ row.item.time }}</span>
            <span class="mm-text" :class="{ 'is-late': row.late }">{{ row.item.text }}</span>
          </li>
        </template>
        <li v-if="!rows.length" class="mm-empty desk-empty is-tight" data-state="empty"><EmptyArt /><span>{{ empty }}</span></li>
      </ul>

      <form v-if="showInput" class="mm-add" @submit.prevent="submit">
        <GlassField v-model="draft" class="mm-input" :label="t('card.memo.newTodayLabel')" :placeholder="t('card.memo.newTodayPlaceholder')" />
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 日程备忘卡（桌面）
 *
 * 只回答一个问题：今天还剩什么没做。三段按优先级排：今天 → 逾期 → 备忘（收件箱），
 * 收件箱条目在这里只读，安排日期在详情里做（卡片只留一个输入框，永远加到今天）。
 * 行数按列表实测高度切：一格 28px 命中区 + 间距，装不下就少显示几行，绝不把一行切成两半。
 */
import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from "vue"
import { GlassField } from "@/ui/controls"
import { addItem, counts, inbox, itemsOf, overdue, todayKey, toggleItem, weekdayOf } from "@/core/agenda"
import { t } from "@/core/i18n"
import { requestDetail, setCaption } from "@/core/store"
import { EmptyArt } from "@/ui/controls"
import { observeSize } from "@/ui/observe"
import "./MemoCard.css"
const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

/** 列表实测高度：行数由它算，不由格子数猜（同一张卡可以拖成任意 w×h） */
const list = ref<HTMLElement>()
const listHeight = ref(0)
let stopObserve: (() => void) | null = null

onMounted(() => {
  /* 全插件共用一个 ResizeObserver（ui/observe），卡片里不自己 new */
  if (list.value) stopObserve = observeSize(list.value, (_w, height) => { listHeight.value = height })
})
onBeforeUnmount(() => {
  stopObserve?.()
  stopObserve = null
})

/** 一行 = 命中区 28 + 间距 4（与 .mm-list 的 gap 同源） */
const ROW = 32

const showInput = computed(() => (props.w ?? 4) >= 3 && (props.h ?? 2) >= 2)
const sections = computed(() => (props.h ?? 2) >= 3)

const rows = computed(() => {
  const slots = Math.max(1, Math.floor((listHeight.value + 4) / ROW))
  const late = overdue.value
  const box = inbox.value
  const groups = [
    { key: "today", text: "", items: itemsOf(todayKey()), count: 0, late: false },
    { key: "late", text: t("card.memo.groupLate"), items: late, count: late.length, late: true },
    { key: "inbox", text: t("card.memo.sectionNotes"), items: box, count: box.length, late: false },
  ]
  const out: Row[] = []
  for (const group of groups) {
    if (!group.items.length) continue
    /* 分段标题也要占一行：剩下的位置不够「标题 + 至少一条」就不起标题 */
    if (sections.value && group.text && out.length + 1 >= slots && out.length) break
    if (sections.value && group.text) out.push({ kind: "head", key: `h-${group.key}`, group: group.key, text: group.text, count: group.count })
    for (const item of group.items) {
      if (out.length >= slots) break
      out.push({ kind: "item", key: item.id, group: group.key, item, late: group.late })
    }
    if (out.length >= slots) break
  }
  return out
})

type Row =
  | { kind: "head"; key: string; group: string; text: string; count: number }
  | { kind: "item"; key: string; group: string; item: ReturnType<typeof itemsOf>[number]; late: boolean }

/** 点分组标题：把详情切到这一组，然后打开它 */
function openGroup(group: string) {
  requestDetail("memo", { group })
}

const meta = computed(() => {
  const hit = counts.value
  const parts = [t("card.memo.metaCount", { day: weekdayOf(todayKey()), n: hit.today })]
  if (hit.late) parts.push(t("card.memo.metaLate", { n: hit.late }))
  return parts.join(" · ")
})

/* 标题（今天 · 几条）交给卡片下方 */
watchEffect(() => setCaption(props.uid || "memo", [t("common.today"), meta.value].filter(Boolean).join(" · ")))

const empty = computed(() => t("card.memo.emptyToday"))

const draft = ref("")

function submit() {
  addItem({ text: draft.value, date: todayKey() })
  draft.value = ""
}
</script>

