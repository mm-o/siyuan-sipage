<template>
  <div class="fcp desk-pane">
    <header class="fcp-head">
      <b>{{ t("card.flashcard.panelTitle") }}</b>
      <span class="fcp-stat">{{ t("card.flashcard.panelStat", { due, total: state.items.length }) }}</span>
      <GlassButton :icon="RotateCcw" :label="t('card.flashcard.reset')" @click="reset" />
    </header>

    <ul class="fcp-list">
      <li v-for="item in state.items" :key="item.id" class="fcp-row">
        <div class="fcp-fields">
          <input v-model="item.front" class="fcp-in" :placeholder="t('card.flashcard.front')" />
          <input v-model="item.back" class="fcp-in is-answer" :placeholder="t('card.flashcard.back')" />
        </div>
        <span class="fcp-due">{{ dueLabel(item) }}</span>
        <GlassButton :icon="Trash2" :label="t('common.remove')" variant="danger" @click="remove(item.id)" />
      </li>
      <li v-if="!state.items.length" class="fcp-empty desk-note">{{ t("card.flashcard.empty") }}</li>
    </ul>

    <form class="fcp-add" @submit.prevent="add">
      <input v-model="draft.front" class="fcp-in" :placeholder="t('card.flashcard.front')" />
      <input v-model="draft.back" class="fcp-in is-answer" :placeholder="t('card.flashcard.back')" />
      <GlassButton :icon="Plus" :label="t('card.flashcard.add')" :disabled="!canAdd" @click="add" />
    </form>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡详情：改卡、加卡、删卡、重置进度。学卡在卡片上（桌面）和这里共用同一份状态。
 */
import { computed, reactive } from "vue"
import { GlassButton } from "@/ui/controls"
import { Plus, RotateCcw, Trash2 } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { dueCount, dueLabel, flashOf, newItem } from "./flashcard"

const props = defineProps<{ mode?: string; uid?: string }>()
const state = flashOf(props.uid || "flashcard")
const due = computed(() => dueCount(state))

const draft = reactive({ front: "", back: "" })
const canAdd = computed(() => !!(draft.front.trim() || draft.back.trim()))

function add() {
  if (!canAdd.value) return
  state.items.push(newItem(draft.front.trim(), draft.back.trim()))
  draft.front = ""
  draft.back = ""
}

function remove(id: string) {
  state.items = state.items.filter((c) => c.id !== id)
}

function reset() {
  for (const item of state.items) {
    item.due = Date.now()
    item.ivl = 0
    item.seen = 0
  }
}
</script>

<style scoped>
.fcp {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: var(--desk-detail-pad, 20px);
}
.fcp-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.fcp-head b {
  font-size: 13px;
}
.fcp-stat {
  flex: 1 1 auto;
  color: var(--c-text-3);
  font-size: 11px;
}
.fcp-list {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  overflow: auto;
}
.fcp-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--c-text) 5%, transparent);
}
.fcp-fields {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  min-width: 0;
}
.fcp-in {
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  border: 0;
  border-radius: 7px;
  background: color-mix(in srgb, var(--c-surface-solid) 70%, transparent);
  color: var(--c-text);
  font: inherit;
  font-size: 12px;
  outline: none;
}
.fcp-in.is-answer {
  background: color-mix(in srgb, var(--c-primary) 12%, var(--c-surface-solid));
}
.fcp-due {
  flex: none;
  width: 56px;
  text-align: right;
  font-size: 10px;
  color: var(--c-text-3);
  font-variant-numeric: tabular-nums;
}
.fcp-add {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--c-border) 60%, transparent);
}
.fcp-empty {
  padding: 12px;
  text-align: center;
}
</style>
