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
      <dl class="figures rv mt-[clamp(48px,9vh,88px)] grid grid-cols-3 gap-6 max-md:grid-cols-1 max-md:gap-0" :aria-label="b.statsLabel">
        <div v-for="st in b.stats" :key="st.label" class="flex flex-col-reverse justify-end gap-2 border-t border-fog pt-5 max-md:flex-row-reverse max-md:items-baseline max-md:justify-between max-md:py-4">
          <dt class="text-base text-ink-2 max-md:text-end">{{ st.label }}</dt>
          <dd class="text-[clamp(3.25rem,7.4vw,6.5rem)] -ml-[0.04em] leading-none font-medium tracking-[-0.045em] tabular-nums">{{ st.value }}{{ st.suffix }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
