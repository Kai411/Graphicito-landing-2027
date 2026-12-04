<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact

// A full-bleed band of the call to action in coarse dither, sliding past along the foot of the screen.
const strip = ref<HTMLCanvasElement[]>([])
const phrase = `${c.cta.label}  →  `.repeat(3)
let stop = () => {}
onMounted(() => {
  const { palette, paletteVersion } = useTheme()
  const draw = () => {
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif'
    const H = 26, m = document.createElement('canvas').getContext('2d')!
    m.font = `800 ${H * 1.06}px ${font}`
    if ('fontStretch' in m) (m as unknown as { fontStretch: string }).fontStretch = 'expanded'
    const W = Math.ceil(m.measureText(phrase).width * 1.12)
    strip.value.forEach((cv) => { cv.width = W; cv.height = H; ditherText(cv, phrase, 2, palette.brand, font) })
  }
  draw()
  document.fonts?.ready.then(draw)
  stop = watch(paletteVersion, draw)
})
onBeforeUnmount(() => stop())
</script>

<template>
  <ScreenSection id="contact" labelledby="h-contact" class="overflow-clip">
    <div class="wrap">
      <div class="flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full stacked:gap-5">
        <h2 id="h-contact" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ c.title }}</h2>
        <p class="rv max-w-[46ch] text-lead text-ink-2 stacked:text-base stacked:leading-normal">{{ c.lead }}</p>
        <CopyEmail class="rv" :email="site.email" />
        <div class="rv flex flex-wrap gap-3 stacked:grid stacked:grid-cols-2">
          <BaseButton :href="`mailto:${site.email}`">{{ c.cta.label }}</BaseButton>
        </div>
      </div>
    </div>
    <a
      :href="`mailto:${site.email}`"
      tabindex="-1"
      aria-hidden="true"
      class="marquee absolute inset-x-0 bottom-[3svh] flex h-[clamp(3.5rem,11vh,7rem)] overflow-hidden stacked:hidden"
    >
      <span class="track flex h-full shrink-0">
        <canvas v-for="k in 2" :key="k" :ref="(el) => { if (el) strip[k - 1] = el as HTMLCanvasElement }" class="block h-full w-auto shrink-0 [image-rendering:pixelated]" />
      </span>
    </a>
  </ScreenSection>
</template>

<style scoped>
.track { animation: slide 38s linear infinite; }
.marquee:hover .track { animation-play-state: paused; }
@keyframes slide { to { transform: translateX(-50%); } }
@media (prefers-reduced-motion: reduce) { .track { animation: none; } }
</style>
