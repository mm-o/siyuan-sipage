<template>
  <div v-if="failed" class="desk-empty card-error" data-state="error">
    <span>{{ t("common.loadError") }}</span>
    <GlassButton text :icon="RotateCcw" :label="t('common.retry')" @click="retry" />
  </div>
  <div v-else :key="attempt" class="card-boundary">
    <slot />
  </div>
</template>

<script setup lang="ts">
/**
 * 卡片错误边界（`CARD-SYSTEM.md` §6）
 *
 * 单张卡渲染时抛错只降级它自己：显示一句人话 + 重试，其余卡片照常工作。
 * 没有这一层时，一个卡 Ri 抛错会让整个桌面（同一个 createApp）白掉。
 */
import { onErrorCaptured, ref } from "vue"
import { RotateCcw } from "lucide-vue-next"
import { GlassButton } from "@/ui/controls"
import { t } from "@/core/i18n"

const failed = ref(false)
const attempt = ref(0)

function retry() {
  failed.value = false
  attempt.value += 1
}

/* 返回 false：错误不再向上冒泡到 createApp 的全局处理器 */
onErrorCaptured(() => {
  failed.value = true
  return false
})
</script>

<style scoped>
.card-boundary {
  width: 100%;
  height: 100%;
  min-height: 0;
}

.card-error {
  gap: var(--desk-sp-1h);
  font-size: var(--desk-fs-caption);
}
</style>
