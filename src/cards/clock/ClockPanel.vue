<template>
  <div class="clk-panel">
    <div class="clk-stage desk-content-surface">
      <FlipClock />
    </div>
  </div>
</template>

<script setup lang="ts">
import "./ClockPanel.css"
/**
 * 时钟详情：翻页数字保留钟表结构，舞台使用共享内容表面。
 */
import FlipClock from "./FlipClock.vue"
</script>

