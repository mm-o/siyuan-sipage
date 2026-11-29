<template>
  <div class="cdt-card">
    <header class="cdt-head">
      <span class="cdt-name desk-ellipsis">{{ active?.name }}</span>
      <span class="cdt-count">{{ status }}</span>
    </header>

    <div v-if="loading" class="cdt-state desk-empty is-tight" data-state="loading">
      <span>{{ t("common.loading") }}</span>
    </div>
    <div v-else-if="error" class="cdt-state desk-empty is-tight" data-state="error">
      <span class="desk-ellipsis">{{ error }}</span>
    </div>
    <div v-else-if="!rows.length" class="cdt-state desk-empty is-tight" data-state="empty">
      <EmptyArt />
      <span>{{ t("card.condition.empty") }}</span>
    </div>
    <ul v-else class="cdt-list">
      <li
        v-for="row in rows"
        :key="row.id"
        class="cdt-row"
        data-part="item"
        @click="open($event, row)"
      >
        <FileText :size="13" :stroke-width="2" />
        <span class="desk-ellipsis">{{ row.title }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
/**
 * 条件文档卡（桌面）
 *
 * 显示"当前视图"的前几条结果；点行打开文档，点卡片其它地方打开详情换视图 / 改查询。
 * 查询只读（`checkStatement` 白名单），失败落到错误态而不是空列表——空和错不一样。
 */
import { computed, onBeforeUnmount, ref, watch } from "vue"
import { FileText } from "lucide-vue-next"
import { EmptyArt } from "@/ui/controls"
import { openDocRow } from "@/core/quickdocs"
import { t } from "@/core/i18n"
import { allConditions, conditionOf, findCondition, runCondition, type ConditionRow } from "./condition"
import "./ConditionCard.css"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const state = conditionOf(props.uid || "condition")
const active = computed(() => findCondition(state, state.activeId) ?? allConditions(state)[0])
const rows = ref<ConditionRow[]>([])
const loading = ref(false)
const error = ref("")

const status = computed(() => (loading.value ? t("common.loading") : t("card.condition.count", { n: rows.value.length })))

let seq = 0
async function run() {
  const def = active.value
  if (!def) return
  const mine = ++seq
  loading.value = true
  error.value = ""
  try {
    const list = await runCondition({ ...def, limit: Math.max(3, (props.h ?? 3) * 2) })
    if (mine !== seq) return
    rows.value = list
  } catch (e) {
    if (mine !== seq) return
    rows.value = []
    error.value = e instanceof Error ? e.message : t("common.readFailed")
  } finally {
    if (mine === seq) loading.value = false
  }
}

function open(e: Event, row: ConditionRow) {
  e.stopPropagation()
  openDocRow(e, row)
}

watch(() => state.activeId, () => void run())
watch(() => state.defs.length, () => void run())
onBeforeUnmount(() => { seq += 1 })
void run()
</script>
