<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Services, in live dither, around the 3D object.
 *
 * The screen is transparent, so the dithered device stack from the stage sits behind it and turns,
 * opens and closes for each service. Wide screens with motion: the screen pins and each scroll step
 * moves to the next service. A tilted "screen" plays a small animated scene per service in two-ink
 * dither and, between steps, dissolves block by block into the next scene behind a moving front. A
 * coarse dithered counter rolls to the new number and the caption scrambles through dither glyphs.
 * Phones, portrait screens and reduced motion: one card per service, each with its own scene.
 */
const items = site.services.items
const n = items.length
const active = ref(0)
const story = ref(false)
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const panelEl = ref<HTMLElement | null>(null)
const captionEl = ref<HTMLElement | null>(null)
const sceneEl = ref<HTMLCanvasElement | null>(null)
const numeralEl = ref<HTMLCanvasElement | null>(null)
const fillEls: HTMLElement[] = []
const cardCanvases: HTMLCanvasElement[] = []
const { $gsap, $ScrollTrigger } = useNuxtApp()
const { palette, paletteVersion } = useTheme()
const cleanups: Array<() => void> = []
const NO_MOTION = { rot: 0, ex: 0, seam: 0 }

const pad = (k: number) => String(k + 1).padStart(2, '0')
const shownTitle = ref(items[0]!.title)
const GLYPHS = '░▒▓█▚▞'

/** Swap the caption title by scrambling it through dither glyphs, left to right. */
let scrambleRun = 0
function scrambleTo(text: string) {
  const run = ++scrambleRun, t0 = performance.now(), dur = 520
  const step = () => {
    if (run !== scrambleRun) return
    const u = (performance.now() - t0) / dur
    let out = ''
    for (let i = 0; i < text.length; i++) {
      const at = (i / text.length) * 0.7
      out += u >= at + 0.3 || text[i] === ' ' ? text[i] : u >= at ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : ' '
    }
    shownTitle.value = out
    if (u < 1) requestAnimationFrame(step); else shownTitle.value = text
  }
  step()
}

function go(k: number) {
  const t = stage.pins.services?.trigger
  if (!t) return
  scrollToY(t.start + ((t.end - t.start) * k) / (n - 1))
}

const displayFont = () => getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif'

/** Cards (list layout): each plays its own scene while on screen; reduced motion shows one still frame. */
function startCards(): () => void {
  const cs = cardCanvases.filter(c => c.isConnected)
  const rs = cs.map(c => new SceneDither(c))
  const draw = (i: number, t: number) => rs[i]!.render(i, t, palette.brand, palette.paper, palette.ink)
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
    acc += dt; if (acc < 33) return; acc = 0 // ~30fps is plenty for small dithered loops
    const t = 2 + (performance.now() - t0) / 1000
    on.forEach(i => draw(i, t))
  }
  $gsap.ticker.add(tick)
  return () => { stopWatch(); io.disconnect(); $gsap.ticker.remove(tick) }
}

