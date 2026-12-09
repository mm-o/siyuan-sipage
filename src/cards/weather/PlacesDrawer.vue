<template>
  <aside class="wx-places desk-pane is-right on-photo" :class="{ 'is-open': open }" :style="{ backgroundImage: sky }">
        <h2 class="wx-places-title">{{ t("card.weather.places.title") }}</h2>

        <GlassField v-model="keyword" class="wx-search" :label="t('card.weather.places.search')" tone="photo" :placeholder="t('card.weather.places.placeholder')" @input="onInput" />

        <GlassButton class="wx-locate" :icon="LocateFixed" :label="locating ? t('card.weather.places.locating') : t('card.weather.places.locate')" text variant="primary" tone="photo" :disabled="locating" @click="locate" />

        <p v-if="searching" class="wx-places-hint">{{ t("card.weather.places.searching") }}</p>
        <p v-else-if="searchError" class="wx-places-hint">{{ searchError }}</p>
        <ul v-else-if="hits.length" class="wx-hits">
          <li v-for="hit in hits" :key="hit.id">
            <button class="wx-hit" type="button" @click="pick(hit)">
              <span class="wx-hit-name">{{ hit.name }}</span>
              <span class="wx-hit-region">{{ regionOf(hit) }}</span>
            </button>
          
            </li>
        </ul>

        <ul class="wx-locs">
          <li v-for="loc in locations" :key="loc.id" class="wx-loc" :class="{ 'is-active': loc.id === activeId }">
            <button class="wx-loc-pick" type="button" @click="selectWeatherPlace(loc.id)">
              <span class="wx-loc-main">
                <span class="wx-loc-name">{{ loc.name }}</span>
                <span class="wx-loc-cond">
                  <component v-if="metas[loc.id]" :is="condOf(loc.id).icon" :size="14" :stroke-width="1.6" />
                  <span>{{ metas[loc.id] ? condOf(loc.id).label : "—" }}</span>
                </span>
              </span>
              <span class="wx-loc-side">
                <span class="wx-loc-deg">{{ metas[loc.id] ? `${metas[loc.id].now.temp}°` : "—" }}</span>
                <span v-if="metas[loc.id]" class="wx-loc-range">
                  {{ t("card.weather.high", { n: metas[loc.id].days[0].max }) }} {{ t("card.weather.low", { n: metas[loc.id].days[0].min }) }}
                </span>
              </span>
            </button>
            <span class="wx-loc-acts">
              <GlassButton v-if="!isFirst(loc)" :icon="Pin" :label="t('common.pinned')" tone="photo" @click.stop="pinWeatherPlace(loc.id)" />
              <GlassButton v-if="locations.length > 1" :icon="Trash2" :label="t('common.delete')" variant="danger" tone="photo" @click.stop="removeWeatherPlace(loc.id)" />
            </span>
          </li>
        </ul>
      </aside>
</template>

<script setup lang="ts">
/**
 * 天气列表（详情右栏）
 *
 * 自成一体：搜索、区县定位、候选列表、已存地点（置顶 / 删除）。
 * 只对外抛两件事：`select(id)` 切换地点、`pick(place)` 新地点加入。
 */
import { computed, onBeforeUnmount, ref } from "vue"
import { LocateFixed, Pin, Trash2 } from "lucide-vue-next"
import { t } from "@/core/i18n"
import {
  addWeatherPlace,
  pinWeatherPlace,
  removeWeatherPlace,
  selectWeatherPlace,
  type WeatherPlace,
} from "@/core/store"
import { GlassButton, GlassField } from "@/ui/controls"
import { preciseLocate, searchPlaces } from "./weather"
import type { WeatherData } from "./weather"
import "./PlacesDrawer.css"
const props = defineProps<{
  open?: boolean
  places: WeatherPlace[]
  activeId: string
  metas: Record<string, WeatherData>
  sky: string
  condOf: (id: string) => { icon: unknown; label: string }
}>()

const keyword = ref("")
const hits = ref<WeatherPlace[]>([])
const searching = ref(false)
const searchError = ref("")
const locating = ref(false)

let timer: ReturnType<typeof setTimeout> | null = null
let token = 0

function onInput() {
  if (timer) clearTimeout(timer)
  const q = keyword.value.trim()
  if (!q) {
    token += 1
    hits.value = []
    searching.value = false
    searchError.value = ""
    return
  }
  timer = setTimeout(() => void run(q), 300)
}

async function run(q: string) {
  const mine = ++token
  searching.value = true
  searchError.value = ""
  try {
    const list = await searchPlaces(q)
    if (mine !== token) return
    hits.value = list
    if (!list.length) searchError.value = t("card.weather.places.notFound")
  } catch {
    if (mine !== token) return
    hits.value = []
    searchError.value = t("card.weather.places.searchFailed")
  } finally {
    if (mine === token) searching.value = false
  }
}

onBeforeUnmount(() => {
  token += 1
  if (timer) clearTimeout(timer)
})

function pick(hit: WeatherPlace) {
  addWeatherPlace(hit)
  keyword.value = ""
  hits.value = []
  searchError.value = ""
}

async function locate() {
  if (locating.value) return
  locating.value = true
  searchError.value = ""
  try {
    addWeatherPlace(await preciseLocate())
  } catch {
    searchError.value = t("card.weather.places.locateFailed")
  } finally {
    locating.value = false
  }
}

const isFirst = (loc: WeatherPlace) => props.places[0]?.id === loc.id
const regionOf = (loc: WeatherPlace) => [loc.admin].filter(Boolean).join(" · ")
const locations = computed(() => props.places)
</script>

