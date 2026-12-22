<script setup lang="ts">
import { site } from '~/data/site'

/**
 * Client work on three screens in front of the glow. The picture is in layers so the glow can move:
 * the room, two wandering lights, then one cut-out per device. The devices stand still on the floor.
 * Wide layouts set the text over the dark left side. Phones put the devices above the text and run
 * the floor on under it, down to the client names.
 */
const h = site.hero
const { isLight } = useNightTheme()
// Where each cut-out sits in the 16:10 picture, in percent (site.py prints these), back to front.
const devices = [
  { name: 'netflix', box: [83.177, 23.667, 16.823, 52.75], alt: 'A tall screen showing the Netflix site' },
  { name: 'maybank', box: [46.562, 32.25, 36.823, 42.75], alt: 'A tablet showing the Maybank site' },
  { name: 'yes', box: [75.104, 36.417, 16.927, 45.083], alt: 'A phone showing the Yes app' },
]
const clients = h.clients
</script>

<template>
  <section id="hero" aria-labelledby="n-hero" class="relative overflow-clip">
    <div class="relative flex min-h-[min(100svh,1100px)] items-end overflow-clip stacked:overflow-visible pt-[calc(var(--head)+32px)] pb-[clamp(36px,6vh,64px)] stacked:min-h-0 stacked:flex-col stacked:items-stretch stacked:pt-(--head) stacked:pb-10">
      <div class="hero-pic absolute inset-0 stacked:relative stacked:inset-auto stacked:aspect-square stacked:max-h-[52svh] stacked:w-full">
        <div v-for="mode in ['dark', 'light']" :key="mode" class="set lights" :class="mode" :aria-hidden="(mode === 'light') !== isLight">
          <picture>
            <source media="(max-width: 47.99rem), (max-aspect-ratio: 19/20)" :srcset="asset(`/images/night/hero-${mode}-tall.webp`)">
            <img :src="asset(`/images/night/hero-${mode}.webp`)" alt="" :loading="mode === 'light' ? 'lazy' : undefined" :fetchpriority="mode === 'dark' ? 'high' : undefined" class="backdrop">
          </picture>
          <div class="drift deep" />
          <div class="drift" />
          <div v-for="d in devices" :key="d.name" class="device" :style="{ left: `${d.box[0]}%`, top: `${d.box[1]}%`, width: `${d.box[2]}%`, height: `${d.box[3]}%` }">
            <img :src="asset(`/images/night/hero-${mode}-${d.name}.webp`)" :alt="d.alt" :loading="mode === 'light' ? 'lazy' : undefined">
          </div>
        </div>
      </div>
      <div class="wrap relative">
        <div class="flex flex-col items-start gap-6 stacked:gap-5 stacked:pt-7">
          <h1 id="n-hero" class="max-w-[7.6em]">{{ h.title }}</h1>
          <p class="t-lead max-w-[25rem]">{{ h.lead }}</p>
          <div class="flex flex-wrap gap-3">
            <NightButton :href="h.primary.href">{{ h.primary.label }}</NightButton>
            <NightButton :href="h.secondary.href" variant="ghost">{{ h.secondary.label }}</NightButton>
          </div>
        </div>
      </div>
    </div>
    <div class="trusted relative border-b border-fog bg-paper">
      <p class="wrap py-[22px] text-[0.9375rem] leading-normal text-ink-2">
        {{ h.clientsLabel }} <span class="text-ink">{{ clients.slice(0, -1).join(', ') }} and {{ clients.at(-1) }}</span>
      </p>
    </div>
  </section>
</template>
