<template>
  <div class="fcp desk-seq desk-panel-row">
    <!-- 左栏：独立玻璃舞台（立体牌堆 + 底部快捷动作） -->
    <section class="fcp-stage desk-pane is-left">
      <div class="fcp-deck-wrap">
        <FlashcardCard :uid="uid" mode="detail" />
      </div>
      <footer class="fcp-stage-foot">
        <span class="fcp-stage-stat desk-num">{{ t("card.flashcard.panelStat", { n: rt.stats.dueNow }) }} · {{ t("card.flashcard.totalCards", { n: rt.stats.total }) }}</span>
        <div class="fcp-tools">
          <GlassButton :icon="RotateCcw" :label="t('common.refresh')" @click="reload" />
          <GlassButton :icon="ExternalLink" :label="t('card.flashcard.openInSiYuan')" @click="openSiYuan" />
        </div>
      </footer>
    </section>

    <!-- 右栏：独立玻璃统计面板（FSRS 全量统计仪表盘） -->
    <aside class="fcp-side desk-pane is-right">
      <header class="fcp-head">
        <b>{{ t("card.flashcard.panelTitle") }}</b>
        <span class="fcp-total desk-num">{{ t("card.flashcard.totalCards", { n: rt.stats.total }) }}</span>
      </header>

      <!-- 卡包切换：思源复习集 + 全部 -->
      <section class="fcp-decks">
        <button
          v-for="d in rt.decks"
          :key="d.id"
          type="button"
          :class="{ 'is-on': state.deckID === d.id }"
          @click="pickDeck(d.id)"
        >
          <span>{{ d.name }}</span>
        </button>
      </section>

      <!-- 4 格核心 KPI：今日复习 / 当前待学 / 连续天数 / 7 日留存 -->
      <section class="fcp-kpi">
        <div class="fcp-kpi-box">
          <b class="desk-num">{{ todayReviewed }}<i>/{{ state.goal }}</i></b>
          <span>{{ t("card.flashcard.kpiToday") }}</span>
        </div>
        <div class="fcp-kpi-box">
          <b class="desk-num is-accent">{{ stats.dueNow }}</b>
          <span>{{ t("card.flashcard.kpiDue") }}</span>
        </div>
        <div class="fcp-kpi-box">
          <b class="desk-num">{{ streakOf(state) }}</b>
          <span>{{ t("card.flashcard.kpiStreak") }}</span>
        </div>
        <div class="fcp-kpi-box">
          <b class="desk-num">{{ week === null ? "—" : `${week}%` }}</b>
          <span>{{ t("card.flashcard.kpiWeek") }}</span>
        </div>
      </section>

      <span class="fcp-track"><i :style="{ width: `${Math.min(100, (todayReviewed / state.goal) * 100)}%` }" /></span>

      <!-- FSRS 卡库四态分布 -->
      <section class="fcp-block">
        <div class="fcp-cap-row">
          <p class="fcp-cap">{{ t("card.flashcard.stateTitle") }}</p>
          <span v-if="stats.suspended" class="fcp-sub">{{ t("card.flashcard.state.suspended", { n: stats.suspended }) }}</span>
        </div>
        <div class="fcp-bar">
          <i v-for="seg in stateSegments" :key="seg.key" :data-s="seg.key" :style="{ width: `${seg.pct}%` }" :title="`${seg.label} ${seg.count}`" />
        </div>
        <div class="fcp-legend">
          <span v-for="seg in stateSegments" :key="seg.key" class="fcp-leg-item">
            <i :data-s="seg.key" />{{ seg.label }}<b class="desk-num">{{ seg.count }}</b>
          </span>
        </div>
      </section>

      <!-- FSRS 记忆健康指标 -->
      <section class="fcp-block">
        <p class="fcp-cap">{{ t("card.flashcard.fsrsTitle") }}</p>
        <div class="fcp-fsrs">
          <div>
            <span>{{ t("card.flashcard.fsrsMature") }}</span>
            <b class="desk-num">{{ stats.mature }}</b>
          </div>
          <div>
            <span>{{ t("card.flashcard.fsrsStability") }}</span>
            <b class="desk-num">{{ stats.avgStability === null ? "—" : t("card.flashcard.unitDay", { n: stats.avgStability }) }}</b>
          </div>
          <div>
            <span>{{ t("card.flashcard.fsrsDifficulty") }}</span>
            <b class="desk-num">{{ stats.avgDifficulty === null ? "—" : `${stats.avgDifficulty}/10` }}</b>
          </div>
          <div>
            <span>{{ t("card.flashcard.fsrsReps") }}</span>
            <b class="desk-num">{{ stats.totalReps }}<i v-if="stats.totalLapses"> / -{{ stats.totalLapses }}</i></b>
          </div>
        </div>
      </section>

      <!-- 未来 7 天到期负荷柱状图 -->
      <section class="fcp-block">
        <div class="fcp-cap-row">
          <p class="fcp-cap">{{ t("card.flashcard.forecastTitle") }}</p>
          <span class="fcp-sub desk-num">{{ t("card.flashcard.forecastTotal", { n: forecastTotal }) }}</span>
        </div>
        <div class="fcp-bars">
          <div v-for="(d, i) in stats.forecast" :key="d.key" class="fcp-col" :title="`${d.key} · ${d.count}`">
            <span class="fcp-col-val desk-num">{{ d.count || "" }}</span>
            <span class="fcp-col-track">
              <i :class="{ 'is-today': i === 0 }" :style="{ height: `${Math.max(d.count ? 14 : 4, Math.round((d.count / forecastMax) * 100))}%` }" />
            </span>
            <span class="fcp-col-lab">{{ d.label }}</span>
          </div>
        </div>
      </section>

      <!-- 留存曲线（优先使用 FSRS 平均稳定度） -->
      <section class="fcp-block">
        <p class="fcp-cap">{{ t("card.flashcard.curve") }}</p>
        <svg class="fcp-curve" viewBox="0 0 140 42" preserveAspectRatio="none" aria-hidden="true">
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
    </aside>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡详情：全站统一双栏玻璃面板（左栏立体牌堆 + 右栏 FSRS 全量统计仪表盘）。
 */
