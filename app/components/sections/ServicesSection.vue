<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Services, in flat colour.
 *
 * Each service is a solid slab carrying a small flat illustration built from layered shapes.
 * Wide screens with motion: the screen pins and each scroll step slides the next slab up over the last.
 * Slabs already passed step back into a pile behind it. Inside the incoming slab, the shapes travel
 * at different rates (each has a depth), so the illustration assembles itself as it arrives.
 * Phones, portrait screens and reduced motion: the slabs simply stack down the page.
 */
const items = site.services.items
const n = items.length
const active = ref(0)
const story = ref(false)
const sectionRef = ref<{ $el: HTMLElement } | null>(null)
const stackEl = ref<HTMLElement | null>(null)
const { $gsap, $ScrollTrigger } = useNuxtApp()
const cleanups: Array<() => void> = []

const pad = (k: number) => String(k + 1).padStart(2, '0')

/** Slab colours: brand, panel, fog, paper with a rule. Text and shape colours follow each ground. */
const SLAB = [
  'bg-brand text-on-brand',
  'bg-panel text-on-panel',
  'bg-fog text-ink',
  'bg-paper-2 text-ink ring-2 ring-ink ring-inset',
]

function go(k: number) {
  const t = stage.pins.services?.trigger
  if (!t) return
  scrollToY(t.start + ((t.end - t.start) * k) / (n - 1))
}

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

    let slabs: Array<{ el: HTMLElement; shade: HTMLElement | null; shapes: Array<{ el: HTMLElement; k: number }> }> = []
    const collect = () => {
      slabs = [...(stackEl.value?.querySelectorAll<HTMLElement>('[data-slab]') ?? [])].map(el => ({
        el,
        shade: el.querySelector<HTMLElement>('[data-shade]'),
        shapes: [...el.querySelectorAll<HTMLElement>('[data-depth]')].map(s => ({ el: s, k: parseFloat(s.dataset.depth!) })),
      }))
    }
    nextTick(collect)

    const tick = () => {
      const r = sec.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight || !slabs.length) return
      const p = st.pos, H = stackEl.value!.offsetHeight
      const k = Math.round(p)
      if (k !== active.value) active.value = k
      slabs.forEach((s, i) => {
        const d = i - p
        let y: number, sc: number, rot: number, shade: number
        if (d > 0) { // still to come: below, sliding up over the pile
          const e = Math.min(d, 1.2)
          y = e * (H + innerHeight * 0.5); sc = 1; rot = e * 4; shade = 0
        } else { // arrived or passed: steps back and up into the pile
          const q = Math.min(-d, 3)
          y = -q * 26; sc = 1 - q * 0.05; rot = 0; shade = Math.min(0.55, q * 0.22)
        }
        s.el.style.transform = `translate3d(0,${y.toFixed(1)}px,0) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`
        s.el.style.visibility = d > 1.15 ? 'hidden' : 'visible'
        if (s.shade) s.shade.style.opacity = shade.toFixed(3)
        // layered illustration: deeper shapes lag further behind while the slab travels
        // (only on the way in; once a slab settles, its picture stays put, even in the pile)
        const lag = Math.max(0, Math.min(1, d))
        for (const sh of s.shapes) sh.el.style.transform = `translate3d(${(lag * sh.k * -40).toFixed(1)}px,${(lag * sh.k * 150).toFixed(1)}px,0) rotate(${(lag * sh.k * 10).toFixed(2)}deg)`
      })
    }
    $gsap.ticker.add(tick)
    return () => {
      $gsap.ticker.remove(tick)
      delete stage.pins.services
      story.value = false
      slabs.forEach((s) => { s.el.style.cssText = ''; s.shade?.style.removeProperty('opacity'); s.shapes.forEach(sh => sh.el.style.removeProperty('transform')) })
    }
  })
  cleanups.push(() => mm.revert())
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <ScreenSection id="services" ref="sectionRef" labelledby="h-svc" ground="paper" stacked-align="center" class="overflow-clip">
    <div class="wrap grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center gap-[clamp(32px,5vw,88px)] stacked:grid-cols-1 stacked:gap-8">
      <div class="flex flex-col gap-[clamp(18px,3vh,28px)]">
        <h2 id="h-svc" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ site.services.title }}</h2>
        <p class="rv max-w-[40ch] text-lead leading-relaxed text-ink-2">{{ site.services.lead }}</p>
        <ol v-if="story" class="rv mt-2 flex flex-col border-t-2 border-ink">
          <li v-for="(s, i) in items" :key="s.title" class="border-b border-fog">
            <button
              type="button"
              :aria-current="active === i ? 'step' : undefined"
              class="group flex w-full cursor-pointer items-baseline gap-4 py-[clamp(9px,1.4vh,14px)] text-left focus-visible:outline-offset-2"
              @click="go(i)"
            >
              <span class="font-mono text-xs text-ink-2 transition-colors group-aria-[current=step]:text-brand">{{ pad(i) }}</span>
              <span class="font-display text-h3 font-extrabold tracking-[-0.01em] text-ink-2 transition-colors duration-200 [font-stretch:112%] group-aria-[current=step]:text-ink">{{ s.title }}</span>
              <span class="ml-auto h-2.5 w-2.5 bg-brand opacity-0 transition-opacity group-aria-[current=step]:opacity-100" />
            </button>
          </li>
        </ol>
      </div>

      <div
        ref="stackEl"
        class="relative"
        :class="story ? 'h-[min(62vh,540px)]' : 'flex flex-col gap-4'"
      >
        <article
          v-for="(s, i) in items"
          :key="s.title"
          data-slab
          class="flex flex-col overflow-hidden rounded-[28px] will-change-transform stacked:rounded-[22px]"
          :class="[SLAB[i], story ? 'absolute inset-0 origin-top' : 'relative min-h-[300px] stacked:min-h-0']"
          :style="story ? { zIndex: i + 1 } : undefined"
        >
          <!-- flat layered illustration -->
          <div aria-hidden="true" class="pointer-events-none absolute inset-y-0 right-0 w-[50%] stacked:relative stacked:h-[150px] stacked:w-full">
            <template v-if="i === 0">
              <div data-depth="0.15" class="absolute top-[16%] left-[6%] h-[60%] w-[82%] rounded-2xl bg-on-brand">
                <div class="absolute top-[7%] left-[4%] flex gap-1.5"><i class="size-2 rounded-full bg-brand" /><i class="size-2 rounded-full bg-brand/50" /><i class="size-2 rounded-full bg-brand/30" /></div>
              </div>
              <div data-depth="0.45" class="absolute top-[30%] left-[13%] h-[22%] w-[44%] rounded-xl bg-ink" />
              <div data-depth="0.75" class="absolute top-[58%] left-[13%] h-[12%] w-[21%] rounded-lg bg-brand" />
              <div data-depth="0.9" class="absolute top-[58%] left-[37%] h-[12%] w-[21%] rounded-lg bg-brand" />
              <div data-depth="1.25" class="absolute top-[42%] right-[4%] h-[11%] w-[30%] rounded-full bg-ink" />
            </template>
            <template v-else-if="i === 1">
              <!-- a phone: bezel, island, home bar, an app grid, and one red app popping forward.
                   Radii are in container units of the phone's width so they scale together, and the
                   screen's radius is the body's minus the bezel, so the two curves stay concentric. -->
              <div data-depth="0.15" class="@container absolute top-[8%] left-1/2 aspect-[9/16] h-[84%] -translate-x-1/2">
                <div class="size-full rounded-[15cqw] bg-on-panel p-[4.5cqw]">
                  <div class="relative size-full rounded-[10.5cqw] bg-panel">
                    <span class="absolute top-[3cqw] left-1/2 h-[6cqw] w-[30%] -translate-x-1/2 rounded-full bg-on-panel" />
                    <span
                      v-for="(c, j) in 12"
                      :key="c"
                      class="absolute aspect-square w-[22%] rounded-[5.5cqw]"
                      :class="j === 4 ? 'border-2 border-dashed border-on-panel-2/70' : 'bg-on-panel-2/55'"
                      :style="{ left: `${9 + (j % 3) * 30}%`, top: `${13 + Math.floor(j / 3) * 16}%` }"
                    />
                    <span class="absolute bottom-[7.5cqw] left-[5cqw] right-[5cqw] h-[22cqw] rounded-[8cqw] bg-on-panel-2/30" />
                    <span class="absolute bottom-[2.6cqw] left-1/2 h-[1.6cqw] w-[34%] -translate-x-1/2 rounded-full bg-on-panel-2" />
                    <span data-depth="1.1" class="absolute top-[29%] left-[39%] aspect-square w-[22%] scale-[1.4] rounded-[5.5cqw] bg-brand">
                      <span class="absolute -top-[14%] -right-[14%] size-[34%] rounded-full bg-on-panel" />
                    </span>
                  </div>
                </div>
              </div>
            </template>
            <template v-else-if="i === 2">
              <div data-depth="0.15" class="absolute top-[14%] left-[8%] h-[48%] w-[56%] rounded-2xl border-2 border-dashed border-ink" />
              <div data-depth="0.5" class="absolute top-[26%] left-[20%] h-[48%] w-[56%] rounded-2xl bg-paper" />
              <div data-depth="0.85" class="absolute top-[38%] left-[32%] h-[48%] w-[56%] rounded-2xl bg-brand" />
              <div data-depth="1.3" class="absolute top-[70%] left-[80%] size-[11%] min-w-6 bg-ink [clip-path:polygon(0_0,100%_55%,52%_62%,32%_100%)]" />
            </template>
            <template v-else>
              <div data-depth="0.15" class="absolute top-[12%] left-[10%] h-[66%] w-[42%] overflow-hidden rounded-2xl bg-fog">
                <div class="h-[55%] bg-brand" />
              </div>
              <div data-depth="0.5" class="absolute top-[40%] left-[58%] h-[44%] w-[30%] rounded-xl bg-paper ring-2 ring-ink ring-inset">
                <div class="mx-[14%] mt-[18%] h-[6%] rounded bg-ink/70" /><div class="mx-[14%] mt-[10%] h-[6%] w-[50%] rounded bg-ink/40" /><div class="mx-[14%] mt-[10%] h-[6%] rounded bg-ink/40" />
              </div>
              <div data-depth="0.8" class="absolute top-[20%] left-[42%] h-[11%] w-[28%] rounded-full bg-ink" />
              <div data-depth="1.15" class="absolute top-[70%] left-[18%] h-[12%] w-[46%] rounded-full bg-brand" />
            </template>
          </div>

          <div class="relative z-[1] flex h-full max-w-[56%] flex-col justify-between gap-6 p-[clamp(24px,3vw,44px)] stacked:max-w-full stacked:p-6 stacked:pt-2">
            <span class="font-mono text-sm opacity-75">{{ pad(i) }} / {{ pad(n - 1) }}</span>
            <div>
              <h3 class="font-display text-[clamp(1.5rem,min(2.1vw,3.8vh),2.25rem)] leading-[1.05] font-extrabold tracking-[-0.02em] [overflow-wrap:normal] [font-stretch:112%] stacked:text-[1.6rem]">{{ s.title }}</h3>
              <p class="mt-3 max-w-[30ch] text-base leading-relaxed opacity-80">{{ s.description }}</p>
            </div>
          </div>
          <!-- flat shade for slabs pushed back into the pile -->
          <div v-if="story" data-shade aria-hidden="true" class="pointer-events-none absolute inset-0 z-[2] bg-black opacity-0" />
        </article>
      </div>
    </div>
  </ScreenSection>
</template>
