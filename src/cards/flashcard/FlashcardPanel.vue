<template>
  <div class="fcp">
    <!-- 左：大牌堆，和桌面上一样能左右滑动 -->
    <div class="fcp-stage">
      <FlashcardCard :uid="uid" mode="detail" />
    </div>

    <!-- 右：统计 / 设置 / 卡片管理 -->
    <aside class="fcp-side desk-pane">
      <section class="fcp-stats">
        <div v-for="s in stats" :key="s.label" class="fcp-stat">
          <b>{{ s.value }}</b>
          <span>{{ s.label }}</span>
        </div>
      </section>

      <div class="fcp-row">
        <GlassButton :icon="RotateCcw" :label="t('card.flashcard.reset')" @click="reset" />
        <GlassButton :icon="Pencil" :label="t('card.flashcard.edit')" :active="editing" @click="editing = !editing" />
      </div>

      <div v-if="editing" class="fcp-editor">
        <form class="fcp-add" @submit.prevent="add">
          <input v-model="draft.front" class="fcp-in" :placeholder="t('card.flashcard.front')" />
          <input v-model="draft.back" class="fcp-in is-answer" :placeholder="t('card.flashcard.back')" />
          <GlassButton :icon="Plus" :label="t('card.flashcard.add')" :disabled="!canAdd" @click="add" />
        </form>

        <ul class="fcp-list">
          <li v-for="item in state.items" :key="item.id" class="fcp-item">
            <div class="fcp-fields">
              <input v-model="item.front" class="fcp-in" :placeholder="t('card.flashcard.front')" />
              <input v-model="item.back" class="fcp-in is-answer" :placeholder="t('card.flashcard.back')" />
            </div>
            <span class="fcp-due">{{ dueLabel(item) }}</span>
            <GlassButton :icon="Trash2" :label="t('common.remove')" variant="danger" @click="remove(item.id)" />
          </li>
        </ul>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
/**
 * 闪卡详情：左边和大卡片同一套牌堆（可左右滑），右边是统计、重置、改卡。
 */
import { computed, reactive, ref } from "vue"
import { GlassButton } from "@/ui/controls"
import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { dueCount, dueLabel, flashOf, hitRate, maxIvl, newItem } from "./flashcard"
import FlashcardCard from "./FlashcardCard.vue"

const props = defineProps<{ mode?: string; uid?: string }>()
const uid = props.uid || "flashcard"
const state = flashOf(uid)

const stats = computed(() => [
  { label: t("card.flashcard.statDue"), value: String(dueCount(state)) },
  { label: t("card.flashcard.statToday"), value: `${state.stats.easy + state.stats.again}` },
  { label: t("card.flashcard.statHit"), value: hitRate(state) === null ? "—" : `${hitRate(state)}%` },
  { label: t("card.flashcard.statTotal"), value: String(state.items.length) },
  { label: t("card.flashcard.statIvl"), value: `${maxIvl(state)} ${t("card.flashcard.day")}` },
])

const editing = ref(false)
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
  state.stats = { day: state.stats.day, easy: 0, again: 0 }
}
</script>

<style scoped>
.fcp {
  display: flex;
  gap: var(--desk-detail-gap, 10px);
  width: 100%;
  height: 100%;
  min-height: 0;
}
.fcp-stage {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  position: relative;
}

/* 右栏：统计 + 操作 + 编辑 */
.fcp-side {
  flex: 0 0 288px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  min-height: 0;
  overflow: auto;
}
.fcp-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}
.fcp-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--c-text) 6%, transparent);
}
.fcp-stat b {
  font-size: 17px;
  font-variant-numeric: tabular-nums;
}
.fcp-stat span {
  font-size: 10px;
  color: var(--c-text-3);
}
.fcp-row {
  display: flex;
  gap: 6px;
}
.fcp-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}
.fcp-add {
  display: grid;
  grid-template-columns: 1fr;
  gap: 5px;
  padding-top: 8px;
  border-top: 1px solid color-mix(in srgb, var(--c-border) 60%, transparent);
}
.fcp-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  overflow: auto;
}
.fcp-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--c-text) 5%, transparent);
}
.fcp-fields {
  flex: 1 1 auto;
  display: grid;
  gap: 4px;
  min-width: 0;
}
.fcp-in {
  min-width: 0;
  height: 26px;
  padding: 0 7px;
  border: 0;
  border-radius: 7px;
  background: color-mix(in srgb, var(--c-surface-solid) 70%, transparent);
  color: var(--c-text);
  font: inherit;
  font-size: 11px;
  outline: none;
}
.fcp-in.is-answer {
  background: color-mix(in srgb, var(--c-primary) 12%, var(--c-surface-solid));
}
.fcp-due {
  flex: none;
  width: 40px;
  text-align: right;
  font-size: 9px;
  color: var(--c-text-3);
}
</style>