import { computed, onMounted } from "vue"
import { GlassButton } from "@/ui/controls"
import { ExternalLink, RotateCcw } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { openDoc } from "@/core/quickdocs"
import {
  flashOf,
  rateOf,
  recentDays,
  retentionCurve,
  runtimeOf,
  streakOf,
  syncFlashRuntime,
  todayCount,
  type CardStage,
} from "./flashcard"
import FlashcardCard from "./FlashcardCard.vue"

const props = defineProps<{ mode?: string; uid?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)
const rt = runtimeOf(uid)
const stats = computed(() => rt.stats)

function reload() {
  void syncFlashRuntime(uid, { force: true, withDecks: true })
}

function pickDeck(id: string) {
  state.deckID = id
  void syncFlashRuntime(uid, { force: true, withDecks: true })
}

function openSiYuan() {
  const first = rt.cards[0]
  if (first) void openDoc(first.blockID || first.cardID)
}

onMounted(() => void syncFlashRuntime(uid, { withDecks: true }))

const todayReviewed = computed(() => Math.max(todayCount(state), stats.value.reviewedTodayApi))
const week = computed(() => rateOf(state, 7))

const STAGES: CardStage[] = ["new", "learning", "review", "relearning"]
const stateSegments = computed(() => {
  const active = Math.max(1, stats.value.total - stats.value.suspended)
  return STAGES.map((key) => {
    const count = stats.value.byState[key]
    return { key, label: t(`card.flashcard.state.${key}`), count, pct: Math.round((count / active) * 100) }
  })
})

const forecastTotal = computed(() => stats.value.forecast.reduce((n, d) => n + d.count, 0))
const forecastMax = computed(() => Math.max(1, ...stats.value.forecast.map((d) => d.count)))

const heat = computed(() => {
  const days = recentDays(state, 70)
  const max = Math.max(1, ...days.map((d) => d.easy + d.again))
  return days.map((d) => {
    const n = d.easy + d.again
    return { key: d.key, n, lv: n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)) }
  })
})

const curvePoints = computed(() => retentionCurve(state, stats.value.avgStability))
const curvePath = computed(() => {
  const pts = curvePoints.value
  if (!pts.length) return ""
  return pts.map((p, i) => `${i === 0 ? "M" : "L"}${(p.x / 14) * 140},${42 - (p.y / 100) * 38}`).join(" ")
})
const curveNote = computed(() => {
  const pts = curvePoints.value
  return pts.length ? t("card.flashcard.curveTip", { d1: pts[1]?.y ?? 0, d7: pts[7]?.y ?? 0 }) : t("card.flashcard.curveEmpty")
})
</script>

<style scoped>
.fcp {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  gap: var(--desk-detail-gap, 14px);
}

.fcp-stage {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: var(--desk-detail-pad, 18px);
  gap: 10px;
}

.fcp-deck-wrap {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  position: relative;
}

.fcp-stage-foot {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--c-border) 50%, transparent);
}

.fcp-stage-stat {
  font-size: 11px;
  color: var(--c-text-3);
}

.fcp-tools {
  display: flex;
  gap: 6px;
}

