<template>
  <div class="bs-panel">
    <BookShelfCard :rows="rows" :uid="`${uid || 'panel'}-panel`" />
  </div>
</template>

<script setup lang="ts">
/**
 * 书架详情：3–4 排书架铺满弹窗，一屏能看更多书。
 * 复用卡片本体（`rows` 控制排数），点封面仍然直接开书。
 */
import { computed } from "vue"
import BookShelfCard from "./BookShelfCard.vue"

const props = defineProps<{ mode?: string; uid?: string }>()

/* 弹窗高 560px 左右：4 排刚好不挤，窄窗口退到 3 排 */
const rows = computed(() => (window.innerHeight >= 760 ? 4 : 3))
</script>

<style scoped>
.bs-panel {
  position: absolute;
  inset: 0;
  min-height: 0;
}
.bs-panel :deep(.bs-card) {
  height: 100%;
}
</style>
