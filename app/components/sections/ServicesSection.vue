<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Services.
 *
 * Wide screens with motion: the screen pins and scrolls through the four services one step at a time.
 * The signature is a liquid-glass loupe: a clear, strongly magnifying lens that glides across the 3D
 * stack and settles on the part each service is about (the browser for web, the phone for mobile, the
 * exploded layers for UI/UX, the cube for e-commerce), while the stack itself turns and opens up.
 *
 * Phones, portrait screens and reduced motion: a plain list; tapping or hovering a row nudges the stack.
 */
const items = site.services.items
const n = items.length
const active = ref(0)
const story = ref(false)
const shown = ref(0)
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const lensEl = ref<HTMLElement | null>(null)
const swapEl = ref<HTMLElement | null>(null)
const fillEls = ref<HTMLElement[]>([])
const { $gsap, $ScrollTrigger } = useNuxtApp()
const cleanups: Array<() => void> = []

const pad = (k: number) => String(k + 1).padStart(2, '0')

function select(i: number) {
  active.value = i
  const m = items[i]!.motion
  if (prefersReducedMotion()) Object.assign(stage.svc, m)
  else $gsap.to(stage.svc, { ...m, duration: 1.4, ease: 'power3.inOut', overwrite: true })
}

/** Jump to a step of the pinned story (rail buttons). */
function go(k: number) {
  const t = stage.pins.services?.trigger
  if (!t) return
  scrollToY(t.start + ((t.end - t.start) * k) / (n - 1))
}

// Where the loupe rests for each service (web: the browser page; mobile: the phone screen; UI/UX: the
// exploded layers; e-commerce: the phone's checkout), in the stage's own units: offsets from the object's centre,
// scaled with it (see DitherStage: screen = centre + (OFF + a * SC) * min(width, height)).
const ANCHORS: Array<[number, number]> = [[-0.12, 0.04], [0.09, -0.15], [-0.1, 0.0], [0.29, -0.2]]
const smooth = (t: number) => t * t * (3 - 2 * t)

