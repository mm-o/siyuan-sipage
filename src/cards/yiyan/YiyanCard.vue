<template>
  <PhotoCardShell :series="series" :detail="isDetail" :layout="activeLayout">
    <template #detail>
      <div class="desk-detail-body desk-seq">
        <p class="desk-detail-quote desk-chars">
          <span v-for="(ch, i) in chars" :key="i" :style="{ '--i': i }">{{ ch }}</span>
        </p>
        <p v-if="quote.from" class="desk-detail-author">{{ quote.from }}</p>
      </div>
    </template>

    <template #actions>
      <GlassButton :icon="Heart" :label="liked ? t('card.yiyan.unlike') : t('card.yiyan.like')" :active="liked" @click="liked = !liked" />
      <GlassButton :icon="copied ? Check : Copy" :label="t('common.copy')" @click="copy" />
    </template>

    <p class="desk-photo-text desk-chars">
      <span v-for="(ch, i) in chars" :key="i" :style="{ '--i': i }">{{ ch }}</span>
    </p>
    <p v-if="quote.from" class="desk-photo-sub">{{ quote.from }}</p>
  </PhotoCardShell>
</template>

<script setup lang="ts">
/**
 * 每日一言：复用 PhotoCardShell 与 core/daily，卡片与详情共享同一句与同一张图。
 */
import { computed, ref } from "vue"
import { Check, Copy, Heart } from "lucide-vue-next"
import { GlassButton, copyText } from "@/ui/controls"
import PhotoCardShell from "@/ui/PhotoCardShell.vue"
import { dailySeries } from "@/core/daily"
import { API_BASE } from "@/core/api"
import { getCard } from "@/core/registry"
import { resolveLayout } from "@/core/sizing"
import { t } from "@/core/i18n"

const props = withDefaults(defineProps<{ size?: string; w?: number; h?: number; layout?: string; mode?: "card" | "detail" }>(), {
  mode: "card",
})

interface Quote {
  hitokoto: string
  from: string
}

const series = dailySeries<Quote>("yiyan", {
  initial: { hitokoto: t("card.yiyan.loading"), from: "" },
  load: async () => {
    try {
      const res = await fetch(`${API_BASE}/yiyan/random`, { headers: { accept: "application/json" } })
      const json = await res.json()
      const d = json?.data
      return d?.hitokoto ? { hitokoto: d.hitokoto, from: d.from || "" } : null
    } catch {
      return { hitokoto: t("card.yiyan.loadFailed"), from: "" }
    }
  },
})

const chars = computed(() => [...(series.item.value?.hitokoto ?? "")])
const quote = series.item
const isDetail = computed(() => props.mode === "detail")
const activeLayout = computed(() => props.layout || resolveLayout(getCard("yiyan")?.sizing, props.w ?? 10, props.h ?? 6))

const liked = ref(false)
const copied = ref(false)

async function copy() {
  const text = quote.value.from ? `${quote.value.hitokoto} —— ${quote.value.from}` : quote.value.hitokoto
  await copyText(text)
  copied.value = true
  setTimeout(() => (copied.value = false), 1200)
}
</script>
