<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Infrastructure: an example deploy run as a list of stages, one normal screen (no pin).
 *
 * Pointing at a stage (hover, keyboard focus or a tap) makes it current: a capsule of liquid glass
 * glides onto it, stretching as it travels and lensing the dithered 3D stack behind, the stage grows,
 * the stages up to it fill their dithered bars, and the 3D stack opens further the later the stage.
 * Phones, portrait screens and reduced motion: no glass, the same list with the last stage current.
 */
const s = site.infra
const n = s.pipeline.length
const wide = ref(false)
const active = ref(n - 1)
const listEl = ref<HTMLElement | null>(null)
const lensEl = ref<HTMLElement | null>(null)
const bars: HTMLCanvasElement[] = []
const { $gsap } = useNuxtApp()
const { palette, paletteVersion } = useTheme()
const cleanups: Array<() => void> = []
const pad = (k: number) => String(k + 1).padStart(2, '0')

function pick(i: number) { active.value = i }

onMounted(() => {
  const still = prefersReducedMotion()
  const fills = bars.map(() => 1)
  const paint = () => bars.forEach((c, i) => ditherWipe(c, fills[i]!, palette.brand))
  paint()
  cleanups.push(watch(paletteVersion, paint))
  const mm = $gsap.matchMedia()
  mm.add('(min-width: 48rem) and (min-aspect-ratio: 19/20)', () => { wide.value = true; return () => { wide.value = false } })
  cleanups.push(() => mm.revert())

  // Everything eases toward the current stage: lens position, row emphasis, bar fills, 3D opening.
  const cur = { p: active.value }
  let stretch = 0, lastP = cur.p
  let rowEls: HTMLElement[] = []
  const rows = () => (rowEls.length ? rowEls : (rowEls = [...(listEl.value?.querySelectorAll<HTMLElement>('[data-row]') ?? [])]))
  const tick = (_: number, dt: number) => {
    const rs = rows()
    if (!rs.length) return
    const k = still ? 1 : 1 - Math.exp(-(dt / 1000) * 9)
    cur.p += (active.value - cur.p) * k
    const p = cur.p
    stretch += (Math.min(0.9, Math.abs(p - lastP) / Math.max(0.008, dt / 1000) * 0.3) - stretch) * 0.2; lastP = p
    stage.inf.ex = (p / (n - 1)) * 1.05
    stage.inf.rot = (p / (n - 1)) * -0.18
    const i0 = Math.max(0, Math.min(n - 2, Math.floor(p))), f = p - i0
    const a = rs[i0]!, b = rs[i0 + 1]!
    const y = a.offsetTop + (b.offsetTop - a.offsetTop) * f
    if (lensEl.value) lensEl.value.style.transform = `translate3d(0,${y.toFixed(1)}px,0) scale(${(1 - stretch * 0.04).toFixed(3)},${(1 + stretch * 0.5).toFixed(3)})`
    rs.forEach((row, i) => {
      row.style.setProperty('--near', Math.max(0, 1 - Math.abs(i - p)).toFixed(3))
      const fill = Math.max(0, Math.min(1, p - i + 1))
      if (Math.abs(fill - fills[i]!) > 0.004) { fills[i] = fill; ditherWipe(bars[i]!, fill, palette.brand) }
    })
  }
  $gsap.ticker.add(tick)
  cleanups.push(() => { $gsap.ticker.remove(tick); stage.inf.ex = 0; stage.inf.rot = 0 })
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <ScreenSection id="infrastructure" labelledby="h-infra" stacked-align="end" class="overflow-clip">
    <div class="wrap grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)_minmax(0,2fr)] items-center gap-[clamp(32px,4.5vw,80px)] stacked:grid-cols-1 stacked:gap-8">
      <div class="flex flex-col gap-[clamp(20px,3.4vh,32px)]">
        <h2 id="h-infra" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ s.title }}</h2>
        <div class="rv flex flex-col gap-5 border-t-2 border-ink pt-[clamp(18px,3vh,28px)] stacked:gap-4">
          <div v-for="c in s.columns" :key="c.title">
            <h3 class="mb-1.5 text-[1.0625rem] stacked:text-base">{{ c.title }}</h3>
            <p class="max-w-[42ch] text-base leading-relaxed text-ink-2 stacked:text-[0.9375rem] stacked:leading-snug">{{ c.body }}</p>
          </div>
        </div>
      </div>

      <div ref="listEl" role="group" :aria-label="s.terminalLabel" class="rv relative flex flex-col" :class="{ wide }" @pointerleave="(e: PointerEvent) => { if (e.pointerType !== 'touch') pick(n - 1) }">
        <div v-if="wide" ref="lensEl" class="pointer-events-none absolute inset-x-0 top-0 z-0 origin-center will-change-transform" aria-hidden="true">
          <LiquidGlass bare :zoom="0.72" :tint="0.55" class="h-[var(--row)] rounded-full" />
        </div>
        <button
          v-for="(b, i) in s.pipeline"
          :key="b.label"
          type="button"
          data-row
          class="row relative z-[1] grid h-[var(--row)] w-full cursor-pointer grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-x-3 px-[clamp(18px,2vw,28px)] text-left font-mono focus-visible:outline-offset-[-2px]"
          :aria-pressed="active === i"
          @pointerenter="pick(i)"
          @focus="pick(i)"
          @click="pick(i)"
        >
          <span class="text-xs text-ink-2">{{ pad(i) }}</span>
          <span class="label flex min-w-0 items-baseline gap-3">
            <b class="shrink-0 font-semibold">{{ b.label }}</b>
            <span class="detail min-w-0 truncate text-sm text-ink-2">{{ b.detail }}</span>
          </span>
          <canvas :ref="(el) => { if (el) bars[i] = el as HTMLCanvasElement }" width="40" height="8" aria-hidden="true" class="h-2.5 w-16 [image-rendering:pixelated]" />
        </button>
      </div>
    </div>
  </ScreenSection>
</template>

<style scoped>
[role="group"] { --row: clamp(52px, 8.6vh, 76px); --near: 1; }
.row { border-bottom: 1px solid color-mix(in srgb, var(--ink) 14%, transparent); }
.row b { font-size: 1rem; }
.row b { transform-origin: left center; transform: scale(calc(1 + var(--near) * 0.3)); display: inline-block; }
.wide .row b { transform-origin: left center; transform: scale(calc(1 + var(--near) * 0.45)); display: inline-block; }
.row .detail { opacity: calc(0.35 + var(--near) * 0.65); transform: translateX(calc(var(--near) * 1.6rem)); }
@media (max-width: 47.99rem), (max-aspect-ratio: 19/20) { [role="group"] { --row: 54px; } }
</style>
