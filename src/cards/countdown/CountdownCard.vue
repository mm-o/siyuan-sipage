<template>
  <div class="cd-card" :class="`is-${size}`">
    <div class="cd-body" :class="{ 'no-rows': !rows.length }">
      <template v-if="hero">
        <!-- 主事件：封面 + 标题 + 还剩/已经 + 大数字（对齐 iTab 的 .dma-hero） -->
        <article class="cd-hero" :style="{ backgroundImage: coverStyleOf(hero.event) }">
          <p class="cd-hero-title">
            {{ hero.event.title }}<span class="cd-hero-prefix">{{ hero.prefix }}</span>
          </p>
          <p class="cd-hero-days">
            <b>{{ hero.value }}</b><em>{{ hero.unit }}</em>
          </p>
          <p v-if="plan.date" class="cd-hero-date">{{ hero.dateText }}</p>
        </article>

        <!-- 其余事件：图标块 + 标题 + 日期 + 数字（对齐 .dma-row） -->
        <ul v-if="plan.rows" class="cd-rows desk-seq">
          <li v-for="item in rows" :key="item.event.id" class="cd-row desk-content-surface">
            <span class="cd-tile" :style="{ background: softOf(categoryOf(item.event.category).color), color: categoryOf(item.event.category).color }">
              <component :is="categoryOf(item.event.category).icon" :size="18" :stroke-width="1.9" />
            </span>
            <span class="cd-row-main">
              <span class="cd-row-title">{{ item.event.title }}</span>
              <span class="cd-row-date">{{ item.dateText }}</span>
            </span>
            <span class="cd-row-days">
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
 * 倒数日卡片
 *
 * 视觉对齐 iTab 的 daysMatter：封面压暗 + 白字的主事件块（标题 / 还剩·已经 / 大数字 / 目标日），
 * 其余事件是「图标块 + 标题日期 + 数字」的列表行，卡面交由框架提供。
 * 按尺寸裁块，不缩外框。
 *
 *   1x1  主事件：标题 + 数字
 *   2x1  主事件横排：标题 + 数字 + 日期
 *   2x2  主事件 + 2 行
 *   4x2  左侧主事件、右侧 3 行
 *   2x4  主事件 + 5 行
 */
import { watchEffect, computed  } from "vue"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"
import { countdown } from "@/core/store"
import { categoryOf, coverStyleOf, sortViews, softOf } from "./countdown"
import "./CountdownCard.css"
const props = withDefaults(defineProps<{ size?: string; w?: number; h?: number; uid?: string }>(), { size: "2x2", w: 4, h: 2 })

interface Plan {
  /** 显示目标日 */
  date: boolean
  /** 列表最多几行（0 = 不显示列表） */
  rows: number
}

/**
 * 版式表按「形状档 + 大卡」取，不按精确格数：
 * 之前用 "4x2" 这种键，卡片拖成 8x4 就取不到 → 退回默认。
 */
const plan = computed<Plan>(() => {
  const w = props.w ?? 4
  const h = props.h ?? 2
  const ratio = w / h
  const big = w * h >= 8
  if (w * h <= 2) return { date: false, rows: 0 }
  if (ratio >= 1.6) return { date: true, rows: big ? 3 : 0 }
  return { date: true, rows: big ? 5 : 2 }
})

const ordered = computed(() => sortViews(countdown.events))
const hero = computed(() => ordered.value[0] ?? null)

/* 标题：事件名（卡片内部不再占一行） */
watchEffect(() => {
  const h = hero.value
  if (h) setCaption(props.uid || "countdown", h.event.title || t("card.countdown.name"))
})
const rows = computed(() => (plan.value.rows ? ordered.value.slice(1, 1 + plan.value.rows) : []))
</script>