.fcp-side {
  flex: 0 0 340px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  padding: var(--desk-detail-pad, 18px);
  overflow: auto;
  scrollbar-width: none;
}
.fcp-side::-webkit-scrollbar { display: none; }

.fcp-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.fcp-head b { font-size: 14px; }
.fcp-total { font-size: 11px; font-weight: 600; color: var(--c-text-3); }

/* 卡包切换 */
.fcp-decks { display: flex; flex-wrap: wrap; gap: 5px; }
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
  font-size: 10.5px;
  cursor: pointer;
}
.fcp-decks button.is-on {
  background: color-mix(in srgb, var(--c-primary) 20%, transparent);
  color: var(--c-text);
  font-weight: 600;
}
.fcp-decks i { font-style: normal; font-size: 9px; opacity: 0.7; }

/* 4 格核心 KPI */
.fcp-kpi {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.fcp-kpi-box {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border-radius: var(--c-radius-sm, 10px);
  background: color-mix(in srgb, var(--c-text) 5%, transparent);
}
.fcp-kpi-box b { font-size: 20px; line-height: 1.15; }
.fcp-kpi-box b.is-accent { color: var(--c-accent); }
.fcp-kpi-box b i { font-style: normal; font-size: 11px; color: var(--c-text-3); }
.fcp-kpi-box span { font-size: 10px; color: var(--c-text-3); }

.fcp-track {
  display: block;
  flex: none;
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

.fcp-block { display: flex; flex-direction: column; gap: 6px; }
.fcp-cap-row { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
.fcp-cap { margin: 0; font-size: 10.5px; font-weight: 600; color: var(--c-text-2); }
.fcp-sub { font-size: 10px; color: var(--c-text-3); }

/* FSRS 四态堆叠条 */
.fcp-bar {
  display: flex;
  gap: 2px;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: color-mix(in srgb, var(--c-text) 8%, transparent);
}
.fcp-bar i { display: block; height: 100%; transition: width 0.25s ease; }
.fcp-bar i[data-s="new"], .fcp-leg-item i[data-s="new"] { background: var(--fc-good); }
.fcp-bar i[data-s="learning"], .fcp-leg-item i[data-s="learning"] { background: var(--fc-hard); }
.fcp-bar i[data-s="review"], .fcp-leg-item i[data-s="review"] { background: var(--fc-easy); }
.fcp-bar i[data-s="relearning"], .fcp-leg-item i[data-s="relearning"] { background: var(--fc-again); }

.fcp-legend {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px 10px;
}
.fcp-leg-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10.5px;
  color: var(--c-text-3);
}
.fcp-leg-item i { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.fcp-leg-item b { margin-left: auto; color: var(--c-text); font-weight: 600; }

/* FSRS 记忆健康指标 */
.fcp-fsrs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
}
.fcp-fsrs div {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  border-radius: var(--c-radius-sm, 8px);
  background: color-mix(in srgb, var(--c-text) 4%, transparent);
}
.fcp-fsrs span { font-size: 10px; color: var(--c-text-3); }
.fcp-fsrs b { font-size: 13px; color: var(--c-text); }
.fcp-fsrs b i { font-style: normal; font-size: 10px; color: var(--fc-again); }

/* 未来 7 天到期柱状图 */
.fcp-bars {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 5px;
  height: 70px;
  align-items: end;
}
.fcp-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  height: 100%;
}
.fcp-col-val { font-size: 9px; color: var(--c-text-3); min-height: 11px; }
.fcp-col-track {
  flex: 1 1 0;
  display: flex;
  align-items: flex-end;
  width: 100%;
  border-radius: 4px;
  background: color-mix(in srgb, var(--c-text) 6%, transparent);
  overflow: hidden;
}
.fcp-col-track i {
  display: block;
  width: 100%;
  border-radius: 4px 4px 0 0;
  background: color-mix(in srgb, var(--c-accent) 70%, transparent);
  transition: height 0.25s ease;
}
.fcp-col-track i.is-today { background: var(--c-accent); }
.fcp-col-lab { font-size: 9px; color: var(--c-text-3); white-space: nowrap; }

.fcp-curve { width: 100%; height: 42px; }
.fcp-note { margin: 0; font-size: 9.5px; color: var(--c-text-3); }

/* 热力格：10 列 × 7 行 */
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
.fcp-heat i[data-lv="1"] { background: color-mix(in srgb, var(--fc-easy) 30%, transparent); }
.fcp-heat i[data-lv="2"] { background: color-mix(in srgb, var(--fc-easy) 52%, transparent); }
.fcp-heat i[data-lv="3"] { background: color-mix(in srgb, var(--fc-easy) 74%, transparent); }
.fcp-heat i[data-lv="4"] { background: var(--fc-easy); }
</style>
