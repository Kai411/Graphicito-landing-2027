<script setup lang="ts">
/**
 * A deploy running live through liquid glass: five glass capsules joined by a track. A red pixel packet
 * leaves each stage once it passes, the next capsule lights and reports ok, and the run starts over a
 * moment after it finishes. It only runs while its screen is on view. Reduced motion shows a finished run.
 */
const props = defineProps<{ steps: Array<{ label: string; detail: string }>; label: string }>()
const root = ref<HTMLElement | null>(null)
const { $gsap, $ScrollTrigger } = useNuxtApp()
let stop = () => {}

onMounted(() => {
  const el = root.value!
  const caps = [...el.querySelectorAll<HTMLElement>('[data-cap]')]
  const dots = [...el.querySelectorAll<HTMLElement>('[data-dot]')]
  const oks = [...el.querySelectorAll<HTMLElement>('[data-ok]')]
  const fills = [...el.querySelectorAll<HTMLElement>('[data-fill]')]
  const packets = [...el.querySelectorAll<HTMLElement>('[data-packet]')]
  const lit = (i: number) => { dots[i]!.classList.add('bg-brand'); dots[i]!.classList.remove('bg-fog') }
  if (prefersReducedMotion()) {
    caps.forEach((_, i) => lit(i)); oks.forEach(o => (o.style.opacity = '1')); fills.forEach(f => (f.style.transform = 'scaleX(1)'))
    return
  }
  const reset = () => {
    dots.forEach(d => { d.classList.remove('bg-brand'); d.classList.add('bg-fog') })
    $gsap.set(oks, { opacity: 0, x: -4 }); $gsap.set(fills, { scaleX: 0, opacity: 1 }); $gsap.set(packets, { left: '0%', opacity: 0 })
  }
  reset()
  const tl = $gsap.timeline({ repeat: -1, repeatDelay: 1.4, paused: true, onRepeat: reset })
  props.steps.forEach((_, i) => {
    tl.add(() => lit(i))
      .fromTo(caps[i]!, { scale: 1 }, { scale: 1.05, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out' })
      .to(oks[i]!, { opacity: 1, x: 0, duration: 0.25, ease: 'power2.out' }, '<')
    if (i < fills.length) {
      tl.set(packets[i]!, { opacity: 1 }, '+=0.15')
        .to(packets[i]!, { left: '100%', duration: 0.75, ease: 'power1.inOut' })
        .to(fills[i]!, { scaleX: 1, duration: 0.75, ease: 'power1.inOut' }, '<')
        .set(packets[i]!, { opacity: 0 })
    }
  })
  tl.to(fills, { opacity: 0.35, duration: 0.6 }, '+=1.2')
  const st = $ScrollTrigger.create({
    trigger: el.closest('[data-screen]') ?? el,
    start: 'top 60%', end: 'bottom 20%',
    onToggle: (self: { isActive: boolean }) => (self.isActive ? tl.play() : tl.pause()),
  })
  stop = () => { st.kill(); tl.kill() }
})
onBeforeUnmount(() => stop())
</script>

<template>
  <div ref="root" role="img" :aria-label="label" class="flex items-center">
    <template v-for="(s, i) in steps" :key="s.label">
      <LiquidGlass bare :zoom="0.84" :tint="0.85" data-cap class="flex shrink-0 flex-col gap-1.5 rounded-[20px] px-[clamp(14px,1.3vw,20px)] py-[clamp(10px,1.6vh,16px)] font-mono whitespace-nowrap">
        <span class="flex items-center gap-2.5 text-sm font-medium">
          <span data-dot class="size-2 bg-fog transition-colors duration-200" />
          {{ s.label }}
          <span data-ok class="ml-auto pl-3 text-brand">ok</span>
        </span>
        <span class="text-xs text-ink-2">{{ s.detail }}</span>
      </LiquidGlass>
      <div v-if="i < steps.length - 1" aria-hidden="true" class="relative h-0.5 min-w-5 flex-1 bg-fog/70">
        <span data-fill class="absolute inset-0 origin-left bg-brand" />
        <span data-packet class="absolute top-1/2 size-[8px] -translate-x-1/2 -translate-y-1/2 bg-brand opacity-0" />
      </div>
    </template>
  </div>
</template>
