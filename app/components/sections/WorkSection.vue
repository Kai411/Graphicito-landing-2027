<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Selected work. Without JS (or with reduced motion) it is a simple card grid. With motion, the
 * section pins and scrolling scrubs through a perspective stack of project cards, one per step.
 */
const projects = site.work.projects
const n = projects.length
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const stackEl = ref<HTMLElement | null>(null)
const nameEl = ref<HTMLElement | null>(null)
const barEl = ref<HTMLElement | null>(null)
const ghostEl = ref<HTMLElement | null>(null)
const deckOn = ref(false)
const shown = ref(0)
const shownName = ref(projects[0]!.name)

const { $gsap, $ScrollTrigger } = useNuxtApp()
const cleanups: Array<() => void> = []

function go(k: number) {
  const t = stage.deck.trigger
  if (!t) return
  k = Math.max(0, Math.min(n - 1, k))
  scrollToY(t.start + ((t.end - t.start) * k) / (n - 1))
}

onMounted(() => {
  if (prefersReducedMotion()) return
  const sec = sectionRef.value!.$el
  deckOn.value = true
  stage.deck.count = n

  const st = { pos: 0 }, tilt = { x: 0, y: 0 }, tt = { x: 0, y: 0 }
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
      onRefresh: (self: { start: number; end: number }) => { stage.deck.trigger = self },
    },
  })
  stage.deck.trigger = tween.scrollTrigger ?? null
  cleanups.push(() => { tween.scrollTrigger?.kill(); tween.kill(); stage.deck.trigger = null })

  const onMove = (e: PointerEvent) => { if (e.pointerType === 'touch') return; tt.x = e.clientX / innerWidth - 0.5; tt.y = e.clientY / innerHeight - 0.5 }
  const onLeave = () => { tt.x = 0; tt.y = 0 }
  sec.addEventListener('pointermove', onMove)
  sec.addEventListener('pointerleave', onLeave)
  cleanups.push(() => { sec.removeEventListener('pointermove', onMove); sec.removeEventListener('pointerleave', onLeave) })

  let stacked = isStackedLayout()
  const onResize = () => { stacked = isStackedLayout() }
  addEventListener('resize', onResize)
  cleanups.push(() => removeEventListener('resize', onResize))

  const cards = [...stackEl.value!.querySelectorAll<HTMLElement>('.card')].map(el => ({
    el,
    coarse: el.querySelector<HTMLElement>('[data-coarse]'),
    chipA: el.querySelector<HTMLElement>('[data-chip-a]'),
    chipB: el.querySelector<HTMLElement>('[data-chip-b]'),
  }))

  const setName = (k: number, dir: number) => {
    if (k === shown.value) return
    shown.value = k
    $gsap.fromTo(nameEl.value, { yPercent: dir * 100, opacity: 0 }, {
      yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out',
      onStart: () => { shownName.value = projects[k]!.name },
    })
  }

  const tick = () => {
    const r = sec.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight) return
    tilt.x += (tt.x - tilt.x) * 0.08; tilt.y += (tt.y - tilt.y) * 0.08
    const p = st.pos, sp = stacked ? 0.55 : 1
    cards.forEach((c, i) => {
      const d = i - p
      let x, y, z, ry, rx, rz, op
      if (d >= 0) { // waiting behind, stepping back and up
        x = d * 95 * sp; y = -d * 52 * sp; z = -d * 260; ry = -22 + d * 4; rx = 8; rz = d * -2
        op = d > 3.4 ? 0 : Math.min(1, 3.4 - d) * (1 - Math.min(d, 3) * 0.12)
      } else { // passed, flying past the viewer
        const q = -d
        x = -q * 300 * sp; y = -q * 110 * sp; z = q * 640; ry = -22 - q * 30; rx = 8 + q * 24; rz = q * 7
        op = Math.max(0, 1 - q * 1.35)
      }
      ry += tilt.x * 16; rx -= tilt.y * 12
      const s = c.el.style
      s.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`
      s.opacity = op.toFixed(3)
      s.visibility = op < 0.01 ? 'hidden' : 'visible'
      s.zIndex = String(d >= 0 ? 100 - Math.round(d * 10) : 200)
      const a = Math.max(0, 1 - Math.abs(d))
      s.setProperty('--a', a.toFixed(3))
      if (c.coarse) c.coarse.style.opacity = (1 - a).toFixed(3)
      if (c.chipB) c.chipB.style.opacity = a.toFixed(3)
      if (c.chipA) c.chipA.style.opacity = (0.25 + 0.75 * a).toFixed(3)
    })
    const k = Math.round(p)
    setName(k, k > shown.value ? 1 : -1)
    if (barEl.value) barEl.value.style.transform = `scaleX(${(p / (n - 1)).toFixed(4)})`
    const g = ghostEl.value
    if (g) g.style.transform = `translate3d(${(-(p / (n - 1)) * Math.max(0, g.scrollWidth - innerWidth) + tilt.x * -30).toFixed(1)}px,0,0)`
  }
  $gsap.ticker.add(tick)
  cleanups.push(() => $gsap.ticker.remove(tick))
})

onBeforeUnmount(() => cleanups.forEach(f => f()))
defineExpose({ go })
</script>

<template>
  <ScreenSection
    id="work"
    ref="sectionRef"
    labelledby="h-work"
    ground="brand"
    stacked-align="center"
    class="overflow-clip"
    :class="{ 'deck-on stacked:items-stretch! stacked:pt-[calc(var(--head)+28px)]!': deckOn }"
  >
    <div
      ref="ghostEl"
      aria-hidden="true"
      class="pointer-events-none absolute bottom-[4svh] left-0 z-0 hidden gap-[0.6em] font-display text-[clamp(5rem,3rem+9vw,13rem)] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-on-brand/13 will-change-transform [font-stretch:125%] deck:flex stacked:deck:hidden"
    >
      <span v-for="p in projects" :key="p.name">{{ p.name }}</span>
    </div>

    <div
      class="wrap relative z-[1] grid grid-cols-1 gap-9
        deck:h-[calc(100svh-var(--head)-88px)] deck:grid-cols-[minmax(0,380px)_minmax(0,1fr)] deck:items-center
        stacked:deck:h-[calc(100svh-var(--head)-60px)] stacked:deck:grid-cols-1 stacked:deck:grid-rows-[auto_minmax(0,1fr)] stacked:deck:items-stretch stacked:deck:gap-3"
    >
      <div class="flex max-w-[440px] flex-col gap-5 stacked:deck:gap-3">
        <h2 id="h-work" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ site.work.title }}</h2>
        <p class="rv max-w-[46ch] text-lead text-on-brand/86 stacked:deck:hidden">{{ site.work.lead }}</p>
        <div class="rv flex items-baseline gap-4 border-t-[1.5px] border-on-brand pt-3.5" aria-live="polite">
          <span class="text-sm whitespace-nowrap tabular-nums">{{ shown + 1 }} of {{ projects.length }}</span>
          <span class="block min-w-0 overflow-hidden">
            <span ref="nameEl" class="block truncate font-display text-[clamp(1.25rem,1rem+1vw,1.75rem)] leading-[1.2] font-extrabold tracking-[-0.01em] [font-stretch:112%]">{{ shownName }}</span>
          </span>
        </div>
        <div class="rv hidden h-[3px] bg-on-brand/30 deck:block" aria-hidden="true">
          <i ref="barEl" class="block h-full origin-left scale-x-0 bg-on-brand" />
        </div>
        <div class="rv hidden gap-2 deck:flex stacked:deck:hidden">
          <button
            v-for="(b, j) in ['Previous', 'Next']"
            :key="b"
            type="button"
            aria-controls="deck"
            class="cursor-pointer rounded-full border-[1.5px] border-on-brand bg-transparent px-[18px] py-2.5 text-sm font-semibold text-on-brand hover:bg-on-brand hover:text-brand focus-visible:outline-on-brand"
            @click="go(shown + (j ? 1 : -1))"
          >{{ b }}</button>
        </div>
      </div>

      <div id="deck" aria-label="Selected projects" class="min-w-0 deck:relative deck:h-full deck:perspective-[1500px] deck:perspective-origin-[45%_42%]">
        <div ref="stackEl" class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-4 deck:absolute deck:inset-0 deck:block deck:transform-3d">
          <ProjectCard v-for="(p, i) in projects" :key="p.name" :project="p" :index="i" />
        </div>
      </div>
    </div>
  </ScreenSection>
</template>
