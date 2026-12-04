<script setup lang="ts">
/**
 * A track-record figure drawn as big coarse dither. It counts up once when its screen comes into
 * view, and a light band drifts through the pixels while it is on screen. The real figure is in the
 * markup for screen readers and as a fallback without JS.
 */
const props = defineProps<{ value: number; suffix?: string; label: string }>()
const text = (v: number) => `${v}${props.suffix ?? ''}`
const el = ref<HTMLElement | null>(null)
const cv = ref<HTMLCanvasElement | null>(null)
const live = ref(false)
const { $gsap, $ScrollTrigger } = useNuxtApp()
const { palette, paletteVersion } = useTheme()
const cleanups: Array<() => void> = []

onMounted(() => {
  const c = cv.value!
  const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif'
  const o = { v: props.value }
  const t0 = performance.now()
  const draw = () => ditherText(c, text(Math.round(o.v)), prefersReducedMotion() ? 2 : (performance.now() - t0) / 1000, palette.brand, font)
  live.value = true
  document.fonts?.ready.then(draw)
  draw()
  cleanups.push(watch(paletteVersion, draw))
  if (prefersReducedMotion()) return
  const sec = el.value!.closest('[data-screen]') ?? el.value!
  o.v = 0; draw()
  const st = $ScrollTrigger.create({
    trigger: sec, start: 'top 55%', once: true,
    onEnter: () => $gsap.to(o, { v: props.value, duration: 1.8, ease: 'power2.out' }),
  })
  let on = false, acc = 0
  const io = new IntersectionObserver(([e]) => { on = !!e?.isIntersecting })
  io.observe(c)
  const tick = (_: number, dt: number) => { acc += dt; if (!on || acc < 40) return; acc = 0; draw() }
  $gsap.ticker.add(tick)
  cleanups.push(() => { st.kill(); io.disconnect(); $gsap.ticker.remove(tick) })
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <div ref="el" class="flex items-end justify-between gap-6 border-b border-on-panel/25 py-[clamp(10px,1.8vh,18px)]">
    <span class="relative block h-[clamp(3.4rem,10vh,6.4rem)]">
      <canvas ref="cv" width="84" height="30" aria-hidden="true" class="block h-full w-auto [image-rendering:pixelated]" :class="{ invisible: !live }" />
      <strong class="absolute inset-0 font-display text-stat font-extrabold text-brand" :class="live ? 'sr-only' : ''">{{ text(value) }}</strong>
    </span>
    <span class="pb-2 text-end text-base text-on-panel-2">{{ label }}</span>
  </div>
</template>
