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

      <!-- 多格或空态时末位留给「打开卡片」；2×2 单格且已有快捷方式时直接整格作为快捷按钮 -->
      <button v-if="showMore" class="desk-slot ariaLabel" type="button" data-position="north" data-tooltip-encoding="none" :aria-label="t('card.shortcut.openCard')">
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
import { computed, onMounted, ref, watchEffect } from "vue"
import { Ellipsis } from "lucide-vue-next"
import { randomCoverUrl } from "@/core/image"
import { t } from "@/core/i18n"
import { getCard } from "@/core/registry"
import { gridUnits } from "@/core/sizing"
import { setCaption } from "@/core/store"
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
const all = computed<Shortcut[]>(() => enabledShortcuts(state))
/* 2×2 单格且已有快捷方式时直接整格运行第 1 个（点击卡片下方标题可打开配置弹窗）；其余多格保留末位「打开卡片」 */
const singleAction = computed(() => g.value.count === 1 && all.value.length > 0)
const showMore = computed(() => !singleAction.value)
const items = computed<Shortcut[]>(() => all.value.slice(0, singleAction.value ? 1 : Math.max(0, g.value.count - 1)))
const blanks = computed(() => Math.max(0, g.value.count - items.value.length - (showMore.value ? 1 : 0)))

/* 2×2 单快捷方式时，下方标题直接显示该快捷方式名称；放大后自动恢复默认标题 */
watchEffect(() => setCaption(props.uid || "shortcut", singleAction.value ? items.value[0]?.label || "" : ""))
</script>
