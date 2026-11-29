<template>
  <div class="qn-card">
    <header class="qn-head">
      <span class="qn-target desk-ellipsis" :title="targetLabel">{{ targetLabel }}</span>
      <span class="qn-count">{{ t("card.quicknote.count", { n: count }) }}</span>
    </header>

    <!-- 输入条与详情共用：写一行 → 点三个动作之一直接落盘 -->
    <QuickNoteComposer :uid="uid" @written="onWritten" />

    <!-- 目标文档本体（思源 Protyle 只读）：写完重挂并滚到底，和日记卡同一套排版 -->
    <DocPane
      ref="pane"
      compact
      plain
      :key="`${docId}-${renderKey}`"
      :id="docId"
      :active="active"
      :empty-text="t('card.quicknote.previewEmpty')"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * 快速记录卡（桌面）
 *
 * 输入条与详情共用 `QuickNoteComposer`；下半部分直接挂目标文档本体（`ui/DocPane` 只读压缩态），
 * 写完重挂一次并滚到底——和日记卡看到的是同一份文档、同一套排版。
 *
 * 预览不做任何"自动创建"：没有日记就显示提示，渲染阶段绝不调 ensureDaily。
 */
import { computed, onMounted, ref } from "vue"
import { dayLabel } from "@/core/agenda"
import { focus } from "@/core/store"
import { t } from "@/core/i18n"
import DocPane from "@/ui/DocPane.vue"
import { useCardVisible } from "@/ui/visible"
import QuickNoteComposer from "./QuickNoteComposer.vue"
import { todayCount } from "./quicknote"
import { useNoteDoc } from "./useNoteDoc"
import "./QuickNote.css"
const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const uid = computed(() => props.uid || "quicknote")
const { state, docId, renderKey, revealEnd } = useNoteDoc(uid.value)

const pane = ref<InstanceType<typeof DocPane>>()

const visible = useCardVisible(uid)
/** 可见且不小于 2×4 才挂 Protyle（输入条本身很矮，先保证能看到落笔结果） */
const active = computed(() => visible.value && (props.w ?? 2) * (props.h ?? 2) >= 8)

const targetLabel = computed(() => state.target?.title || dayLabel(focus.date))
const count = computed(() => todayCount(state))

const onWritten = () => revealEnd(pane.value)

onMounted(() => void revealEnd(pane.value))</script>
