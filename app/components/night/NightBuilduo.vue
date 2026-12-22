<script setup lang="ts">
import { site } from '~/data/site'
const b = site.builduo
</script>

<template>
  <section id="builduo" aria-labelledby="n-bd" class="band bg-linear-to-b from-paper to-paper-2 to-[140px]">
    <div class="wrap">
      <div class="cols rv">
        <h2 id="n-bd" class="max-w-[12em]"><NightTitle :text="b.title" hue="over a tea break." /></h2>
        <div class="flex flex-col items-start gap-6">
          <p class="t-lead text-ink-2">{{ b.lead }}</p>
          <NightButton :href="b.cta.href" variant="ghost" external>{{ b.cta.label }}</NightButton>
        </div>
      </div>
      <div class="mt-[clamp(24px,5vh,56px)] grid items-center gap-6 md:grid-cols-3">
        <div class="lit tea rv md:col-span-2">
          <img :src="asset('/images/night/tea.webp')" alt="Two linked data tables beside a cup of tea" width="1200" height="700" loading="lazy" decoding="async">
          <i class="steam" /><i class="steam" />
        </div>
        <dl class="figures rv" :aria-label="b.statsLabel">
          <div v-for="st in b.stats" :key="st.label" class="flex flex-col-reverse gap-2 border-t border-fog py-5 max-md:flex-row-reverse max-md:items-baseline max-md:justify-between max-md:py-4">
            <dt class="text-base text-ink-2 max-md:text-end">{{ st.label }}</dt>
            <dd class="text-[clamp(3.25rem,min(6.4vw,11vh),5.75rem)] -ml-[0.04em] leading-none font-medium tracking-[-0.045em] tabular-nums">{{ st.value }}{{ st.suffix }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>
