<template>
  <div class="pm-panel desk-seq desk-panel-row">
    <div
      class="pm-pane desk-pane is-left"
      :class="{ 'is-cover': !!pomodoro.cover, 'on-photo': !!pomodoro.cover }"
      :style="pomodoro.cover ? { backgroundImage: `linear-gradient(rgb(0 0 0 / 28%), rgb(0 0 0 / 28%)), url(${pomodoro.cover})` } : null"
    >
      <div class="pm-ring" :style="{ '--pm-p': percent }">
        <b>{{ clockText(left) }}</b>
        <span>{{ t(pomodoro.phase === "focus" ? "card.pomodoro.phase.focus" : "card.pomodoro.phase.rest") }} · {{ t("card.pomodoro.round", { n: pomodoro.round + 1 }) }}</span>
      </div>
      <div class="pm-actions">
        <GlassButton :icon="running ? Pause : Play" :label="running ? t('card.pomodoro.pause') : t('card.pomodoro.start')" @click="running ? pause() : start()" />
        <GlassButton :icon="RotateCcw" :label="t('common.reset')" @click="reset" />
        <GlassButton :icon="SkipForward" :label="t('card.pomodoro.skip')" @click="skip" />
      </div>
    </div>

    <div class="pm-pane desk-pane is-right">
      <h4 class="pm-title">{{ t("card.pomodoro.duration") }}</h4>
      <Slider v-model="pomodoro.focus" :label="t('card.pomodoro.phase.focus')" :min="5" :max="60" :step="5" :suffix="t('card.pomodoro.unit.minute')" :default-value="25" />
      <Slider v-model="pomodoro.rest" :label="t('card.pomodoro.phase.rest')" :min="1" :max="20" :step="1" :suffix="t('card.pomodoro.unit.minute')" :default-value="5" />

      <h4 class="pm-title">{{ t("card.pomodoro.background") }}</h4>
      <div class="pm-covers">
        <button
          v-for="c in COVERS.slice(0, 8)"
          :key="c"
          class="pm-cover"
          :class="{ 'is-on': pomodoro.cover === c }"
          type="button"
          :style="{ backgroundImage: `url(${c})` }"
          @click="pomodoro.cover = pomodoro.cover === c ? '' : c"
        />
      </div>
      <div class="pm-actions">
        <GlassButton
          v-for="n in NOISES"
          :key="n.id"
          text
          :label="n.label"
          :active="pomodoro.noise === n.id"
          @click="toggleNoise(n.id)"
        />
      </div>

      <h4 class="pm-title">{{ t("card.pomodoro.log", { n: records.length }) }}</h4>
      <ul class="pm-log">
        <li v-for="r in records" :key="r.at">
          <span>{{ new Date(r.at).toLocaleString("zh-CN", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) }}</span>
          <b>{{ t("card.pomodoro.log.minutes", { n: r.minutes }) }}</b>
        </li>
        <li v-if="!records.length" class="pm-empty desk-empty is-tight"><EmptyArt /><span>{{ t("card.pomodoro.log.empty") }}</span></li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { EmptyArt, GlassButton } from "@/ui/controls"
import { Pause, Play, RotateCcw, SkipForward } from "lucide-vue-next"
import Slider from "@/ui/Slider.vue"
import { t } from "@/core/i18n"
import { COVERS } from "@/core/image"
import { NOISES, clockText, pause, pomodoro, records, reset, skip, start, toggleNoise, usePomodoro } from "./pomodoro"
import "./PomodoroPanel.css"
const { running, left, percent } = usePomodoro()
</script>

