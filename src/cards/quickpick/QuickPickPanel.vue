<template>
  <div class="qp-panel desk-seq desk-panel-row">
    <!-- 左：已添加（拖动排序 + 垃圾桶） -->
    <section class="qp-col desk-pane is-left">
      <h4 class="qp-sub desk-note">{{ t("card.quickopen.addedSlots", { n: docs.length, total: QUICK_SLOTS }) }}</h4>
      <ul class="qp-list">
        <li
          v-for="(d, i) in docs"
          :key="i"
          class="qp-item"
          :class="{ 'is-drag': dragFrom === i }"
          draggable="true"
          @dragstart="dragFrom = i"
          @dragover.prevent
          @drop="drop(i)"
          @dragend="dragFrom = -1"
        >
          <span class="qp-grip"><GripVertical :size="13" :stroke-width="2" /></span>
          <span class="qp-ic" :style="{ background: tint(d.title).soft, color: tint(d.title).color }">
            <FileText :size="13" :stroke-width="2" />
          </span>
          <span class="qp-name desk-ellipsis">{{ d.title }}</span>
          <GlassButton :icon="Trash2" :label="t('common.remove')" variant="danger" @click="removeDocAt(state, i)" />
        </li>
        <li v-if="!docs.length" class="qp-empty desk-note">{{ t("card.quickopen.emptyAdded") }}</li>
      </ul>
    </section>

    <!-- 右：搜索 + 最近，点一下加入 -->
    <section class="qp-col desk-pane is-right">
      <form class="qp-search" @submit.prevent="run">
        <GlassField v-model="keyword" class="qp-input" :label="t('common.findDoc')" :placeholder="t('card.quickopen.findPlaceholder')" />
        <GlassButton :icon="Search" :label="t('card.quickopen.find')" @click="run" />
      </form>

      <ul class="qp-list">
        <li v-for="d in hits.length ? hits : recent" :key="d.id" class="qp-item" @click="pick(d)">
          <span class="qp-ic" :style="{ background: tint(d.title).soft, color: tint(d.title).color }">
            <FileText :size="13" :stroke-width="2" />
          </span>
          <span class="qp-name desk-ellipsis">{{ d.title }}</span>
          <span v-if="used(d.id)" class="desk-badge is-on">{{ used(d.id) }}</span>
          <GlassButton :icon="Plus" :label="t('card.quickopen.add')" :disabled="full" @click.stop="pick(d)" />
        </li>
        <li v-if="!hits.length && !recent.length" class="qp-empty desk-empty is-tight" data-state="empty"><EmptyArt /><span>{{ t("card.quickopen.empty") }}</span></li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { EmptyArt, GlassButton, GlassField } from "@/ui/controls"
import { computed, ref } from "vue"
import { FileText, GripVertical, Plus, Search, Trash2 } from "lucide-vue-next"
import { QUICK_SLOTS, addDoc, quickOf, recentDocs, removeDocAt, reorderQuick, searchDocs, tint, type PickDoc } from "@/core/quickdocs"
import { t } from "@/core/i18n"
import "./QuickPickPanel.css"
const props = defineProps<{ mode?: string; uid?: string }>()

/* 详情跟着卡片实例走：同一张卡放多张，各配各的 */
const state = quickOf(props.uid || "quickopen")
const docs = computed(() => state.docs)

const keyword = ref("")
const hits = ref<PickDoc[]>([])
const recent = ref<PickDoc[]>([])
const dragFrom = ref(-1)

const used = (id: string) => docs.value.filter((d) => d.id === id).length
const full = computed(() => docs.value.length >= QUICK_SLOTS)

function drop(to: number) {
  if (dragFrom.value >= 0) reorderQuick(state, dragFrom.value, to)
  dragFrom.value = -1
}

async function run() {
  try {
    hits.value = await searchDocs(keyword.value)
  } catch {
    hits.value = []
  }
}

function pick(d: PickDoc) {
  addDoc(state, d)
  keyword.value = ""
  hits.value = []
}

recentDocs(12)
  .then((list) => {
    recent.value = list
  })
  .catch(() => {
    recent.value = []
  })

void state
</script>

