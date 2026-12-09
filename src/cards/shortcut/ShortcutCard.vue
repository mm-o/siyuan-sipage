<template>
  <div class="desk-slot-card" :style="bgStyle">
    <div class="desk-slot-grid desk-seq" :style="{ '--cols': g.cols, '--rows': g.rows }">
      <button
        v-for="(s, i) in items"
        :key="i"
        class="desk-slot ariaLabel"
        type="button"
        data-position="north"
        data-tooltip-encoding="none"
        :aria-label="s?.label"
        @click.stop="runShortcut(s)"
      >
        <span class="desk-slot-ic">
          <svg v-if="sprite" aria-hidden="true"><use :xlink:href="'#' + s.icon" /></svg>
          <component :is="s.fallback" v-else :size="18" :stroke-width="1.7" />
        </span>
      </button>

      <!-- 紧跟最后一个图标：打开卡片 -->
      <button class="desk-slot ariaLabel" type="button" data-position="north" data-tooltip-encoding="none" :aria-label="t('card.shortcut.openCard')">
        <span class="desk-slot-ic is-open"><Ellipsis :size="18" :stroke-width="1.9" /></span>
      </button>

      <button v-for="n in blanks" :key="'b' + n" class="desk-slot" type="button" disabled />
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 快捷方式卡（单元步长型 grid：2×2 格一个图标，不限制长宽比）
 */
import { computed, onMounted, ref } from "vue"
import { Ellipsis } from "lucide-vue-next"
import { randomCoverUrl } from "@/core/image"
import { t } from "@/core/i18n"
import { getCard } from "@/core/registry"
import { gridUnits } from "@/core/sizing"
import { enabledShortcuts, runShortcut, shortcutOf, useSprite, type Shortcut } from "./shortcut"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string; uid?: string }>()

const cover = ref("")
const bgStyle = computed(() => (cover.value ? { backgroundImage: `url(${cover.value})` } : {}))

onMounted(() => {
  void randomCoverUrl().then((url) => (cover.value = url))
})

const sprite = useSprite()
/* 每张卡一份：同一张卡放多张，各配各的图标 */
const state = shortcutOf(props.uid || "shortcut")
const g = computed(() => gridUnits(getCard("shortcut")?.sizing, props.w ?? 2, props.h ?? 2))
/* 内容占前 count−1 个槽位，末位留给「打开卡片」 */
const items = computed<Shortcut[]>(() => enabledShortcuts(state).slice(0, Math.max(0, g.value.count - 1)))
const blanks = computed(() => Math.max(0, g.value.count - items.value.length - 1))
</script>
