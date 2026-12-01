<script setup lang="ts">
import { site } from '~/data/site'

/** Services list. Hovering, focusing or tapping a service nudges the 3D stack (front-facing only). */
const items = site.services.items
const active = ref(0)
const { $gsap } = useNuxtApp()

function select(i: number) {
  active.value = i
  const m = items[i]!.motion
  if (prefersReducedMotion()) Object.assign(stage.svc, m)
  else $gsap.to(stage.svc, { ...m, duration: 1.4, ease: 'power3.inOut', overwrite: true })
}
</script>

<template>
  <ScreenSection id="services" labelledby="h-svc">
    <div class="wrap">
      <LiquidGlass class="ml-auto stacked:ml-0 flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full">
        <h2 id="h-svc" class="rv text-h2 stacked:text-[clamp(1.75rem,7.4vw,2.2rem)] stacked:leading-[1.1]">{{ site.services.title }}</h2>
        <p class="rv max-w-[46ch] text-lead text-ink-2 stacked:text-[1.0625rem] stacked:leading-[1.55] stacked:text-ink">{{ site.services.lead }}</p>
        <ul class="rv mt-2 flex flex-col border-t border-fog">
          <li v-for="(s, i) in items" :key="s.title" class="border-b border-fog">
            <button
              type="button"
              :aria-pressed="active === i"
              class="group grid w-full cursor-pointer grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)] items-baseline gap-x-5 gap-y-1 py-3.5 text-left focus-visible:outline-offset-2 max-[520px]:grid-cols-1 stacked:py-3"
              @click="select(i)"
              @mouseenter="select(i)"
              @focus="select(i)"
            >
              <b class="font-display text-h3 font-extrabold tracking-[-0.01em] transition-colors duration-250 [font-stretch:112%] group-aria-pressed:text-brand motion-reduce:transition-none">{{ s.title }}</b>
              <span class="text-base text-ink-2 stacked:leading-normal stacked:text-ink">{{ s.description }}</span>
            </button>
          </li>
        </ul>
      </LiquidGlass>
    </div>
  </ScreenSection>
</template>
