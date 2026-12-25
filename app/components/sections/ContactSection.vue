<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
</script>

<template>
  <ScreenSection id="contact" labelledby="h-contact">
    <div class="wrap relative">
      <!-- On phones the form scrolls up over the 3D object, so it brings its own ground. -->
      <div class="sheet absolute inset-x-0 -top-14 -bottom-12 hidden bg-paper stacked:block" aria-hidden="true" />
      <div class="relative flex flex-col gap-6 max-w-[min(600px,52%)] stacked:max-w-full stacked:gap-5">
        <h2 id="h-contact" class="rv text-h2 stacked:text-[clamp(1.75rem,7.6vw,2.4rem)] stacked:leading-[1.08]">{{ c.title }}</h2>
        <p class="rv max-w-[46ch] text-lead text-ink-2 stacked:text-base stacked:leading-normal">{{ c.lead }}</p>
        <ContactForm class="rv" />
        <CopyEmail class="rv" :email="site.email" />
      </div>
    </div>
  </ScreenSection>
</template>

<style scoped>
.sheet { mask-image: linear-gradient(to bottom, transparent, rgb(0 0 0 / 10.4%) 11px, rgb(0 0 0 / 35.2%) 22px, rgb(0 0 0 / 64.8%) 34px, rgb(0 0 0 / 89.6%) 45px, #000 56px); }
</style>
