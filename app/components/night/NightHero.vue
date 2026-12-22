<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Client work on three screens in front of the glow. The picture is in layers so it can move: the
 * room, a drifting light, then one cut-out per device. The devices hover and follow the pointer a
 * little, the nearest one most. Wide layouts set the text over the dark left side; phones put the
 * picture above the text.
 */
const h = site.hero
const { isLight } = useNightTheme()
// Where each cut-out sits in the 16:10 picture, in percent (site.py prints these), back to front.
const devices = [
  { name: 'netflix', depth: 0.35, box: [83.177, 21.833, 16.823, 52.75], alt: 'A tall screen showing the Netflix site' },
  { name: 'maybank', depth: 0.6, box: [46.562, 30.583, 36.875, 42.667], alt: 'A tablet showing the Maybank site' },
  { name: 'yes', depth: 1, box: [75.104, 34.167, 16.927, 45.083], alt: 'A phone showing the Yes app' },
]
const pic = ref<HTMLElement | null>(null)
const { $gsap } = useNuxtApp()
let stop = () => {}
onMounted(() => {
  if (prefersReducedMotion() || isStackedLayout()) return
  const el = pic.value!
  const t = $gsap.to(el, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } })
  const x = $gsap.quickTo(el, '--px', { duration: 0.9, ease: 'power3.out' })
  const y = $gsap.quickTo(el, '--py', { duration: 0.9, ease: 'power3.out' })
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || scrollY > innerHeight) return
    x(e.clientX / innerWidth - 0.5)
    y(e.clientY / innerHeight - 0.5)
  }
  addEventListener('pointermove', move, { passive: true })
  stop = () => { t.scrollTrigger?.kill(); t.kill(); removeEventListener('pointermove', move) }
})
onBeforeUnmount(() => stop())
const clients = h.clients
</script>

<template>
  <section id="hero" aria-labelledby="n-hero" class="relative overflow-clip">
    <div class="relative flex min-h-[min(100svh,1100px)] items-end overflow-clip pt-[calc(var(--head)+32px)] pb-[clamp(36px,6vh,64px)] stacked:min-h-0 stacked:flex-col stacked:items-stretch stacked:pt-(--head) stacked:pb-10">
      <div ref="pic" class="hero-pic absolute inset-0 stacked:relative stacked:inset-auto stacked:aspect-square stacked:max-h-[52svh] stacked:w-full" style="--px: 0; --py: 0">
        <div v-for="mode in ['dark', 'light']" :key="mode" class="set lights" :class="mode" :aria-hidden="(mode === 'light') !== isLight">
          <img :src="asset(`/images/night/hero-${mode}.webp`)" alt="" width="1440" height="900" :loading="mode === 'light' ? 'lazy' : undefined" :fetchpriority="mode === 'dark' ? 'high' : undefined" class="absolute inset-0 size-full">
          <div class="drift" />
          <div v-for="d in devices" :key="d.name" class="device" :style="{ '--d': d.depth, left: `${d.box[0]}%`, top: `${d.box[1]}%`, width: `${d.box[2]}%`, height: `${d.box[3]}%` }">
            <img :src="asset(`/images/night/hero-${mode}-${d.name}.webp`)" :alt="d.alt" :loading="mode === 'light' ? 'lazy' : undefined">
          </div>
        </div>
      </div>
      <div class="wrap relative">
        <div class="flex flex-col items-start gap-6 stacked:gap-5 stacked:pt-7">
          <h1 id="n-hero" class="max-w-[7.6em]"><NightTitle :text="h.title" hue="used by millions." /></h1>
          <p class="t-lead max-w-[25rem]">{{ h.lead }}</p>
          <div class="flex flex-wrap gap-3">
            <NightButton :href="h.primary.href">{{ h.primary.label }}</NightButton>
            <NightButton :href="h.secondary.href" variant="ghost">{{ h.secondary.label }}</NightButton>
          </div>
        </div>
      </div>
    </div>
    <div class="relative border-b border-fog bg-paper">
      <p class="wrap py-[22px] text-[0.9375rem] leading-normal text-ink-2">
        {{ h.clientsLabel }} <span class="text-ink">{{ clients.slice(0, -1).join(', ') }} and {{ clients.at(-1) }}</span>
      </p>
    </div>
  </section>
</template>
