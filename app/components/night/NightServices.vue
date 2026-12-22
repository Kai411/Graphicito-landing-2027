<script setup lang="ts">
import { site } from '~/data/site'
const s = site.services
// One object per service, in the order of site.services.items. Cut out, so the glow shows around it.
const pictures = ['web', 'mobile', 'design', 'shop']
</script>

<template>
  <section id="services" aria-labelledby="n-svc" class="ultra band glow-end">
    <div class="wrap">
      <div class="cols rv mb-11 max-md:mb-8">
        <h2 id="n-svc" class="max-w-[13em]"><NightTitle :text="s.title" hue="the systems behind them." /></h2>
        <p class="t-lead text-ink-2">{{ s.lead }}</p>
      </div>
      <ul>
        <li v-for="(i, k) in s.items" :key="i.title" class="service rv border-t border-fog">
          <h3 class="text-[clamp(1.625rem,2.9vw,2.5rem)]">{{ i.title }}</h3>
          <p class="text-[1.0625rem] leading-normal text-ink-2">{{ i.description }}</p>
          <div v-if="pictures[k]" class="lit">
            <img :src="asset(`/images/night/service-${pictures[k]}.webp`)" alt="" width="900" height="600" loading="lazy" decoding="async">
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
