<template>
  <div class="fcp desk-pane is-solo">
    <div class="fcp-stage">
      <FlashcardCard :uid="uid" mode="detail" />
    </div>

    <aside class="fcp-side">
      <header class="fcp-head">
        <b>{{ t("card.flashcard.panelTitle") }}</b>
        <span>{{ t("card.flashcard.panelStat", { n: cards.length }) }}</span>
      </header>

      <!-- 卡包切换：思源的卡包 + 全部 -->
      <section class="fcp-decks">
        <button
          v-for="d in decks"
          :key="d.id"
          type="button"
          :class="{ 'is-on': state.deckID === d.id }"
          @click="pickDeck(d.id)"
        >
          <span>{{ d.name }}</span>
          <i v-if="d.count">{{ d.count }}</i>
        </button>
      </section>

      <!-- 三个数：今日复习 / 连续天数 / 7 日留存 -->
      <section class="fcp-kpi">
        <div>
          <b>{{ todayCount(state) }}<i>/{{ state.goal }}</i></b>
          <span>{{ t("card.flashcard.kpiToday") }}</span>
        </div>
        <div>
          <b>{{ streakOf(state) }}</b>
          <span>{{ t("card.flashcard.kpiStreak") }}</span>
        </div>
        <div>
          <b>{{ week === null ? "—" : `${week}%` }}</b>
          <span>{{ t("card.flashcard.kpiWeek") }}</span>
        </div>
      </section>

      <span class="fcp-track"><i :style="{ width: `${Math.min(100, (todayCount(state) / state.goal) * 100)}%` }" /></span>

      <!-- 留存曲线：按本地记录反推衰减 -->
      <section class="fcp-block">
        <p class="fcp-cap">{{ t("card.flashcard.curve") }}</p>
        <svg class="fcp-curve" viewBox="0 0 140 46" preserveAspectRatio="none" aria-hidden="true">
          <path :d="curvePath" fill="none" stroke="var(--fc-easy)" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <p class="fcp-note">{{ curveNote }}</p>
      </section>

      <!-- 复习日历：最近 10 周热力格 -->
      <section class="fcp-block">
        <p class="fcp-cap">{{ t("card.flashcard.heat") }}</p>
        <div class="fcp-heat">
          <i v-for="d in heat" :key="d.key" :data-lv="d.lv" :title="`${d.key} · ${d.n}`" />
        </div>
      </section>

      <section class="fcp-tools">
        <GlassButton :icon="RotateCcw" :label="t('common.refresh')" @click="reload" />
        <GlassButton :icon="ExternalLink" :label="t('card.flashcard.openInSiYuan')" @click="openSiYuan" />
      </section>
    </aside>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡详情：卡包切换、今日进度、留存曲线、复习热力格。
 * 卡与评分都走思源原生 riff 接口，本地只记流水用来画图。
 */
import { computed, onMounted, ref } from "vue"
import { GlassButton } from "@/ui/controls"
import { ExternalLink, RotateCcw } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { openDoc } from "@/core/quickdocs"
import { deckList, flashOf, loadDue, rateOf, recentDays, retentionCurve, streakOf, todayCount, type RiffCard } from "./flashcard"
import FlashcardCard from "./FlashcardCard.vue"

const props = defineProps<{ mode?: string; uid?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)

const decks = ref<{ id: string; name: string; count: number }[]>([])
const cards = ref<RiffCard[]>([])

async function reload() {
  decks.value = await deckList().catch(() => [])
  cards.value = await loadDue(state.deckID || "").catch(() => [])
}

function pickDeck(id: string) {
  state.deckID = id
  void reload()
}

function openSiYuan() {
  const first = cards.value[0]
  if (first) void openDoc(first.cardID)
}

onMounted(reload)

const week = computed(() => rateOf(state, 7))
const heat = computed(() => {
  const days = recentDays(state, 70)
  const max = Math.max(1, ...days.map((d) => d.easy + d.again))
  return days.map((d) => {
    const n = d.easy + d.again
    return { key: d.key, n, lv: n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)) }
  })
})

/** 留存曲线：14 天，横向 0–140，纵向 46 高（0% 在底） */
const curvePath = computed(() => {
  const pts = retentionCurve(state)
  if (!pts.length) return ""
  return pts.map((p, i) => `${i === 0 ? "M" : "L"}${(p.x / 14) * 140},${46 - (p.y / 100) * 42}`).join(" ")
})
const curveNote = computed(() => {
  const pts = retentionCurve(state)
  return pts.length ? t("card.flashcard.curveTip", { d1: pts[1]?.y ?? 0, d7: pts[7]?.y ?? 0 }) : t("card.flashcard.curveEmpty")
})
</script>

<style scoped>
.fcp {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: var(--desk-detail-pad, 20px);
  gap: 18px;
}
.fcp-stage {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  position: relative;
}
.fcp-side {
  flex: 0 0 300px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding-left: 20px;
  border-left: 1px solid color-mix(in srgb, var(--c-border) 60%, transparent);
  overflow: auto;
}
.fcp-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fcp-head b {
  font-size: 13px;
}
.fcp-head span {
  font-size: 10.5px;
  color: var(--c-text-3);
}

/* 卡包切换 */
.fcp-decks {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.fcp-decks button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c-text) 6%, transparent);
  color: var(--c-text-3);
  font-size: 10px;
  cursor: pointer;
}
.fcp-decks button.is-on {
  background: color-mix(in srgb, var(--c-primary) 20%, transparent);
  color: var(--c-text);
}
.fcp-decks i {
  font-style: normal;
  font-size: 9px;
  opacity: 0.7;
}

.fcp-kpi {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.fcp-kpi div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.fcp-kpi b {
  font-size: 22px;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.fcp-kpi b i {
  font-style: normal;
  font-size: 11px;
  color: var(--c-text-3);
}
.fcp-kpi span {
  font-size: 9.5px;
  color: var(--c-text-3);
}
.fcp-track {
  display: block;
  height: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c-text) 10%, transparent);
  overflow: hidden;
}
.fcp-track i {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--fc-easy);
  transition: width 0.25s ease;
}

.fcp-block {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.fcp-cap {
  font-size: 9.5px;
  color: var(--c-text-3);
}
.fcp-curve {
  width: 100%;
  height: 46px;
}
.fcp-note {
  font-size: 9px;
  color: var(--c-text-3);
}

/* 热力格：10 周 × 7 天 */
/* 10 列 × 7 行：一列一周，格子里是当天的复习量 */
.fcp-heat {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  grid-template-rows: repeat(7, 1fr);
  grid-auto-flow: column;
  gap: 2px;
}
.fcp-heat i {
  aspect-ratio: 1;
  border-radius: 2px;
  background: color-mix(in srgb, var(--c-text) 7%, transparent);
}
.fcp-heat i[data-lv="1"] {
  background: color-mix(in srgb, var(--fc-easy) 30%, transparent);
}
.fcp-heat i[data-lv="2"] {
  background: color-mix(in srgb, var(--fc-easy) 52%, transparent);
}
.fcp-heat i[data-lv="3"] {
  background: color-mix(in srgb, var(--fc-easy) 74%, transparent);
}
.fcp-heat i[data-lv="4"] {
  background: var(--fc-easy);
}

.fcp-tools {
  display: flex;
  gap: 8px;
  margin-top: auto;
}
</style>
