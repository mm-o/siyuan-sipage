<template>
  <div class="rc-panel desk-seq">
    <div class="rc-pane desk-pane is-solo">
      <header class="rc-bar">
        <span class="rc-title">{{ t("card.recent.title", { n: 16 }) }}</span>
        <GlassButton :icon="RotateCcw" :label="t('common.refresh')" @click="load" />
      </header>

      <div class="rc-grid">
        <button
          v-for="(doc, i) in cells"
          :key="i"
          class="rc-cell desk-content-surface"
          :class="{ 'is-empty': !doc }"
          type="button"
          :title="doc ? `${doc.title} · ${doc.notebook} · ${doc.updated}` : t('card.recent.noDoc')"
          @click="doc && openDoc(doc.id)"
        >
          <template v-if="doc">
            <span class="rc-name">{{ doc.title }}</span>
            <span v-if="doc.notebook" class="rc-pill">{{ doc.notebook }}</span>
            <span class="rc-foot">
              <span class="rc-num">{{ t("common.words", { n: doc.words }) }}</span>
              <span class="rc-time">{{ doc.updated }}</span>
            </span>
          </template>
          <span v-else class="rc-dash">—</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { GlassButton } from "@/ui/controls"
import { computed, onMounted, ref } from "vue"
import { RotateCcw } from "lucide-vue-next"
import { openDoc, recentDocs, type PickDoc } from "@/core/quickdocs"
import { post, sql } from "@/core/util"
import { t } from "@/core/i18n"
import "./RecentPanel.css"
/** 笔记本名：官方接口，模块级缓存，整页只请求一次 */
let notebookPromise: Promise<Map<string, string>> | null = null
function notebookNames() {
  notebookPromise ||= post<{ notebooks?: { id: string; name: string }[] }>("/api/notebook/lsNotebooks")
    .then((data) => new Map((data?.notebooks || []).map((n) => [n.id, n.name])))
    .catch(() => new Map<string, string>())
  return notebookPromise
}

interface Row extends PickDoc {
  notebook: string
  updated: string
  words: number
}

const list = ref<Row[]>([])
const cells = computed(() => Array.from({ length: 16 }, (_, i) => list.value[i]))

async function load() {
  try {
    const base = await recentDocs(16)
    const meta = new Map<string, { box: string; updated: string; words: number }>()
    const rows = await sql("select id, box, updated, length from blocks where type = 'd' order by updated desc limit 16").catch(() => [])
    for (const r of rows) {
      meta.set(String(r.id), { box: String(r.box || ""), updated: String(r.updated || ""), words: Number(r.length) || 0 })
    }
    const names = await notebookNames()
    const fmt = (v: string) => (v.length >= 12 ? `${v.slice(4, 6)}-${v.slice(6, 8)} ${v.slice(8, 10)}:${v.slice(10, 12)}` : v)
    list.value = base.map((d) => {
      const m = meta.get(d.id)
      return { ...d, notebook: m ? names.get(m.box) || "" : "", updated: m ? fmt(m.updated) : "", words: m?.words ?? 0 }
    })
  } catch {
    list.value = []
  }
}

onMounted(load)
</script>

