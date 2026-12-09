<template>
  <div class="desk-photo-card" :class="{ 'desk-detail': detail, 'on-photo': detail }" :data-layout="layout">
    <!-- 背景：卡片与详情共用同一张图 -->
    <div class="desk-photo" :class="{ 'is-detail': detail }" :style="bgStyle" />

    <!-- 详情态：玻璃面板 + 自定义正文 + 统一翻页与换图动作条 -->
    <div v-if="detail" class="desk-detail-panel">
      <slot name="detail" />

      <div class="desk-detail-foot">
        <SeriesNav :series="series" />
        <div class="desk-fab" data-no-expand>
          <slot name="actions" />
          <GlassButton :icon="ImageIcon" :label="t('common.shuffleCover')" @click="series.shuffleCover" />
        </div>
      </div>
    </div>

    <!-- 卡片态：正文垂直居中 + 可选悬浮控件 -->
    <div v-else class="desk-photo-body">
      <slot />
    </div>

    <slot v-if="!detail" name="overlay" />
  </div>
</template>

<script setup lang="ts">
/**
 * 图文内容卡公共外壳（english / yiyan / shici 共用）
 *
 * 统一背景渲染、卡片态/详情态切换、SeriesNav 翻页与换图按钮，
 * 以及 data-layout 驱动的统一字号与行数裁切，各卡只需关心自身文案与独有动作。
 */
import { computed } from "vue"
import { Image as ImageIcon } from "lucide-vue-next"
import { GlassButton, SeriesNav, photoBg } from "@/ui/controls"
import { t } from "@/core/i18n"

const props = defineProps<{
  series: { cover: { value: string }; shuffleCover: () => void; step: (dir: "prev" | "next") => Promise<void> }
  detail?: boolean
  layout?: string
}>()

const bgStyle = computed(() => photoBg(props.series.cover.value))
</script>
