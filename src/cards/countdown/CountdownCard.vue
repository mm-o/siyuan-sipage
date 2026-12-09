<template>
  <div class="cd-card desk-card-bleed" :data-layout="mode">
    <div class="cd-body" :class="{ 'no-rows': !rows.length }">
      <template v-if="hero">
        <article class="cd-hero" :style="{ backgroundImage: coverStyleOf(hero.event) }">
          <p class="cd-hero-title desk-ellipsis">
            {{ hero.event.title }}<span class="cd-hero-prefix">{{ hero.prefix }}</span>
          </p>
          <p class="cd-hero-days desk-num">
            <b>{{ hero.value }}</b><em>{{ hero.unit }}</em>
          </p>
          <p v-if="plan.date" class="cd-hero-date desk-ellipsis">{{ hero.dateText }}</p>
        </article>

        <!-- 按需挂载：小尺寸下不渲染列表 DOM -->
        <ul v-if="rows.length" class="cd-rows desk-list-reset desk-seq">
          <li v-for="item in rows" :key="item.event.id" class="cd-row desk-content-surface">
            <span class="cd-tile" :style="{ background: softOf(categoryOf(item.event.category).color), color: categoryOf(item.event.category).color }">
              <component :is="categoryOf(item.event.category).icon" :size="18" :stroke-width="1.9" />
            </span>
            <span class="cd-row-main">
              <span class="cd-row-title desk-ellipsis">{{ item.event.title }}</span>
              <span class="cd-row-date desk-ellipsis">{{ item.dateText }}</span>
            </span>
            <span class="cd-row-days desk-num">
              <em>{{ item.prefix }}</em><b>{{ item.value }}</b><em>{{ item.unit }}</em>
            </span>
          </li>
        </ul>
      </template>

      <div v-else class="cd-empty" data-state="empty">
        <p>{{ t("card.countdown.empty") }}</p>
        <p class="cd-empty-hint">{{ t("card.countdown.emptyHint") }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 倒数日卡片：按二维格数决定是否挂载列表与排布方向，消除旧粗网格 is-big 误判。
 */
import { watchEffect, computed } from "vue"
import { setCaption, countdown } from "@/core/store"
import { t } from "@/core/i18n"
import { categoryOf, coverStyleOf, sortViews, softOf } from "./countdown"
import "./CountdownCard.css"

const props = withDefaults(defineProps<{ size?: string; w?: number; h?: number; layout?: string; uid?: string }>(), { size: "7x6", w: 7, h: 6 })

const mode = computed(() => {
  const w = props.w ?? 7
  const h = props.h ?? 6
  if (w < 6 || h < 5) return w / Math.max(1, h) >= 1.5 ? "strip" : "solo"
  return w >= h * 1.35 ? "split-h" : "split-v"
})

const plan = computed(() => {
  if (mode.value === "solo") return { date: (props.h ?? 6) >= 4, rows: 0 }
  if (mode.value === "strip") return { date: true, rows: 0 }
  if (mode.value === "split-h") return { date: true, rows: 3 }
  return { date: true, rows: (props.h ?? 6) >= 8 ? 5 : 2 }
})

const ordered = computed(() => sortViews(countdown.events))
const hero = computed(() => ordered.value[0] ?? null)

watchEffect(() => {
  const h = hero.value
  if (h) setCaption(props.uid || "countdown", h.event.title || t("card.countdown.name"))
})
const rows = computed(() => (plan.value.rows ? ordered.value.slice(1, 1 + plan.value.rows) : []))
</script>
