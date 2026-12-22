<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
</script>

<template>
  <section id="contact" aria-labelledby="n-contact" class="ultra band glow-side pb-0!">
    <div class="wrap">
      <div class="closing">
        <h2 id="n-contact" class="rv t-close -ml-[0.03em] max-w-[9em]"><NightTitle :text="c.title" hue="you’re building." /></h2>
        <img :src="asset('/images/night/message.webp')" alt="" width="900" height="600" loading="lazy" decoding="async" class="message">
        <div>
          <div class="rv mt-10 flex flex-col items-start gap-7">
            <p class="t-lead max-w-[40ch]">{{ c.lead }}</p>
            <NightButton :href="`mailto:${site.email}`">{{ c.cta.label }}</NightButton>
          </div>
          <CopyEmail class="rv copy mt-9" :email="site.email" />
        </div>
      </div>
      <footer class="mt-[clamp(64px,12vh,112px)] flex flex-wrap items-center justify-between gap-x-7 gap-y-3 border-t border-fog pt-6 pb-[calc(28px+env(safe-area-inset-bottom,0px))] text-[0.9375rem]">
        <nav aria-label="Footer" class="flex flex-wrap gap-x-6">
          <a v-for="l in site.footer.links" :key="l.label" :href="l.href" class="py-2.5 no-underline hover:underline">{{ l.label }}</a>
        </nav>
        <small class="text-[0.9375rem] text-ink-2">{{ site.footer.legal }}</small>
      </footer>
    </div>
  </section>
</template>
