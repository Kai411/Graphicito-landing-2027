<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Infrastructure: a deploy run mapped around the exploded 3D stack.
 *
 * The screen is transparent, so the stage's device stack sits behind it, opened up. Five stage tags
 * are scattered around it on a zigzag route. As the screen arrives they fly in from depth (scrubbed).
 * Once on view, a run loops: a packet travels the dotted route, and each tag it reaches fills with
 * brand colour as a block dither and reports ok; at the end the fills dissolve away and it starts
 * again. Phones and portrait screens list the tags in order; reduced motion shows them still.
 */
const s = site.infra
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const mapEl = ref<HTMLElement | null>(null)
const pathEl = ref<SVGPolylineElement | null>(null)
const packetEl = ref<HTMLElement | null>(null)
const svgBox = ref('0 0 100 100')
const { $gsap, $ScrollTrigger } = useNuxtApp()
const { palette } = useTheme()
const cleanups: Array<() => void> = []

/** Where each tag sits in the map, as % of its box: a zigzag that leaves the object's centre clear. */
const SPOTS = [
  { left: '6%', top: '2%' },
  { left: '40%', top: '14%' },
  { left: '0%', top: '40%' },
  { left: '36%', top: '61%' },
  { left: '9%', top: '84%' },
]

onMounted(() => {
  const map = mapEl.value!
  const tags = [...map.querySelectorAll<HTMLElement>('[data-tag]')]
  const fills = tags.map(t => t.querySelector<HTMLCanvasElement>('canvas')!)
  const oks = tags.map(t => t.querySelector<HTMLElement>('[data-ok]')!)
  const state = tags.map(() => ({ f: 0 }))
  const paint = (i: number) => {
    const f = state[i]!.f
    ditherWipe(fills[i]!, f, palette.brand)
    tags[i]!.classList.toggle('lit', f > 0.55)
  }
  tags.forEach((_, i) => paint(i))
  const stopTheme = watch(useTheme().paletteVersion, () => tags.forEach((_, i) => paint(i)))
  cleanups.push(stopTheme)
  if (prefersReducedMotion()) return
  const sec = sectionRef.value!.$el

  // route through the tag centres, in the map's own pixels
  let pts: Array<[number, number]> = []
  const route = () => {
    const mr = map.getBoundingClientRect()
    if (!mr.width) return
    pts = tags.map((t) => { const r = t.getBoundingClientRect(); return [r.left - mr.left + r.width / 2, r.top - mr.top + r.height / 2] })
    svgBox.value = `0 0 ${Math.round(mr.width)} ${Math.round(mr.height)}`
    pathEl.value?.setAttribute('points', pts.map(p => p.join(',')).join(' '))
  }
  const ro = new ResizeObserver(route)
  ro.observe(map)
  cleanups.push(() => ro.disconnect())

  // fly in from depth, scrubbed
  const fly = $gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 85%', end: 'top 10%', scrub: 0.8 } })
  tags.forEach((t, i) => {
    fly.from(t, { z: -600 - i * 120, y: 120, rotationX: 50, rotationY: i % 2 ? -30 : 30, opacity: 0, ease: 'power3.out', duration: 1 }, i * 0.16)
  })
  fly.from(pathEl.value, { opacity: 0, duration: 0.6 }, 0.7)

  // the live run: a packet hops tag to tag; each tag dithers to brand and reports ok
  const pk = { u: 0 }
  const placePacket = () => {
    if (!pts.length || !packetEl.value) return
    const seg = Math.min(pts.length - 2, Math.floor(pk.u)), f = pk.u - seg
    const a = pts[Math.max(0, seg)]!, b = pts[Math.max(0, seg) + 1]!
    packetEl.value.style.transform = `translate3d(${(a[0] + (b[0] - a[0]) * f).toFixed(1)}px,${(a[1] + (b[1] - a[1]) * f).toFixed(1)}px,0)`
  }
  const reset = () => { oks.forEach(o => { o.textContent = '··' }) }
  reset()
  const run = $gsap.timeline({ repeat: -1, repeatDelay: 0.4, paused: true, onRepeat: reset })
  run.set(pk, { u: 0, onComplete: placePacket }, 0)
  tags.forEach((_, i) => {
    const at = i * 0.75
    if (i > 0) run.to(pk, { u: i, duration: 0.5, ease: 'power2.inOut', onUpdate: placePacket }, at - 0.5)
    run.to(state[i]!, { f: 1, duration: 0.4, ease: 'none', onUpdate: () => paint(i) }, at)
      .add(() => { oks[i]!.textContent = 'ok' }, at + 0.25)
  })
  run.to(state, { f: 0, duration: 0.5, ease: 'none', stagger: 0.06, onUpdate: () => tags.forEach((_, i) => paint(i)) }, '+=1.4')
  const st = $ScrollTrigger.create({
    trigger: sec, start: 'top 40%', end: 'bottom 30%',
    onToggle: (self: { isActive: boolean }) => (self.isActive ? run.play() : run.pause()),
  })
  cleanups.push(() => { fly.scrollTrigger?.kill(); fly.kill(); run.kill(); st.kill() })
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <ScreenSection id="infrastructure" ref="sectionRef" labelledby="h-infra" stacked-align="end" class="overflow-clip">
    <div class="wrap grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center gap-[clamp(32px,5vw,88px)] stacked:grid-cols-1 stacked:gap-8">
      <div class="flex flex-col gap-[clamp(20px,3.4vh,32px)]">
        <h2 id="h-infra" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ s.title }}</h2>
        <div class="rv flex flex-col gap-5 border-t-2 border-ink pt-[clamp(18px,3vh,28px)] stacked:gap-4">
          <div v-for="c in s.columns" :key="c.title">
            <h3 class="mb-1.5 text-[1.0625rem] stacked:text-base">{{ c.title }}</h3>
            <p class="max-w-[42ch] text-base leading-relaxed text-ink-2 stacked:text-[0.9375rem] stacked:leading-snug">{{ c.body }}</p>
          </div>
        </div>
      </div>

      <div
        ref="mapEl"
        role="img"
        :aria-label="s.terminalLabel"
        class="relative h-[min(64vh,540px)] perspective-[1100px] stacked:flex stacked:h-auto stacked:flex-col stacked:gap-2"
      >
        <svg aria-hidden="true" class="absolute inset-0 size-full overflow-visible stacked:hidden" :viewBox="svgBox" preserveAspectRatio="none">
          <polyline ref="pathEl" fill="none" class="route stroke-ink/60" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="square" />
        </svg>
        <i ref="packetEl" aria-hidden="true" class="absolute top-[-5px] left-[-5px] z-[3] size-2.5 bg-brand shadow-[0_0_0_3px_var(--color-paper)] stacked:hidden" />
        <div
          v-for="(b, i) in s.pipeline"
          :key="b.label"
          data-tag
          class="tag absolute z-[2] w-[min(60%,350px)] overflow-hidden rounded-[12px] bg-paper ring-2 ring-ink will-change-transform stacked:static stacked:w-full"
          :style="SPOTS[i]"
        >
          <canvas width="96" height="20" aria-hidden="true" class="absolute inset-0 size-full [image-rendering:pixelated]" />
          <div class="relative flex items-center gap-3 px-4 py-[clamp(10px,1.6vh,14px)] font-mono transition-colors duration-150">
            <span class="text-[0.6875rem] opacity-60">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="w-[6ch] shrink-0 text-base font-semibold stacked:text-sm">{{ b.label }}</span>
            <span class="min-w-0 truncate text-[0.8125rem] opacity-80 stacked:text-xs">{{ b.detail }}</span>
            <span data-ok class="ml-auto shrink-0 text-sm font-semibold">ok</span>
          </div>
        </div>
      </div>
    </div>
  </ScreenSection>
</template>

<style scoped>
.tag { color: var(--color-ink); }
.tag.lit { color: var(--color-on-brand); }
.route { animation: flow 1.2s linear infinite; }
@keyframes flow { to { stroke-dashoffset: -18; } }
@media (prefers-reduced-motion: reduce) { .route { animation: none; } }
</style>
