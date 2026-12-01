<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Loading screen shown until the first screen is ready. The bar fills with a two-ink ordered dither
 * whose leading edge breaks up into dots; the figure is the real share of assets loaded. It lifts
 * away with a wipe, and the hero intro starts as it goes. Hidden without JavaScript.
 */
const visible = ref(true)
const el = ref<HTMLElement | null>(null)
const bar = ref<HTMLCanvasElement | null>(null)
const shown = ref(0)
const { $gsap } = useNuxtApp()
const { palette, paletteVersion } = useTheme()

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const W = 160, H = 4 // bar in cells; each cell is 2 CSS px
function drawBar(p: number) {
  const c = bar.value, ctx = c?.getContext('2d')
  if (!c || !ctx) return
  const red = `rgb(${palette.brand.map(v => Math.round(v * 255)).join(',')})`
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = red
  const edge = p * (W + 10)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const t = (BAYER4[(y & 3) * 4 + (x & 3)]! + 0.5) / 16
      const fill = Math.min(1, Math.max(0, (edge - x) / 10)) // solid behind the edge, dithered across it
      if (fill > t) ctx.fillRect(x, y, 1, 1)
    }
}

onMounted(() => {
  const still = prefersReducedMotion()
  const html = document.documentElement
  html.style.overflow = 'hidden'
  window.scrollTo(0, 0)

  // What the first screen needs.
  loader.add('fonts'); loader.add('stage')
  document.fonts?.ready.then(() => loader.done('fonts')) ?? loader.done('fonts')
  site.work.projects.forEach((p, i) => {
    if (!p.image) return
    const name = `img${i}`, img = new Image()
    loader.add(name)
    img.src = asset(p.image)
    img.decode().catch(() => {}).finally(() => loader.done(name))
  })

  const t0 = performance.now(), MIN = still ? 0 : 900, MAX = 8000
  const prog = { v: 0 }
  let leaving = false
  const render = () => { shown.value = Math.round(prog.v * 100); drawBar(prog.v) }
  const leave = () => {
    if (leaving) return
    leaving = true
    $gsap.to(prog, { v: 1, duration: still ? 0 : 0.35, ease: 'power2.out', onUpdate: render, onComplete: () => {
      html.style.overflow = ''
      loader.finish()
      const done = () => { visible.value = false }
      if (still) $gsap.to(el.value, { opacity: 0, duration: 0.2, onComplete: done })
      else $gsap.to(el.value, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'power3.inOut', delay: 0.15, onComplete: done })
    } })
  }
  const update = () => {
    const p = loader.progress()
    $gsap.to(prog, { v: p * 0.96, duration: 0.5, ease: 'power2.out', overwrite: true, onUpdate: render })
    if (p >= 1) setTimeout(leave, Math.max(0, MIN - (performance.now() - t0)))
  }
  const off = loader.onChange(update)
  update()
  setTimeout(leave, MAX) // never trap anyone behind a slow asset
  watch(paletteVersion, () => drawBar(prog.v))
  onBeforeUnmount(() => { off(); html.style.overflow = '' })
})
</script>

<template>
  <div
    v-if="visible"
    ref="el"
    id="loader"
    role="status"
    aria-live="polite"
    :aria-label="`Loading, ${shown} percent`"
    class="fixed inset-0 z-50 flex items-center justify-center bg-paper text-ink [clip-path:inset(0%_0%_0%_0%)]"
  >
    <div class="flex w-[min(320px,calc(100vw-40px))] flex-col gap-5">
      <span class="font-display text-[clamp(2rem,1.4rem+2vw,3rem)] leading-none font-extrabold tracking-[-0.02em] [font-stretch:125%]">{{ site.name }}</span>
      <canvas ref="bar" :width="W" :height="H" aria-hidden="true" class="block h-2 w-full bg-fog/60 [image-rendering:pixelated]" />
      <span class="text-sm text-ink-2 tabular-nums" aria-hidden="true">{{ shown }}%</span>
    </div>
  </div>
</template>
