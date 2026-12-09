<template>
  <div class="dl-card desk-card-col">
    

    <!-- 正文就是思源渲染出来的那篇日记，只读、不拦点击（与快速记录卡共用 ui/DocPane） -->
    <DocPane v-if="preview" class="dl-body" compact plain :id="preview.id" :active="active" />
    <div v-else class="dl-empty desk-empty is-tight" data-state="empty"><EmptyArt /><span>{{ empty }}</span></div>
  </div>
</template>

<script setup lang="ts">
/**
 * 日记卡：预览某一天的日记（默认今天），点开详情就地编辑
 *
 * 和日历、日程同一套日期：每张日记卡可以看不同的一天（实例状态 offset），
 * 顶部给「字 · 待办」，正文给前几行。
 */
import { computed, onBeforeUnmount, onMounted, watchEffect } from "vue"
import { EmptyArt } from "@/ui/controls"
import DocPane from "@/ui/DocPane.vue"
import { useCardVisible } from "@/ui/visible"
import { dateKey, dayLabel, itemsOf, weekdayOf } from "@/core/agenda"
import { setCaption } from "@/core/store"
import { useDailyView } from "./useDailyView"
import { t } from "@/core/i18n"
import "./DailyCard.css"
const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

/* 看哪天由全局「焦点日期」决定：日历点哪天，这里跟着变 */
const { date, preview, load } = useDailyView(props.uid || "daily")
const visible = useCardVisible(props.uid || "daily")
/** 可见且不小于 4×4 才挂 Protyle：同屏编辑器实例有上限（CARD-SYSTEM.md §7） */
const active = computed(() => visible.value && (props.w ?? 2) * (props.h ?? 2) >= 16)
const label = computed(() => {
  const key = dateKey(date.value)
  return `${dayLabel(key)} · ${weekdayOf(key)}`
})

const empty = computed(() => (dateKey(date.value) === dateKey(new Date()) ? t("card.daily.emptyToday") : t("card.daily.emptyDay")))

const meta = computed(() => {
  const p = preview.value
  /* 待办 = 那天的日程 + 日记里的待办块，和详情左栏同一个口径 */
  const open =
    itemsOf(dateKey(date.value)).filter((item) => !item.done).length +
    (p?.todos.filter((todo) => !todo.done).length ?? 0)
  return [t("common.words", { n: p?.words ?? 0 }), open ? t("card.daily.openTodos", { n: open }) : ""].filter(Boolean).join(" · ")
})

/* 标题写到卡片下方（桌面统一渲染），卡片里不再占一行 */
watchEffect(() => {
  setCaption(props.uid || "daily", [label.value, meta.value].filter(Boolean).join(" · "))
})

let timer = 0
onMounted(() => {
  void load()
  timer = window.setInterval(() => void load(), 60_000)
})
onBeforeUnmount(() => window.clearInterval(timer))
</script>

