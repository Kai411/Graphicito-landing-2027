<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Infrastructure, in flat colour. A deploy run drawn as five solid bands stacked like sheets, each
 * stepped in from the one above. As the screen arrives they fly in from alternate sides and settle
 * into the stack (scrubbed with the scroll). Once on view, a run ticks down through them: each band
 * lifts as its stage passes and reports ok, then the run starts again.
 */
const s = site.infra
const bandsEl = ref<HTMLElement | null>(null)
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const { $gsap, $ScrollTrigger } = useNuxtApp()
const cleanups: Array<() => void> = []

const BAND = [
  'bg-paper-2 text-ink ring-2 ring-ink ring-inset',
  'bg-fog text-ink',
  'bg-steel text-on-brand',
  'bg-panel text-on-panel',
  'bg-brand text-on-brand',
]

onMounted(() => {
  const bands = [...bandsEl.value!.querySelectorAll<HTMLElement>('[data-band]')]
  const inner = bands.map(b => b.querySelector<HTMLElement>('[data-inner]')!)
  const oks = bands.map(b => b.querySelector<HTMLElement>('[data-ok]')!)
  if (prefersReducedMotion()) return
  const sec = sectionRef.value!.$el

  // fly in and settle into the stack, scrubbed
  const fly = $gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 85%', end: 'top 15%', scrub: 0.8 } })
  bands.forEach((b, i) => {
    const side = i % 2 ? 1 : -1
    fly.from(b, { xPercent: side * 70, yPercent: 60 + i * 30, rotation: side * 7, opacity: 0, ease: 'power3.out', duration: 1 }, i * 0.18)
  })

  // the live run
  const reset = () => { $gsap.set(oks, { opacity: 0.25 }); oks.forEach(o => (o.textContent = '··')) }
  reset()
  const run = $gsap.timeline({ repeat: -1, repeatDelay: 1.6, paused: true, onRepeat: reset })
  inner.forEach((el, i) => {
    run.to(el, { x: 14, duration: 0.22, ease: 'power2.out' }, i * 0.55)
      .add(() => { oks[i]!.textContent = 'ok' }, i * 0.55 + 0.12)
      .to(oks[i]!, { opacity: 1, duration: 0.2 }, i * 0.55 + 0.12)
      .to(el, { x: 0, duration: 0.5, ease: 'power3.inOut' }, i * 0.55 + 0.26)
  })
  run.to({}, { duration: 1.2 })
  const st = $ScrollTrigger.create({
    trigger: sec, start: 'top 40%', end: 'bottom 30%',
    onToggle: (self: { isActive: boolean }) => (self.isActive ? run.play() : run.pause()),
  })
  cleanups.push(() => { fly.scrollTrigger?.kill(); fly.kill(); run.kill(); st.kill() })
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <ScreenSection id="infrastructure" ref="sectionRef" labelledby="h-infra" ground="paper" stacked-align="center" class="overflow-clip">
    <div class="wrap grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center gap-[clamp(32px,5vw,88px)] stacked:grid-cols-1 stacked:gap-9">
      <div class="flex flex-col gap-[clamp(20px,3.4vh,32px)]">
        <h2 id="h-infra" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ s.title }}</h2>
        <div class="rv flex flex-col gap-5 border-t-2 border-ink pt-[clamp(18px,3vh,28px)] stacked:gap-4">
          <div v-for="c in s.columns" :key="c.title">
            <h3 class="mb-1.5 text-[1.0625rem] stacked:text-base">{{ c.title }}</h3>
            <p class="max-w-[42ch] text-base leading-relaxed text-ink-2 stacked:text-[0.9375rem] stacked:leading-snug">{{ c.body }}</p>
          </div>
        </div>
      </div>

      <div ref="bandsEl" role="img" :aria-label="s.terminalLabel" class="flex flex-col">
        <div
          v-for="(b, i) in s.pipeline"
          :key="b.label"
          data-band
          class="relative will-change-transform"
          :style="{ zIndex: i + 1, marginTop: i ? '-12px' : '0', marginLeft: `calc(${i} * var(--step))`, width: `calc(100% - ${4 - 0} * var(--step))` }"
        >
          <div
            data-inner
            class="flex h-[clamp(60px,9.5vh,84px)] items-center gap-[clamp(12px,2vw,28px)] rounded-[22px] px-[clamp(18px,2.2vw,32px)] pt-[6px] font-mono stacked:h-[58px] stacked:rounded-[18px]"
            :class="BAND[i]"
          >
            <span class="w-[5.5ch] shrink-0 text-[0.6875rem] opacity-70 stacked:hidden">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="w-[7ch] shrink-0 text-base font-semibold stacked:text-sm">{{ b.label }}</span>
            <span class="min-w-0 truncate text-sm opacity-80 stacked:text-xs">{{ b.detail }}</span>
            <span data-ok class="ml-auto flex shrink-0 items-center gap-2 text-sm font-semibold">ok</span>
          </div>
        </div>
      </div>
    </div>
  </ScreenSection>
</template>

<style scoped>
[role="img"] { --step: clamp(10px, 2.2vw, 36px); }
@media (max-width: 47.99rem), (max-aspect-ratio: 19/20) { [role="img"] { --step: 8px; } }
</style>
