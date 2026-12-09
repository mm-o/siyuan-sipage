<template>
  <PhotoCardShell :series="series" :detail="isDetail" :layout="activeLayout">
    <template #detail>
      <header class="sc-head">
        <p class="desk-detail-quote sc-title">{{ poem.title || t("common.loading") }}</p>
        <p class="desk-detail-meta">{{ byline }}</p>
      </header>

      <Chips v-model="tab" :options="TABS" tone="on-photo" class="sc-tabs" />

      <div class="desk-detail-body sc-detail-body">
        <div v-if="tab === 'content'" class="sc-verses desk-seq">
          <p v-for="(line, i) in contentLines" :key="i" class="sc-verse">{{ line }}</p>
        </div>
        <p v-else-if="tab === 'translate'" class="desk-detail-text">{{ poem.translate || t("card.shici.noTranslate") }}</p>
        <template v-else>
          <p class="desk-detail-text">{{ poem.annotation || poem.note || t("card.shici.noAnnotation") }}</p>
          <div v-if="poem.tags?.length" class="sc-tags">
            <span v-for="tag in poem.tags" :key="tag" class="sc-tag">{{ tag }}</span>
          </div>
        </template>
      </div>
    </template>

    <template #actions>
      <GlassButton :icon="copied ? Check : Copy" :label="t('card.shici.copyAll')" @click="copyPoem" />
    </template>

    <header class="sc-head">
      <p class="desk-photo-title desk-ellipsis">{{ poem.title || t("common.loading") }}</p>
      <p v-if="byline && activeLayout !== 'compact'" class="desk-photo-meta desk-ellipsis">{{ byline }}</p>
    </header>
    <p class="desk-photo-text sc-lines desk-chars is-fast">
      <span v-for="(ch, i) in [...previewText]" :key="i" :style="{ '--i': i }">{{ ch }}</span>
    </p>
  </PhotoCardShell>
</template>

<script setup lang="ts">
/**
 * 每日诗词：复用 PhotoCardShell 与 core/daily，详情支持正文/译文/注释三标签切换。
 */
import { computed, ref } from "vue"
import { Check, Copy } from "lucide-vue-next"
import { Chips, GlassButton, copyText } from "@/ui/controls"
import PhotoCardShell from "@/ui/PhotoCardShell.vue"
import { dailySeries } from "@/core/daily"
import { API_BASE } from "@/core/api"
import { getCard } from "@/core/registry"
import { resolveLayout } from "@/core/sizing"
import { pad } from "@/core/util"
import { t } from "@/core/i18n"
import "./ShiciCard.css"

const props = withDefaults(defineProps<{ size?: string; w?: number; h?: number; layout?: string; mode?: "card" | "detail" }>(), {
  mode: "card",
})

interface Poem {
  title: string
  author: string
  dynasty: string
  content: string
  translate: string
  annotation: string
  note?: string
  tags?: string[]
}

const TABS = [
  { label: t("card.shici.tabContent"), value: "content" },
  { label: t("card.shici.tabTranslate"), value: "translate" },
  { label: t("card.shici.tabNote"), value: "annotation" },
]

const series = dailySeries<Poem>("shici", {
  initial: { title: "", author: "", dynasty: "", content: "", translate: "", annotation: "" },
  load: async (offset) => {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    try {
      const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
      const res = await fetch(`${API_BASE}/todayShici?date=${day}`)
      const json = await res.json()
      const d = json?.data
      if (!d?.title) return null
      return {
        title: d.title,
        author: d.author || "",
        dynasty: d.dynasty || "",
        content: d.content || d.quotes || "",
        translate: d.translate || "",
        annotation: d.annotation || "",
        note: d.preface || "",
        tags: d.tags || [],
      }
    } catch {
      return null
    }
  },
})

const poem = series.item
const tab = ref("content")
const copied = ref(false)
const isDetail = computed(() => props.mode === "detail")
const activeLayout = computed(() => props.layout || resolveLayout(getCard("shici")?.sizing, props.w ?? 8, props.h ?? 6))

const contentLines = computed(() => (poem.value.content || "").split("\n").filter(Boolean))
const previewText = computed(() => contentLines.value.join("\n"))
const byline = computed(() => [poem.value.dynasty, poem.value.author].filter(Boolean).join(" · "))

async function copyPoem() {
  await copyText(`《${poem.value.title}》 ${byline.value}\n${poem.value.content}`)
  copied.value = true
  setTimeout(() => (copied.value = false), 1200)
}
</script>
