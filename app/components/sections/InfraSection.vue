<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Infrastructure: a deploy run you scroll through.
 *
 * Wide screens with motion: the screen pins for five steps, one per stage of an example run. A
 * capsule of liquid glass steps down the stage list onto the current stage, stretching as it moves
 * and lensing the dithered scene behind it. Each stage it passes fills its dithered bar and reports
 * ok, and the 3D stack to the right opens a little further with every stage.
 * Phones, portrait screens and reduced motion: the finished run, listed.
 */
const s = site.infra
const n = s.pipeline.length
const story = ref(false)
const active = ref(n - 1)
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const listEl = ref<HTMLElement | null>(null)
const lensEl = ref<HTMLElement | null>(null)
const bars: HTMLCanvasElement[] = []
const { $gsap, $ScrollTrigger } = useNuxtApp()
const { palette, paletteVersion } = useTheme()
const cleanups: Array<() => void> = []
const pad = (k: number) => String(k + 1).padStart(2, '0')

function go(k: number) {
  const t = stage.pins.infrastructure?.trigger
  if (!t) return
  scrollToY(t.start + ((t.end - t.start) * k) / (n - 1))
}

onMounted(() => {
  const fills = bars.map(() => 1)
  const paint = () => bars.forEach((c, i) => ditherWipe(c, fills[i]!, palette.brand))
  paint()
  cleanups.push(watch(paletteVersion, paint))
  if (prefersReducedMotion()) return
  const sec = sectionRef.value!.$el
  const mm = $gsap.matchMedia()
  mm.add('(min-width: 48rem) and (min-aspect-ratio: 19/20)', () => {
    story.value = true
    const st = { pos: 0 }
    const tween = $gsap.to(st, {
      pos: n - 1,
      ease: 'none',
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: () => `+=${Math.round((n - 1) * innerHeight * 0.7)}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onRefresh: (self: { start: number; end: number }) => { stage.pins.infrastructure = { trigger: self, count: n } },
      },
    })
    stage.pins.infrastructure = { trigger: tween.scrollTrigger ?? null, count: n }
    nextTick(() => $ScrollTrigger.refresh())

    let rows: HTMLElement[] = []
    nextTick(() => { rows = [...listEl.value!.querySelectorAll<HTMLElement>('[data-row]')] })
    let last = 0, stretch = 0
    const tick = (_: number, dt: number) => {
      const r = sec.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight || !rows.length) return
      const p = st.pos
      const vel = (p - last) / Math.max(0.008, dt / 1000); last = p
      stretch += (Math.min(0.9, Math.abs(vel) * 0.35) - stretch) * 0.15
      const k = Math.round(p)
      if (k !== active.value) active.value = k
      stage.inf.ex = (p / (n - 1)) * 1.05
      stage.inf.rot = (p / (n - 1)) * -0.18

      // the lens sits on the current row, interpolated between rows, and stretches while moving
      const i0 = Math.min(n - 2, Math.floor(p)), f = p - i0
      const a = rows[i0]!, b = rows[i0 + 1]!
      const y = a.offsetTop + (b.offsetTop - a.offsetTop) * f
      if (lensEl.value) lensEl.value.style.transform = `translate3d(0,${y.toFixed(1)}px,0) scale(${(1 - stretch * 0.04).toFixed(3)},${(1 + stretch * 0.5).toFixed(3)})`
      rows.forEach((row, i) => {
        const d = Math.abs(i - p), near = Math.max(0, 1 - d)
        row.style.setProperty('--near', near.toFixed(3))
        const fill = Math.max(0, Math.min(1, p - i + 1))
        if (Math.abs(fill - fills[i]!) > 0.004) { fills[i] = fill; ditherWipe(bars[i]!, fill, palette.brand) }
      })
    }
    $gsap.ticker.add(tick)
    return () => {
      $gsap.ticker.remove(tick)
      delete stage.pins.infrastructure
      stage.inf.ex = 0; stage.inf.rot = 0
      story.value = false
      active.value = n - 1
      fills.fill(1); paint()
    }
  })
  cleanups.push(() => mm.revert())
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <ScreenSection id="infrastructure" ref="sectionRef" labelledby="h-infra" stacked-align="end" class="overflow-clip">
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

      <div ref="listEl" role="img" :aria-label="s.terminalLabel" class="rv relative flex flex-col" :class="{ story }">
        <div v-if="story" ref="lensEl" class="pointer-events-none absolute inset-x-0 top-0 z-0 origin-center will-change-transform" aria-hidden="true">
          <LiquidGlass bare :zoom="0.72" :tint="0.55" class="h-[var(--row)] rounded-full" />
        </div>
        <div
          v-for="(b, i) in s.pipeline"
          :key="b.label"
          data-row
          class="row relative z-[1] grid h-[var(--row)] grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-x-3 px-[clamp(18px,2vw,28px)] font-mono"
          :aria-current="story && active === i ? 'step' : undefined"
          @click="go(i)"
        >
          <span class="text-xs text-ink-2">{{ pad(i) }}</span>
          <span class="label flex min-w-0 items-baseline gap-3">
            <b class="shrink-0 font-semibold">{{ b.label }}</b>
            <span class="detail min-w-0 truncate text-sm text-ink-2">{{ b.detail }}</span>
          </span>
          <span class="flex items-center gap-2.5">
            <canvas :ref="(el) => { if (el) bars[i] = el as HTMLCanvasElement }" width="40" height="8" aria-hidden="true" class="h-2.5 w-16 [image-rendering:pixelated]" />
          </span>
        </div>
      </div>
    </div>
  </ScreenSection>
</template>

<style scoped>
[role="img"] { --row: clamp(52px, 8.6vh, 76px); --near: 1; }
.row { border-bottom: 1px solid color-mix(in srgb, var(--ink) 14%, transparent); }
.row b { font-size: 1rem; }
.story .row { cursor: pointer; }
.story .row b { transform-origin: left center; transform: scale(calc(1 + var(--near) * 0.45)); display: inline-block; }
.story .row .detail { opacity: calc(0.35 + var(--near) * 0.65); transform: translateX(calc(var(--near) * 1.6rem)); }
@media (max-width: 47.99rem), (max-aspect-ratio: 19/20) { [role="img"] { --row: 54px; } }
</style>
