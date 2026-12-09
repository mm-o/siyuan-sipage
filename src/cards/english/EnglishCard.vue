<template>
  <PhotoCardShell :series="series" :detail="isDetail" :layout="activeLayout">
    <template #detail>
      <div class="desk-detail-body">
        <p class="desk-detail-en desk-chars is-fast">
          <span v-for="(w, i) in words" :key="i" :style="{ '--i': i }">{{ w }}&nbsp;</span>
        </p>
        <p v-if="data.note" class="desk-detail-text">{{ data.note }}</p>
      </div>
    </template>

    <template #actions>
      <GlassButton :icon="playing ? Pause : Play" :label="playing ? t('card.english.pauseRead') : t('card.english.read')" @click="togglePlay" />
      <GlassButton :icon="copied ? Check : Copy" :label="t('common.copy')" @click="copyAll" />
      <GlassButton :icon="BookOpen" :label="t('card.english.dict')" @click="openDict" />
    </template>

    <p class="desk-photo-text en-line">{{ data.content || t("common.loading") }}</p>
    <p v-if="data.note" class="desk-photo-sub">{{ data.note }}</p>

    <template #overlay>
      <GlassButton
        v-if="activeLayout !== 'compact'"
        class="en-play"
        mini
        data-no-expand
        :icon="playing ? Pause : Play"
        :label="playing ? t('card.english.pauseRead') : t('card.english.read')"
        @click="togglePlay"
      />
    </template>
  </PhotoCardShell>
</template>

<script setup lang="ts">
/**
 * 每日英语：接口按天返回一句，其余翻页在本地 24 句里循环，支持音频/语音合成朗读。
 */
import { computed, onBeforeUnmount, ref } from "vue"
import { BookOpen, Check, Copy, Pause, Play } from "lucide-vue-next"
import { GlassButton, copyText } from "@/ui/controls"
import PhotoCardShell from "@/ui/PhotoCardShell.vue"
import { dailySeries } from "@/core/daily"
import { API_EN } from "@/core/api"
import { getCard } from "@/core/registry"
import { resolveLayout } from "@/core/sizing"
import { t } from "@/core/i18n"
import "./EnglishCard.css"

const props = withDefaults(defineProps<{ size?: string; w?: number; h?: number; layout?: string; mode?: "card" | "detail" }>(), {
  mode: "card",
})

interface English {
  content: string
  note: string
  tts: string
}

// i18n-keep-begin（内容型数据：中英成对的句库，翻译会破坏配对）
const POOL: Array<[content: string, note: string]> = [
  ["The only way to do great work is to love what you do.", "做出伟大工作的唯一方法，是热爱你所做的事。"],
  ["Simplicity is the ultimate sophistication.", "简约是终极的精致。"],
  ["What we think, we become.", "我们所想，即我们所成。"],
  ["Stay hungry, stay foolish.", "求知若饥，虚心若愚。"],
  ["Well begun is half done.", "良好的开端是成功的一半。"],
  ["Knowledge is power.", "知识就是力量。"],
  ["Fortune favors the bold.", "幸运眷顾勇者。"],
  ["Nothing ventured, nothing gained.", "不入虎穴，焉得虎子。"],
  ["Practice makes perfect.", "熟能生巧。"],
  ["Where there is a will, there is a way.", "有志者事竟成。"],
  ["Time and tide wait for no man.", "岁月不待人。"],
  ["All that glitters is not gold.", "闪光的未必都是金子。"],
  ["A friend in need is a friend indeed.", "患难见真情。"],
  ["Rome was not built in a day.", "罗马不是一天建成的。"],
  ["The best way out is always through.", "最好的出路永远是穿过它。"],
  ["In the middle of difficulty lies opportunity.", "困难之中藏着机会。"],
  ["Life is what happens when you're busy making other plans.", "生活就是你忙于计划时发生的事。"],
  ["It always seems impossible until it's done.", "在做成之前，一切看起来都不可能。"],
  ["The future belongs to those who believe in the beauty of their dreams.", "未来属于相信梦想之美的人。"],
  ["We are what we repeatedly do. Excellence is a habit.", "我们反复做的事造就了我们，卓越是一种习惯。"],
  ["Simplicity is prerequisite for reliability.", "简单是可靠的前提。"],
  ["Talk is cheap. Show me the code.", "空谈无益，把代码给我看。"],
  ["The journey is the reward.", "旅程本身就是回报。"],
  ["To be or not to be, that is the question.", "生存还是毁灭，这是一个问题。"],
]
// i18n-keep-end

const series = dailySeries<English>("english", {
  initial: { content: "", note: "", tts: "" },
  load: async (offset) => {
    if (offset === 0) {
      try {
        const res = await fetch(API_EN)
        const json = await res.json()
        const d = json?.data
        if (d?.content) return { content: d.content, note: d.note || "", tts: d.tts || "" }
      } catch {}
    }
    const index = (((offset - 1) % POOL.length) + POOL.length) % POOL.length
    const [content, note] = POOL[index]
    return { content, note, tts: "" }
  },
})

const words = computed(() => (series.item.value?.content || "").split(/\s+/).filter(Boolean))
const data = series.item
const isDetail = computed(() => props.mode === "detail")
const activeLayout = computed(() => props.layout || resolveLayout(getCard("english")?.sizing, props.w ?? 8, props.h ?? 6))

const playing = ref(false)
const copied = ref(false)
let audio: HTMLAudioElement | null = null

function stopPlay() {
  audio?.pause()
  audio = null
  window.speechSynthesis?.cancel()
  playing.value = false
}

function togglePlay() {
  if (playing.value) { stopPlay(); return }
  if (data.value.tts) {
    audio = new Audio(data.value.tts)
    audio.addEventListener("ended", () => (playing.value = false))
    void audio.play()
    playing.value = true
    return
  }
  if (!window.speechSynthesis) return
  const utter = new SpeechSynthesisUtterance(data.value.content)
  utter.lang = "en-US"
  utter.onend = () => (playing.value = false)
  window.speechSynthesis.speak(utter)
  playing.value = true
}

async function copyAll() {
  await copyText([data.value.content, data.value.note].filter(Boolean).join("\n"))
  copied.value = true
  setTimeout(() => (copied.value = false), 1200)
}

function openDict() {
  window.open(`https://www.bing.com/dict/search?q=${encodeURIComponent(data.value.content)}`, "_blank")
}

onBeforeUnmount(stopPlay)
</script>
