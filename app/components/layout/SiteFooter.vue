<script setup lang="ts">
import { site } from '~/data/site'
</script>

<template>
  <footer class="relative z-[1] border-t border-fog bg-paper text-ink pt-7 pb-[calc(28px+env(safe-area-inset-bottom,0px))]">
    <div class="wrap flex flex-wrap items-center gap-x-7 gap-y-4 text-sm">
      <a href="#hero" class="font-display text-[1.0625rem] font-extrabold tracking-[-0.02em] no-underline [font-stretch:125%]">{{ site.name }}</a>
      <nav aria-label="Footer" class="flex flex-wrap gap-5">
        <a v-for="l in site.footer.links" :key="l.label" :href="l.href">{{ l.label }}</a>
      </nav>
      <small class="text-sm text-ink-2">{{ site.footer.legal }}</small>
    </div>
  </footer>
</template>
