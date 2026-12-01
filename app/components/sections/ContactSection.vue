<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
</script>

<template>
  <ScreenSection id="contact" labelledby="h-contact">
    <div class="wrap">
      <LiquidGlass mobile-only class="flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full">
        <h2 id="h-contact" class="rv text-h2 stacked:text-[clamp(1.75rem,7.4vw,2.2rem)] stacked:leading-[1.1]">{{ c.title }}</h2>
        <p class="rv max-w-[46ch] text-lead text-ink-2 stacked:text-[1.0625rem] stacked:leading-[1.55] stacked:text-ink">{{ c.lead }}</p>
        <CopyEmail class="rv" :email="site.email" />
        <div class="rv flex flex-wrap gap-3">
          <BaseButton :href="`mailto:${site.email}`">{{ c.cta.label }}</BaseButton>
        </div>
      </LiquidGlass>
    </div>
  </ScreenSection>
</template>
