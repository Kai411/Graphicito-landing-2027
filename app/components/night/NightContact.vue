<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
</script>

<template>
  <section id="contact" aria-labelledby="n-contact" class="ultra sky band overflow-clip pb-0!">
    <img :src="asset('/images/night/sky.webp')" alt="" loading="lazy" decoding="async" width="1800" height="900" class="sky-pic">
    <div class="wrap">
      <h2 id="n-contact" class="rv t-close max-w-[9em]">{{ c.title }}</h2>
      <div class="rv mt-10 flex flex-wrap items-center gap-x-10 gap-y-6">
        <p class="t-lead max-w-[40ch]">{{ c.lead }}</p>
        <NightButton :href="`mailto:${site.email}`">{{ c.cta.label }}</NightButton>
      </div>
      <CopyEmail class="rv copy mt-9" :email="site.email" />
      <footer class="mt-[clamp(64px,12vh,112px)] flex flex-wrap items-center justify-between gap-x-7 gap-y-3 border-t border-fog pt-6 pb-[calc(28px+env(safe-area-inset-bottom,0px))] text-[0.9375rem]">
        <nav aria-label="Footer" class="flex flex-wrap gap-x-6">
          <a v-for="l in site.footer.links" :key="l.label" :href="l.href" class="py-2.5 no-underline hover:underline">{{ l.label }}</a>
        </nav>
        <small class="text-[0.9375rem] text-ink-2">{{ site.footer.legal }}</small>
      </footer>
    </div>
  </section>
</template>
