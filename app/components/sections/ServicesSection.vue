<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Services: a sideways run past the 3D object.
 *
 * Wide screens with motion: the screen pins and scrolling drives a horizontal track of screens, an
 * introduction and then one per service. The dithered 3D device stays put behind the track and turns
 * for each service. Each service brings a sheet of liquid glass that slides over the device and bends
 * it, carrying the name and description, beside a live dithered scene that resolves from coarse to
 * fine pixels as it reaches the middle. Giant names drift behind at a slower speed, and fast scrolling
 * leans the scenes into the motion.
 * Phones, portrait screens and reduced motion: one card per service, each with its own scene.
 */
const items = site.services.items
const n = items.length
const S = n + 1 // the introduction, then one screen per service
const active = ref(0)
const story = ref(false)
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const trackEl = ref<HTMLElement | null>(null)
const ghostEl = ref<HTMLElement | null>(null)
const barEl = ref<HTMLElement | null>(null)
const tileCanvases: HTMLCanvasElement[] = []
const cardCanvases: HTMLCanvasElement[] = []
const { $gsap, $ScrollTrigger } = useNuxtApp()
const { palette, paletteVersion } = useTheme()
const cleanups: Array<() => void> = []
const NO_MOTION = { rot: 0, ex: 0, seam: 0 }
const pad = (k: number) => String(k + 1).padStart(2, '0')

function go(k: number) {
  const t = stage.pins.services?.trigger
  if (!t) return
  scrollToY(t.start + ((t.end - t.start) * k) / (S - 1))
}

/** Cards (list layout): each plays its own scene while on screen; reduced motion shows one still frame. */
function startCards(): () => void {
  const cs = cardCanvases.filter(c => c.isConnected)
  const rs = cs.map(c => new SceneDither(c))
  const draw = (i: number, t: number) => rs[i]!.render(i, t, palette.brand, palette.paper, palette.ink, 2) // 2px cells: no moiré near 1:1 scale
  const redraw = () => rs.forEach((_, i) => draw(i, 2))
  redraw()
  const stopWatch = watch(paletteVersion, redraw)
  if (prefersReducedMotion()) return stopWatch
  const on = new Set<number>()
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { const i = cs.indexOf(e.target as HTMLCanvasElement); if (e.isIntersecting) on.add(i); else on.delete(i) })
  })
  cs.forEach(c => io.observe(c))
  const t0 = performance.now()
  let acc = 0
  const tick = (_: number, dt: number) => {
    acc += dt; if (acc < 33) return; acc = 0
    const t = 2 + (performance.now() - t0) / 1000
    on.forEach(i => draw(i, t))
  }
  $gsap.ticker.add(tick)
  return () => { stopWatch(); io.disconnect(); $gsap.ticker.remove(tick) }
}

