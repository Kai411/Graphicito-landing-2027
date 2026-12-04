<script setup lang="ts">
import { site } from '~/data/site'
const b = site.builduo

// a slow dithered interference field drifts behind the figures while the screen is on view
const field = ref<HTMLCanvasElement | null>(null)
const { $gsap } = useNuxtApp()
let stop = () => {}
onMounted(() => {
  const c = field.value!
  const still = prefersReducedMotion()
  let ink = cssRGB('--on-panel'), on = false, acc = 0
  const t0 = performance.now()
  const draw = () => ditherField(c, still ? 3 : (performance.now() - t0) / 1000, ink, 70)
  draw()
  const stopTheme = watch(useTheme().paletteVersion, () => { ink = cssRGB('--on-panel'); draw() })
  if (still) { stop = stopTheme; return }
  const io = new IntersectionObserver(([e]) => { on = !!e?.isIntersecting })
  io.observe(c)
  const tick = (_: number, dt: number) => { acc += dt; if (!on || acc < 40) return; acc = 0; draw() }
  $gsap.ticker.add(tick)
  stop = () => { stopTheme(); io.disconnect(); $gsap.ticker.remove(tick) }
})
onBeforeUnmount(() => stop())
</script>

<template>
  <ScreenSection id="builduo" labelledby="h-bd" ground="panel" stacked-align="center" class="overflow-clip">
    <canvas ref="field" width="240" height="135" aria-hidden="true" class="pointer-events-none absolute inset-0 size-full [image-rendering:pixelated] stacked:hidden" />
    <div class="wrap relative">
      <div class="grid w-full grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-end gap-14 max-[860px]:grid-cols-1 max-[860px]:gap-10">
        <div class="flex flex-col gap-[22px]">
          <h2 id="h-bd" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ b.title }}</h2>
          <p class="rv max-w-[46ch] text-lead text-on-panel-2">{{ b.lead }}</p>
          <div class="rv flex flex-wrap gap-3">
            <BaseButton :href="b.cta.href" variant="ghost" tone="panel" external>{{ b.cta.label }}</BaseButton>
          </div>
        </div>
        <div class="rv grid grid-cols-1 border-t border-on-panel/25" role="group" :aria-label="b.statsLabel">
          <DitherStat v-for="st in b.stats" :key="st.label" :value="st.value" :suffix="st.suffix" :label="st.label" />
        </div>
      </div>
    </div>
  </ScreenSection>
</template>
