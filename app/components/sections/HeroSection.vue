<script setup lang="ts">
import { site } from '~/data/site'
const h = site.hero
</script>

<template>
  <ScreenSection id="hero" labelledby="h-hero">
    <div class="wrap stacked:flex stacked:flex-col">
      <LiquidGlass mobile-only class="flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full">
        <h1 id="h-hero" class="rv text-h1 stacked:text-[clamp(2.1rem,9.2vw,2.6rem)] stacked:leading-[1.05]">{{ h.title }}</h1>
        <p class="rv max-w-[46ch] text-lead text-ink-2 stacked:text-[1.0625rem] stacked:leading-[1.55] stacked:text-ink">{{ h.lead }}</p>
        <div class="rv flex flex-wrap gap-3">
          <BaseButton :href="h.primary.href">{{ h.primary.label }}</BaseButton>
          <BaseButton :href="h.secondary.href" variant="ghost">{{ h.secondary.label }}</BaseButton>
        </div>
      </LiquidGlass>
      <div class="rv absolute inset-x-0 bottom-7 stacked:static stacked:mt-7">
        <div class="wrap stacked:px-0!">
          <p class="flex flex-wrap gap-x-[22px] gap-y-1.5 text-sm text-ink-2">
            {{ h.clientsLabel }}
            <span v-for="c in h.clients" :key="c" class="font-semibold text-ink">{{ c }}</span>
          </p>
        </div>
      </div>
    </div>
  </ScreenSection>
</template>