onMounted(() => {
  const sec = sectionRef.value!.$el
  if (prefersReducedMotion()) {
    nextTick(() => { cleanups.push(startCards()) })
    return
  }
  const mm = $gsap.matchMedia()
  mm.add('(min-width: 48rem) and (min-aspect-ratio: 19/20)', () => {
    story.value = true
    const st = { pos: 0 }
    const tween = $gsap.to(st, {
      pos: S - 1,
      ease: 'none',
      scrollTrigger: {
        trigger: sec,
        start: 'top top',
        end: () => `+=${Math.round((S - 1) * innerHeight * 0.9)}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onRefresh: (self: { start: number; end: number }) => { stage.pins.services = { trigger: self, count: S } },
      },
    })
    stage.pins.services = { trigger: tween.scrollTrigger ?? null, count: S }
    nextTick(() => $ScrollTrigger.refresh())

    type Slide = { el: HTMLElement; tile: HTMLElement | null; card: HTMLElement | null; scene: SceneDither | null }
    let slides: Slide[] = []
    nextTick(() => {
      slides = [...trackEl.value!.querySelectorAll<HTMLElement>('[data-slide]')].map((el, i) => {
        const cv = i > 0 ? tileCanvases[i - 1] : undefined
        return { el, tile: el.querySelector<HTMLElement>('[data-tile]'), card: el.querySelector<HTMLElement>('[data-card]'), scene: cv ? new SceneDither(cv) : null }
      })
    })
    const motionOf = (i: number) => (items[i - 1]?.motion ?? NO_MOTION)

    const t0 = performance.now()
    let last = 0, skew = 0
    const tick = (_: number, dt: number) => {
      const r = sec.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight || !slides.length) return
      const p = st.pos, t = (performance.now() - t0) / 1000, W = trackEl.value!.offsetWidth
      const vel = (p - last) / Math.max(0.008, dt / 1000); last = p
      skew += (Math.max(-7, Math.min(7, -vel * 3.2)) - skew) * 0.12

      const k = Math.round(p)
      if (k !== active.value) active.value = k
      // the 3D object turns and opens for each service
      const i0 = Math.floor(p), f = p - i0, e = f * f * (3 - 2 * f), m0 = motionOf(i0), m1 = motionOf(i0 + 1)
      stage.svc.rot = m0.rot + (m1.rot - m0.rot) * e
      stage.svc.ex = m0.ex + (m1.ex - m0.ex) * e
      stage.svc.seam = m0.seam + (m1.seam - m0.seam) * e

      trackEl.value!.style.transform = `translate3d(${(-p * W).toFixed(1)}px,0,0)`
      if (ghostEl.value) ghostEl.value.style.transform = `translate3d(${(-(p / (S - 1)) * Math.max(0, ghostEl.value.scrollWidth - W)).toFixed(1)}px,0,0)`
      if (barEl.value) barEl.value.style.transform = `scaleX(${(p / (S - 1)).toFixed(4)})`

      slides.forEach((s, i) => {
        const d = i - p, ad = Math.abs(d)
        if (ad > 1.4) return
        if (s.tile) s.tile.style.transform = `translate3d(${(d * W * 0.16).toFixed(1)}px,${(ad * 30).toFixed(1)}px,0) skewX(${skew.toFixed(2)}deg) rotate(${(d * -4).toFixed(2)}deg)`
        if (s.card) s.card.style.transform = `translate3d(${(d * W * -0.1).toFixed(1)}px,${(ad * -24).toFixed(1)}px,0)`
        if (s.scene) {
          const cell = 1 + Math.round(Math.min(1, ad * 1.6) * 9)
          s.scene.render(i - 1, t, palette.brand, palette.paper, palette.ink, cell)
        }
      })
    }
    $gsap.ticker.add(tick)
    return () => {
      $gsap.ticker.remove(tick)
      delete stage.pins.services
      stage.svc.rot = 0; stage.svc.ex = 0; stage.svc.seam = 0
      story.value = false
    }
  })
  mm.add('not all and (min-width: 48rem) and (min-aspect-ratio: 19/20)', () => {
    let stop = () => {}
    nextTick(() => { stop = startCards() })
    return () => stop()
  })
  cleanups.push(() => mm.revert())
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <ScreenSection id="services" ref="sectionRef" labelledby="h-svc" class="overflow-clip" :class="{ 'stacked:items-start': !story }">
    <!-- Story: a horizontal track of screens over the fixed 3D object -->
    <template v-if="story">
      <div
        ref="ghostEl"
        aria-hidden="true"
        class="pointer-events-none absolute bottom-[1svh] left-0 z-0 flex gap-[0.5em] font-display text-[clamp(4rem,1rem+8vw,10rem)] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-ink/[0.07] will-change-transform [font-stretch:125%]"
      >
        <span v-for="s in items" :key="s.title">{{ s.title }}</span>
      </div>

      <div class="absolute inset-0 z-[1] overflow-clip">
        <div ref="trackEl" class="flex h-full w-full will-change-transform">
          <!-- introduction -->
          <div data-slide class="flex h-full w-full shrink-0 items-center pt-[var(--head)]">
            <div class="wrap">
              <div class="flex max-w-[min(620px,48%)] flex-col gap-[clamp(18px,3vh,28px)]">
                <h2 id="h-svc" class="text-h2">{{ site.services.title }}</h2>
                <p class="max-w-[40ch] text-lead leading-relaxed text-ink-2">{{ site.services.lead }}</p>
                <ol class="mt-2 flex flex-col border-t-2 border-ink">
                  <li v-for="(s, i) in items" :key="s.title" class="border-b border-ink/15">
                    <button type="button" class="group flex w-full cursor-pointer items-baseline gap-4 py-[clamp(8px,1.3vh,12px)] text-left focus-visible:outline-offset-2" @click="go(i + 1)">
                      <span class="font-mono text-xs text-ink-2 group-hover:text-brand">{{ pad(i) }}</span>
                      <span class="font-display text-h3 font-extrabold tracking-[-0.01em] [font-stretch:112%] group-hover:text-brand">{{ s.title }}</span>
                    </button>
                  </li>
                </ol>
              </div>
            </div>
          </div>
          <!-- one screen per service -->
          <div v-for="(s, i) in items" :key="s.title" data-slide class="flex h-full w-full shrink-0 items-center pt-[var(--head)]">
            <div class="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-[clamp(28px,4vw,72px)]">
              <div data-tile class="relative will-change-transform">
                <canvas :ref="(el) => { if (el) tileCanvases[i] = el as HTMLCanvasElement }" aria-hidden="true" class="block aspect-[4/3] w-full max-h-[58svh] rounded-[20px] bg-paper object-cover ring-2 ring-ink [image-rendering:pixelated]" />
              </div>
              <LiquidGlass data-card :zoom="0.86" :tint="1.7" class="mt-[18svh] will-change-transform" :aria-current="active === i + 1 ? 'step' : undefined">
                <p class="font-mono text-sm text-brand">{{ pad(i) }} of {{ pad(n - 1) }}</p>
                <h3 class="mt-3 font-display text-[clamp(2.25rem,min(4.4vw,8vh),4.5rem)] leading-[0.98] font-extrabold tracking-[-0.03em] [overflow-wrap:normal] [font-stretch:115%]">{{ s.title }}</h3>
                <p class="mt-5 max-w-[30ch] text-lead leading-relaxed text-ink">{{ s.description }}</p>
              </LiquidGlass>
            </div>
          </div>
        </div>
      </div>

      <div class="wrap pointer-events-none absolute inset-x-0 bottom-[clamp(18px,3.5svh,36px)] z-[2]" aria-hidden="true">
        <div class="h-[3px] bg-ink/15"><i ref="barEl" class="block h-full origin-left bg-brand" style="transform: scaleX(0)" /></div>
      </div>
    </template>

    <!-- List: phones, portrait screens, reduced motion -->
    <div v-else class="wrap relative z-[1] flex flex-col gap-8">
      <div class="flex max-w-[640px] flex-col gap-[clamp(16px,2.6vh,26px)]">
        <h2 id="h-svc" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ site.services.title }}</h2>
        <p class="rv max-w-[40ch] text-lead leading-relaxed text-ink-2">{{ site.services.lead }}</p>
      </div>
      <ul class="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 stacked:grid-cols-1">
        <li v-for="(s, i) in items" :key="s.title" class="rv overflow-hidden rounded-[18px] bg-paper ring-2 ring-ink">
          <canvas :ref="(el) => { if (el) cardCanvases[i] = el as HTMLCanvasElement }" aria-hidden="true" class="block aspect-[4/3] w-full border-b-2 border-ink object-cover [image-rendering:pixelated] stacked:aspect-[16/9]" />
          <div class="flex items-baseline gap-3 p-5 stacked:p-4">
            <span class="font-mono text-xs text-brand">{{ pad(i) }}</span>
            <div>
              <h3 class="font-display text-[1.5rem] leading-[1.1] font-extrabold tracking-[-0.015em] [font-stretch:112%] stacked:text-[1.3rem]">{{ s.title }}</h3>
              <p class="mt-1.5 text-base leading-relaxed text-ink-2 stacked:text-[0.9375rem]">{{ s.description }}</p>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </ScreenSection>
</template>