onMounted(() => {
  const sec = sectionRef.value!.$el
  if (prefersReducedMotion()) {
    nextTick(() => { const stop = startCards(); cleanups.push(stop) })
    return
  }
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
        end: () => `+=${Math.round((n - 1) * innerHeight * 0.8)}`,
        pin: true,
        scrub: 0.9,
        invalidateOnRefresh: true,
        onRefresh: (self: { start: number; end: number }) => { stage.pins.services = { trigger: self, count: n } },
      },
    })
    stage.pins.services = { trigger: tween.scrollTrigger ?? null, count: n }
    nextTick(() => $ScrollTrigger.refresh())

    let scene: SceneDither | null = null, numeral: NumeralDither | null = null, font = displayFont()
    nextTick(() => {
      if (sceneEl.value) scene = new SceneDither(sceneEl.value)
      if (numeralEl.value) numeral = new NumeralDither(numeralEl.value)
      document.fonts?.ready.then(() => { font = displayFont() })
    })

    const tilt = { x: 0, y: 0 }, tt = { x: 0, y: 0 }
    const onMove = (e: PointerEvent) => { if (e.pointerType === 'touch') return; tt.x = e.clientX / innerWidth - 0.5; tt.y = e.clientY / innerHeight - 0.5 }
    sec.addEventListener('pointermove', onMove)

    const t0 = performance.now()
    let shown = 0
    const tick = () => {
      const r = sec.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) return
      const p = st.pos, t = (performance.now() - t0) / 1000
      const k = Math.min(n - 1, Math.floor(p)), tr = k >= n - 1 ? 0 : SceneDither.mix(p)
      const now = tr > 0.5 ? k + 1 : k
      if (now !== shown) { shown = now; active.value = now; scrambleTo(items[now]!.title) }

      // the 3D object turns and opens for each service
      const m0 = items[k]!.motion ?? NO_MOTION, m1 = items[Math.min(n - 1, k + 1)]!.motion ?? NO_MOTION
      stage.svc.rot = m0.rot + (m1.rot - m0.rot) * tr
      stage.svc.ex = m0.ex + (m1.ex - m0.ex) * tr
      stage.svc.seam = m0.seam + (m1.seam - m0.seam) * tr

      scene?.render(p, t, palette.brand, palette.paper, palette.ink)
      numeral?.render(p, t, palette.brand, font)

      tilt.x += (tt.x - tilt.x) * 0.07; tilt.y += (tt.y - tilt.y) * 0.07
      const swing = Math.sin(tr * Math.PI)
      if (panelEl.value) {
        panelEl.value.style.transform = `translate3d(0,0,${(-swing * 90).toFixed(1)}px) rotateY(${(-17 + tilt.x * 12 + swing * 9).toFixed(2)}deg) rotateX(${(7 - tilt.y * 8).toFixed(2)}deg)`
      }
      if (captionEl.value) {
        captionEl.value.style.transform = `translate3d(${(tilt.x * -22).toFixed(1)}px,${(tilt.y * -14 + swing * 16).toFixed(1)}px,70px) rotateY(${(-9 + tilt.x * 8).toFixed(2)}deg)`
      }
      if (numeralEl.value) numeralEl.value.style.transform = `translate3d(${(tilt.x * 26).toFixed(1)}px,${(tilt.y * 18).toFixed(1)}px,-70px)`
      fillEls.forEach((el, i) => { el.style.transform = `scaleX(${Math.max(0, Math.min(1, 1 - Math.abs(p - i))).toFixed(3)})` })
    }
    $gsap.ticker.add(tick)
    return () => {
      $gsap.ticker.remove(tick)
      sec.removeEventListener('pointermove', onMove)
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
  <ScreenSection id="services" ref="sectionRef" labelledby="h-svc" class="overflow-clip">
    <div
      class="wrap relative z-[1] grid items-center"
      :class="story ? 'grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[clamp(32px,4.5vw,80px)]' : 'grid-cols-1 gap-8'"
    >
      <div class="flex flex-col gap-[clamp(16px,2.6vh,26px)]" :class="story ? '' : 'max-w-[640px]'">
        <h2 id="h-svc" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ site.services.title }}</h2>
        <p class="rv max-w-[40ch] text-lead leading-relaxed text-ink-2">{{ site.services.lead }}</p>
        <ol v-if="story" class="rv mt-1 flex flex-col">
          <li v-for="(s, i) in items" :key="s.title" class="relative border-b border-ink/15 first:border-t-2 first:border-t-ink">
            <button
              type="button"
              :aria-current="active === i ? 'step' : undefined"
              class="group flex w-full cursor-pointer items-baseline gap-4 py-[clamp(9px,1.4vh,14px)] text-left focus-visible:outline-offset-2"
              @click="go(i)"
            >
              <span class="font-mono text-xs text-ink-2 transition-colors group-aria-[current=step]:text-brand">{{ pad(i) }}</span>
              <span class="font-display text-h3 font-extrabold tracking-[-0.01em] text-ink-2 transition-colors duration-200 [font-stretch:112%] group-aria-[current=step]:text-ink">{{ s.title }}</span>
            </button>
            <span aria-hidden="true" class="absolute bottom-[-1px] left-0 h-[3px] w-full overflow-hidden">
              <span :ref="(el) => { if (el) fillEls[i] = el as HTMLElement }" class="block h-full origin-left bg-brand" style="transform: scaleX(0)" />
            </span>
          </li>
        </ol>
      </div>

      <!-- Story: the dithered screen, the rolling counter and the caption, in one perspective space -->
      <div v-if="story" class="relative h-[min(64vh,560px)] perspective-[1300px] perspective-origin-[30%_40%]">
        <div class="absolute inset-0 transform-3d">
          <canvas
            ref="numeralEl"
            aria-hidden="true"
            class="absolute -top-[13%] left-[-3%] h-[39%] w-auto [image-rendering:pixelated]"
          />
          <div
            ref="panelEl"
            class="absolute top-[17%] left-[13%] w-[min(80%,calc((min(64vh,560px)*0.8-30px)*1.333))] origin-[40%_50%] overflow-hidden rounded-[14px] bg-paper shadow-[18px_26px_0_-2px_var(--color-ink)] ring-2 ring-ink will-change-transform"
          >
            <div class="flex items-center gap-3 border-b-2 border-ink px-3.5 py-2 font-mono text-[0.6875rem] text-ink-2">
              <span class="flex gap-1.5" aria-hidden="true"><i class="size-2 bg-brand" /><i class="size-2 bg-ink/40" /><i class="size-2 bg-ink/20" /></span>
              <span>{{ pad(active) }} / {{ pad(n - 1) }}</span>
              <span class="ml-auto flex items-center gap-1.5"><i class="size-1.5 animate-pulse bg-brand" aria-hidden="true" />live</span>
            </div>
            <canvas ref="sceneEl" aria-hidden="true" class="block aspect-[4/3] w-full [image-rendering:pixelated]" />
          </div>
          <div
            ref="captionEl"
            class="absolute bottom-[2%] left-[-8%] w-[min(62%,360px)] bg-ink px-[clamp(18px,1.8vw,26px)] py-[clamp(14px,2vh,22px)] text-paper will-change-transform"
            aria-live="polite"
          >
            <p class="font-mono text-[0.6875rem] text-paper/65">Service {{ pad(active) }}</p>
            <h3 class="mt-1 font-display text-[clamp(1.375rem,min(2vw,3.6vh),2.1rem)] leading-[1.05] font-extrabold tracking-[-0.02em] [overflow-wrap:normal] [font-stretch:112%]">
              <span aria-hidden="true" class="whitespace-pre">{{ shownTitle }}</span>
              <span class="sr-only">{{ items[active]!.title }}</span>
            </h3>
            <p class="mt-2 text-[0.9375rem] leading-snug text-paper/80">{{ items[active]!.description }}</p>
          </div>
        </div>
      </div>

      <!-- List: phones, portrait screens, reduced motion -->
      <ul v-else class="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 stacked:grid-cols-1">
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
