<template>
  <div class="ds-panel desk-seq desk-panel-row">
    <section class="ds-col desk-pane is-left">
      <h4 class="ds-sub">{{ t("card.docstats.radar.title") }}</h4>
      <svg class="ds-radar desk-seq" viewBox="0 0 100 100" role="img" :aria-label="t('card.docstats.radar.aria')">
        <polygon points="50,8 90,37 75,86 25,86 10,37" class="ds-grid" />
        <polygon points="50,22 80,44 68,79 32,79 20,44" class="ds-grid" />
        <polygon :points="radar.poly" class="ds-area" />
        <circle v-for="(p, i) in radar.dots" :key="i" :cx="p[0]" :cy="p[1]" r="1.6" class="ds-dot" />
        <text
          v-for="(p, i) in labelPos"
          :key="'t' + i"
          :x="p[0]"
          :y="p[1]"
          class="ds-tick"
          :text-anchor="p[2]"
        >{{ LABELS[i] }}</text>
      </svg>

      <h4 class="ds-sub">{{ t("card.docstats.sun.title") }}</h4>
      <svg class="ds-sun" viewBox="0 0 200 200" role="img" :aria-label="t('card.docstats.sun.aria')">
        <circle cx="100" cy="100" r="34" class="ds-core" />
        <text x="100" y="98" class="ds-core-num">{{ compact(d?.words ?? 0) }}</text>
        <text x="100" y="111" class="ds-core-cap">{{ t("card.docstats.dim.totalWords") }}</text>
        <path v-for="(a, i) in sunArcs" :key="i" :d="a.d" :fill="a.fill" class="ds-arc">
          <title>{{ a.title }}</title>
        </path>
      </svg>
      <ul class="ds-legend desk-ellipsis">
        <li v-for="(node, i) in d?.tree || []" :key="node.label">
          <i :style="{ background: COLORS[i % COLORS.length] }" />
          <span>{{ node.label }}</span>
          <b>{{ compact(node.words) }}</b>
        </li>
      </ul>
    </section>

    <section class="ds-col desk-pane is-mid">
      <h4 class="ds-sub">{{ t("card.docstats.graph.title") }}</h4>
      <DocGraph />
    </section>

    <section class="ds-col desk-pane is-right">
      <header class="ds-bar">
        <span class="ds-title">{{ t("card.docstats.title") }}</span>
        <GlassButton :icon="RotateCcw" :label="t('common.refresh')" @click="refresh" />
      </header>
      <ul class="ds-tiles">
        <li><b>{{ compact(d?.docs ?? 0) }}</b><span>{{ t("card.docstats.dim.docs") }}</span></li>
        <li><b>{{ compact(d?.words ?? 0) }}</b><span>{{ t("card.docstats.dim.totalWords") }}</span></li>
        <li><b>{{ d?.today ?? 0 }}</b><span>{{ t("card.docstats.dim.today") }}</span></li>
        <li><b>{{ d?.week ?? 0 }}</b><span>{{ t("card.docstats.dim.week") }}</span></li>
      </ul>

      <h4 class="ds-sub">{{ t("card.docstats.top") }}</h4>
      <ul class="ds-bars desk-seq">
        <li v-for="b in d?.top || []" :key="b.label">
          <span class="ds-lab" :title="b.label">{{ b.label }}</span>
          <span class="ds-track desk-fill"><i :style="{ width: `${pct(b.value, topMax)}%` }" /></span>
        </li>
      </ul>

      <h4 class="ds-sub">{{ t("card.docstats.dim.notebooks") }}</h4>
      <ul class="ds-bars">
        <li v-for="b in d?.notebooks || []" :key="b.label">
          <span class="ds-lab" :title="b.label">{{ b.label }}</span>
          <span class="ds-track desk-fill"><i :style="{ width: `${pct(b.value, nbMax)}%` }" /></span>
          <span class="ds-num">{{ t("card.docstats.notebookPosts", { n: b.value }) }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { GlassButton } from "@/ui/controls"
import { computed, onMounted, ref } from "vue"
import { RotateCcw } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { RADAR_LABELS, compact, loadDocStats, radarOf, radarValuesOf, stats } from "./docstats"
import DocGraph from "./DocGraph.vue"
import "./DocStatsPanel.css"
const LABELS = RADAR_LABELS
const COLORS = ["hsl(212 92% 56%)", "hsl(262 84% 62%)", "hsl(190 90% 46%)", "hsl(42 94% 54%)", "hsl(330 80% 60%)", "hsl(160 74% 42%)"]

const d = computed(() => stats.value)
const error = ref("")

const radar = computed(() => radarOf(radarValuesOf(d.value)))

/** 标签贴在五边形外侧顶点，角度与数据轴一致，但半径固定，不会随数值挤到一起 */
const labelPos = computed(() =>
  LABELS.map((_, i) => {
    const a = (Math.PI * 2 * i) / LABELS.length - Math.PI / 2
    const x = 50 + Math.cos(a) * 46
    const y = 50 + Math.sin(a) * 46 + 1.5
    const anchor = Math.cos(a) > 0.3 ? "start" : Math.cos(a) < -0.3 ? "end" : "middle"
    return [Number(x.toFixed(1)), Number(y.toFixed(1)), anchor] as const
  }),
)
const pct = (v: number, max: number) => (max <= 0 ? 0 : Math.round((v / max) * 100))
const maxOf = (list: { value: number }[] = []) => Math.max(1, ...list.map((b) => b.value))
const topMax = computed(() => maxOf(d.value?.top))
const nbMax = computed(() => maxOf(d.value?.notebooks))

function arcPath(a0: number, a1: number, r0: number, r1: number) {
  const c = 100
  const p = (a: number, r: number) => [c + Math.cos(a) * r, c + Math.sin(a) * r]
  const large = a1 - a0 > Math.PI ? 1 : 0
  const [x0, y0] = p(a0, r1)
  const [x1, y1] = p(a1, r1)
  const [x2, y2] = p(a1, r0)
  const [x3, y3] = p(a0, r0)
  return `M${x0.toFixed(1)},${y0.toFixed(1)}A${r1},${r1} 0 ${large} 1 ${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}A${r0},${r0} 0 ${large} 0 ${x3.toFixed(1)},${y3.toFixed(1)}Z`
}

/** 旭日：内环笔记本、外环一级路径，权重 = 字数 */
const sunArcs = computed(() => {
  const tree = d.value?.tree || []
  const total = tree.reduce((s, node) => s + node.words, 0)
  if (!total) return []
  const arcs: { d: string; fill: string; title: string }[] = []
  let start = -Math.PI / 2
  tree.forEach((node, i) => {
    const span = (node.words / total) * Math.PI * 2
    const fill = COLORS[i % COLORS.length]
    arcs.push({ d: arcPath(start + 0.006, start + span - 0.006, 36, 62), fill, title: t("card.docstats.sun.arc", { label: node.label, words: node.words }) })
    let cs = start
    for (const child of node.children) {
      const cspan = (child.words / node.words) * span
      arcs.push({
        d: arcPath(cs + 0.008, cs + cspan - 0.008, 65, 91),
        fill: `color-mix(in srgb, ${fill} 55%, var(--desk-surface))`,
        title: t("card.docstats.sun.arcChild", { parent: node.label, child: child.label, words: child.words }),
      })
      cs += cspan
    }
    start += span
  })
  return arcs
})

async function refresh() {
  error.value = ""
  try {
    await loadDocStats(true)
  } catch {
    error.value = t("common.readFailed")
  }
}

onMounted(refresh)
</script>

