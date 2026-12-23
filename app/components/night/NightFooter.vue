<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The close: the page opened at night (NightLoader) and ends at daybreak. The name is there all along,
 * night on night, and shows as the light comes up behind it with the last of the scroll.
 */
const { $gsap } = useNuxtApp()
const el = ref<HTMLElement | null>(null)
const day = ref<HTMLElement | null>(null)
let tween: gsap.core.Tween | undefined
onMounted(() => {
  // Browsers with scroll timelines run this in CSS (.day in night.css), in step with the finger.
  if (prefersReducedMotion() || CSS.supports('animation-timeline: view()')) return
  // The rest get the same rise, trailing the scroll a little so uneven scroll events don't show. Done
  // 100px before the end, so a phone's collapsing address bar can't leave it short of full light.
  tween = $gsap.fromTo(day.value, { yPercent: 60 }, { yPercent: 0, ease: 'sine.inOut', force3D: true, scrollTrigger: { trigger: el.value, start: 'top bottom', end: 'bottom bottom+=100', scrub: 0.4 } })
})
onBeforeUnmount(() => { tween?.scrollTrigger?.kill(); tween?.kill() })
</script>

<template>
  <footer ref="el" class="ultra daybreak">
    <div ref="day" class="day" aria-hidden="true" />
    <div class="wrap relative flex flex-1 flex-col justify-between">
      <div class="flex flex-wrap items-center justify-between gap-x-7 gap-y-3 border-t border-fog pt-6 text-[0.9375rem]">
        <nav aria-label="Footer" class="flex flex-wrap gap-x-6">
          <a v-for="l in site.footer.links" :key="l.label" :href="l.href" class="py-2.5 no-underline hover:underline">{{ l.label }}</a>
        </nav>
        <small class="text-[0.9375rem] text-ink-2">{{ site.footer.legal }}</small>
      </div>
      <div class="name-fit"><a href="#hero" class="name" :aria-label="`${site.name}, back to top`">{{ site.name }}</a></div>
    </div>
  </footer>
</template>
