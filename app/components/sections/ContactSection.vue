<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
const { Drawer, open, button } = useContactDrawer()
</script>

<template>
  <ScreenSection id="contact" labelledby="h-contact">
    <div class="wrap">
      <div class="flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full stacked:gap-5">
        <h2 id="h-contact" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ c.title }}</h2>
        <p class="rv max-w-[46ch] text-lead text-ink-2 stacked:text-base stacked:leading-normal">{{ c.lead }}</p>
        <CopyEmail class="rv" :email="site.email" />
        <div class="rv flex flex-wrap gap-3 stacked:grid stacked:grid-cols-2">
          <BaseButton v-bind="button">{{ c.cta.label }}</BaseButton>
        </div>
      </div>
    </div>
  </ScreenSection>
  <component :is="Drawer" v-if="Drawer" v-model:open="open" look="dither" />
</template>
