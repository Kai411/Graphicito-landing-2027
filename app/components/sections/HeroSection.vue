<script setup lang="ts">
import { site } from '~/data/site'
const h = site.hero
</script>

<template>
  <ScreenSection id="hero" labelledby="h-hero">
    <div class="wrap stacked:flex stacked:flex-col">
      <div class="flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full stacked:gap-5">
        <h1 id="h-hero" class="rv text-h1 stacked:text-[clamp(2.3rem,10.4vw,3.1rem)] stacked:leading-[1.02]">{{ h.title }}</h1>
        <p class="rv max-w-[46ch] text-lead text-ink-2 stacked:text-base stacked:leading-normal">{{ h.lead }}</p>
        <div class="rv flex flex-wrap gap-3 stacked:grid stacked:grid-cols-2">
          <BaseButton :href="h.primary.href">{{ h.primary.label }}</BaseButton>
          <BaseButton :href="h.secondary.href" variant="ghost">{{ h.secondary.label }}</BaseButton>
        </div>
      </div>
      <div class="rv absolute inset-x-0 bottom-7 stacked:static stacked:mt-7 stacked:border-t stacked:border-fog stacked:pt-3.5">
        <div class="wrap stacked:px-0!">
          <p class="flex flex-wrap gap-x-[22px] gap-y-1.5 text-sm text-ink-2 stacked:gap-x-3.5 stacked:gap-y-1 stacked:text-[0.8125rem]">
            {{ h.clientsLabel }}
            <span v-for="c in h.clients" :key="c" class="font-semibold text-ink">{{ c }}</span>
          </p>
        </div>
      </div>
    </div>
  </ScreenSection>
</template>