onMounted(() => {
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
        end: () => `+=${Math.round((n - 1) * innerHeight * 0.8)}`,
        pin: true,
        scrub: 0.9,
        invalidateOnRefresh: true,
        onRefresh: (self: { start: number; end: number }) => { stage.pins.services = { trigger: self, count: n } },
      },
    })
    stage.pins.services = { trigger: tween.scrollTrigger ?? null, count: n }
    nextTick(() => $ScrollTrigger.refresh())

    const lens = { x: 0, y: 0, ready: false }
    const swap = (k: number, dir: number) => {
      if (k === shown.value) return
      const el = swapEl.value
      if (!el) { shown.value = k; return }
      $gsap.timeline({ overwrite: true })
        .to(el, { yPercent: -dir * 30, opacity: 0, duration: 0.18, ease: 'power2.in' })
        .add(() => { shown.value = k })
        .fromTo(el, { yPercent: dir * 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.42, ease: 'power3.out' })
    }

    const tick = () => {
      const r = sec.getBoundingClientRect()
      if (r.bottom < -50 || r.top > innerHeight + 50) return
      const p = st.pos, i = Math.min(n - 2, Math.floor(p)), f = smooth(Math.min(1, Math.max(0, p - i)))
      // the stack turns and opens per service, continuously with the scroll
      const a = items[i]!.motion, b = items[i + 1]!.motion
      stage.svc.rot = a.rot + (b.rot - a.rot) * f
      stage.svc.ex = a.ex + (b.ex - a.ex) * f
      stage.svc.seam = a.seam + (b.seam - a.seam) * f
      const k = Math.round(p)
      if (k !== active.value) { swap(k, k > active.value ? 1 : -1); active.value = k }
      fillEls.value.forEach((el, j) => { el.style.transform = `scaleX(${Math.min(1, Math.max(0, p - j + 1)).toFixed(3)})` })

      // loupe: from the anchor of the step behind to the one ahead, arcing slightly
      const L = lensEl.value
      if (!L) return
      const pose = DESKTOP_POSES[2]!, W = innerWidth, H = innerHeight, m = Math.min(W, H)
      const A = ANCHORS[i]!, B = ANCHORS[i + 1]!
      const ax = A[0] + (B[0] - A[0]) * f, ay = A[1] + (B[1] - A[1]) * f + Math.sin(f * Math.PI) * 0.06
      const tx = W / 2 + (pose.ox + ax * pose.sc) * m, ty = H / 2 - (pose.oy + ay * pose.sc) * m
      if (!lens.ready) { lens.x = tx; lens.y = ty; lens.ready = true }
      lens.x += (tx - lens.x) * 0.2; lens.y += (ty - lens.y) * 0.2
      // grows in as the screen arrives, then rides the pin. Positioned in the section's own frame so it
      // arrives and leaves with the screen (the shader refracts any glass rect on view, clipped or not).
      const arrive = Math.min(1, Math.max(0, (innerHeight - r.top) / innerHeight))
      const s = 0.35 + 0.65 * smooth(arrive)
      L.style.transform = `translate3d(${lens.x.toFixed(1)}px,${lens.y.toFixed(1)}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`
    }
    $gsap.ticker.add(tick)
    return () => {
      $gsap.ticker.remove(tick)
      delete stage.pins.services
      story.value = false
      Object.assign(stage.svc, { rot: 0, ex: 0, seam: 0 })
    }
  })
  cleanups.push(() => mm.revert())
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <ScreenSection id="services" ref="sectionRef" labelledby="h-svc" class="overflow-clip">
    <!-- The loupe. Clear glass (no legibility tint), strong magnification; the caption rides with it. -->
    <div v-if="story" ref="lensEl" aria-hidden="true" class="pointer-events-none absolute top-0 left-0 z-[2] will-change-transform">
      <LiquidGlass bare :zoom="0.62" :tint="0.08" class="size-[clamp(150px,24vh,250px)] rounded-full" />
      <p class="absolute top-[calc(100%+10px)] left-1/2 -translate-x-1/2 font-mono text-xs whitespace-nowrap text-ink-2">
        <span class="text-brand">{{ pad(shown) }}</span> / {{ items[shown]!.title }}
      </p>
    </div>

    <div class="wrap relative z-[1]">
      <!-- Story: one service at a time -->
      <LiquidGlass v-if="story" class="ml-auto flex max-w-[min(640px,50%)] flex-col gap-[clamp(20px,3.2vh,32px)]">
        <h2 id="h-svc" class="rv text-h2">{{ site.services.title }}</h2>
        <p class="rv max-w-[46ch] text-lead leading-relaxed text-ink-2">{{ site.services.lead }}</p>

        <div class="rv grid grid-cols-4 gap-3" role="tablist" aria-label="Services">
          <button
            v-for="(s, i) in items"
            :key="s.title"
            type="button"
            role="tab"
            :aria-selected="active === i"
            class="group flex cursor-pointer flex-col gap-2 text-left focus-visible:outline-offset-4"
            @click="go(i)"
          >
            <span class="relative block h-0.5 overflow-hidden bg-fog">
              <span :ref="(el) => { if (el) fillEls[i] = el as HTMLElement }" class="absolute inset-0 origin-left bg-brand" style="transform: scaleX(0)" />
            </span>
            <span class="font-mono text-[0.6875rem] text-ink-2 group-aria-selected:text-brand">{{ pad(i) }}</span>
            <span class="text-sm leading-tight font-semibold text-ink-2 transition-colors duration-200 group-aria-selected:text-ink">{{ s.title }}</span>
          </button>
        </div>

        <div class="rv grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-6 border-t border-fog pt-[clamp(18px,2.8vh,28px)]" aria-live="polite">
          <span class="font-display text-stat leading-none font-extrabold text-brand tabular-nums [font-stretch:112%]">{{ pad(shown) }}</span>
          <div ref="swapEl" class="min-h-[5.6rem]">
            <h3 class="font-display text-[clamp(1.375rem,min(1.9vw,3.4vh),2rem)] leading-tight font-extrabold tracking-[-0.015em] [font-stretch:112%]">{{ items[shown]!.title }}</h3>
            <p class="mt-2 text-base leading-relaxed text-ink-2">{{ items[shown]!.description }}</p>
          </div>
        </div>
      </LiquidGlass>

      <!-- List: phones, portrait screens, reduced motion, no JS -->
      <LiquidGlass v-else class="ml-auto stacked:ml-0 flex flex-col gap-7 max-w-[min(780px,62%)] stacked:max-w-full stacked:gap-6">
        <h2 id="h-svc" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ site.services.title }}</h2>
        <p class="rv max-w-[46ch] text-lead leading-relaxed text-ink-2 stacked:hidden">{{ site.services.lead }}</p>
        <ul class="rv mt-3 flex flex-col border-t border-fog stacked:mt-0">
          <li v-for="(s, i) in items" :key="s.title" class="border-b border-fog">
            <button
              type="button"
              :aria-pressed="active === i"
              class="group grid w-full cursor-pointer grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)] items-baseline gap-x-6 gap-y-1 py-[clamp(12px,1.6vh,22px)] text-left focus-visible:outline-offset-2 stacked:grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] stacked:gap-x-4 stacked:py-3"
              @click="select(i)"
              @mouseenter="select(i)"
              @focus="select(i)"
            >
              <b class="font-display text-h3 font-extrabold tracking-[-0.01em] transition-colors duration-250 [font-stretch:112%] group-aria-pressed:text-brand stacked:text-[1.0625rem] motion-reduce:transition-none">{{ s.title }}</b>
              <span class="text-base leading-relaxed text-ink-2 stacked:text-[0.9375rem] stacked:leading-snug">{{ s.description }}</span>
            </button>
          </li>
        </ul>
      </LiquidGlass>
    </div>
  </ScreenSection>
</template>
