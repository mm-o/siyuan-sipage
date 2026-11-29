<template>
  <div
    class="pm-card"
    :class="`is-${size}`"
    :style="pomodoro.cover ? { backgroundImage: `url(${pomodoro.cover})` } : null"
  >
    <div class="pm-body desk-seq">
      <header class="pm-head">
        <span class="pm-label">{{ t(pomodoro.phase === "focus" ? "card.pomodoro.phase.focus" : "card.pomodoro.phase.rest") }}</span>
        <span class="pm-round">{{ t("card.pomodoro.round", { n: pomodoro.round + 1 }) }}</span>
      </header>

      <div class="pm-dial" :style="{ '--pm-p': percent }">
        <b class="pm-clock">{{ clockText(left) }}</b>
      </div>

      <footer class="pm-foot" data-no-expand>
        <GlassButton :icon="running ? Pause : Play" :label="running ? t('card.pomodoro.pause') : t('card.pomodoro.start')" :variant="running ? 'default' : 'primary'" :tone="pomodoro.cover ? 'photo' : 'auto'" text @click="running ? pause() : start()" />
        <GlassButton :icon="RotateCcw" :label="t('common.reset')" :tone="pomodoro.cover ? 'photo' : 'auto'" text @click="reset" />
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { GlassButton } from "@/ui/controls"
import { Pause, Play, RotateCcw } from "lucide-vue-next"
import { t } from "@/core/i18n"
import { clockText, pause, pomodoro, reset, start, usePomodoro } from "./pomodoro"
import "./PomodoroCard.css"
defineProps<{ size?: string; w?: number; h?: number }>()

const { running, left, percent } = usePomodoro()
</script>

