<template>
  <div class="cd-panel desk-seq desk-panel-row">
    <section class="cd-col desk-pane-col desk-pane is-left">
      <h4 class="cd-sub desk-note">{{ t("card.condition.views") }}</h4>
      <ul class="cd-views desk-card-rows">
        <li
          v-for="def in list"
          :key="def.id"
          class="cd-view desk-card-row"
          :class="{ 'is-on': def.id === state.activeId }"
          @click="state.activeId = def.id"
        >
          <Check v-if="def.id === state.activeId" :size="12" :stroke-width="2.4" />
          <span class="desk-ellipsis">{{ def.name }}</span>
          <span v-if="isBuiltin(def.id)" class="cd-tag">{{ t("card.condition.builtin") }}</span>
        </li>
      </ul>
      <GlassButton text :icon="Plus" :label="t('card.condition.new')" @click="create" />
    </section>

    <section class="cd-main desk-pane-main desk-pane is-right">
      <header class="cd-head desk-inline">
        <span class="cd-title desk-ellipsis">{{ draft.name }}</span>
        <GlassButton text :icon="Play" :label="t('common.refresh')" @click="run" />
      </header>

      <div v-if="loading" class="cd-state desk-card-body desk-empty is-tight" data-state="loading">
        <span>{{ t("common.loading") }}</span>
      </div>
      <div v-else-if="error" class="cd-state desk-card-body desk-empty is-tight" data-state="error">
        <span>{{ error }}</span>
      </div>
      <div v-else-if="!rows.length" class="cd-state desk-card-body desk-empty is-tight" data-state="empty">
        <EmptyArt />
        <span>{{ t("card.condition.empty") }}</span>
      </div>
      <ul v-else class="cd-rows desk-seq">
        <li v-for="row in rows" :key="row.id" class="cd-row desk-card-row" data-part="item" @click="open($event, row)">
          <FileText :size="14" :stroke-width="2" />
          <span class="desk-ellipsis">{{ row.title }}</span>
        </li>
      </ul>

      <!-- 编辑区：名称一行（右侧「修改」）+ 底部 SQL 预览 / 编辑框 -->
      <div class="cd-editor desk-stack">
        <template v-if="editing">
          <div class="cd-editor-top desk-inline">
            <GlassField v-model="draft.name" class="cd-name" :label="t('card.condition.viewName')" />
            <GlassButton text variant="primary" :icon="Save" :label="t('common.save')" @click="save" />
            <GlassButton text :label="t('common.cancel')" @click="cancelEdit" />
          </div>
          <GlassField v-model="draft.stmt" class="cd-stmt" as="textarea" :label="t('card.condition.stmt')" />
          <div class="cd-editor-foot desk-inline">
            <GlassField v-model.number="draft.limit" class="cd-limit" type="number" :label="t('card.condition.limit')" />
            <GlassButton v-if="restorable" text :icon="RotateCcw" :label="t('common.restoreDefault')" @click="restore" />
            <GlassButton v-if="canDelete" text :icon="Trash2" :label="t('common.delete')" @click="remove" />
          </div>
        </template>

        <!-- 只读：名称一行，SQL 与「修改」同一行（按钮在框的右侧） -->
        <template v-else>
          <b class="cd-preview-name desk-ellipsis">{{ active?.name }}</b>
          <div class="cd-sql-row desk-inline">
            <code class="cd-sql">{{ active?.stmt }}</code>
            <GlassButton text :icon="Pencil" :label="t('card.condition.edit')" @click="beginEdit" />
            <GlassButton v-if="restorable" text :icon="RotateCcw" :label="t('common.restoreDefault')" @click="restore" />
            <GlassButton v-if="canDelete && !restorable" text :icon="Trash2" :label="t('common.delete')" @click="remove" />
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
/**
 * 条件文档卡详情
 *
 * 左：内置 + 自定义视图（点击切换，卡片上的结果同步变）；右：结果列表 + 编辑器（自定义可改）。
 * 只读边界在模型里（`checkStatement`）：不是 SELECT、含写关键字、不是查 blocks，都直接拒绝。
 */
import { computed, onMounted, ref, watch } from "vue"
import { Check, FileText, Pencil, Play, Plus, RotateCcw, Save, Trash2 } from "lucide-vue-next"
import { EmptyArt, GlassButton, GlassField } from "@/ui/controls"
import { openDocRow } from "@/core/quickdocs"
import { t } from "@/core/i18n"
import {
  allConditions,
  blankCondition,
  checkStatement,
  conditionOf,
  findCondition,
  isBuiltin,
  isCustomized,
  removeCondition,
  runCondition,
  saveCondition,
  type ConditionDef,
  type ConditionRow,
} from "./condition"
import "./ConditionPanel.css"

const props = defineProps<{ mode?: string; uid?: string }>()

const state = conditionOf(props.uid || "condition")
const list = computed(() => allConditions(state))
const active = computed(() => findCondition(state, state.activeId) ?? list.value[0])
/** 内置也能改：改过就存一份同 id 的覆盖，删掉即恢复默认 */
const restorable = computed(() => isBuiltin(state.activeId) && isCustomized(state, state.activeId))
const canDelete = computed(() => !isBuiltin(state.activeId) || restorable.value)

const draft = ref<ConditionDef>({ ...(active.value ?? blankCondition()) })
/** 默认只看不改：点「修改」才展开编辑框 */
const editing = ref(false)
const rows = ref<ConditionRow[]>([])
const loading = ref(false)
const error = ref("")

/** 选哪个视图就把草稿换成哪个，并退出编辑态 */
watch(active, (def) => {
  if (def) draft.value = { ...def }
  editing.value = false
}, { immediate: true })

function beginEdit() {
  if (active.value) draft.value = { ...active.value }
  error.value = ""
  editing.value = true
}

function cancelEdit() {
  if (active.value) draft.value = { ...active.value }
  error.value = ""
  editing.value = false
}

let seq = 0
async function run() {
  const def = draft.value
  if (!def) return
  const problem = checkStatement(def.stmt)
  if (problem) {
    rows.value = []
    error.value = problem
    return
  }
  const mine = ++seq
  loading.value = true
  error.value = ""
  try {
    const result = await runCondition({ ...def, limit: Number(def.limit) || 5 })
    if (mine !== seq) return
    rows.value = result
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

function create() {
  const def = blankCondition()
  saveCondition(state, def)
  state.activeId = def.id
  editing.value = true
}

function save() {
  const problem = checkStatement(draft.value.stmt)
  if (problem) {
    error.value = problem
    return
  }
  saveCondition(state, { ...draft.value, limit: Number(draft.value.limit) || 5 })
  editing.value = false
  void run()
}

function remove() {
  if (canDelete.value) removeCondition(state, state.activeId)
}

/** 恢复内置默认：删掉覆盖即可（draft 会跟着 active 重新取默认） */
function restore() {
  removeCondition(state, state.activeId)
  void run()
}

watch(() => state.activeId, () => void run())
watch(() => state.defs.length, () => {
  const def = active.value
  if (def) draft.value = { ...def }
  void run()
})
onMounted(() => void run())
</script>
