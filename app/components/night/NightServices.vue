<script setup lang="ts">
import { site } from '~/data/site'
const s = site.services
</script>

<template>
  <section id="services" aria-labelledby="n-svc" class="ultra band glow-end">
    <div class="wrap">
      <div class="rv mb-11 flex flex-wrap items-end justify-between gap-x-12 gap-y-4 max-md:mb-8">
        <h2 id="n-svc" class="max-w-[13em] flex-[1_1_300px]">{{ s.title }}</h2>
        <p class="t-lead flex-[0_1_36ch] text-ink-2">{{ s.lead }}</p>
      </div>
      <ul>
        <li v-for="i in s.items" :key="i.title" class="rv grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)] items-baseline gap-x-6 gap-y-2 border-t border-fog py-[clamp(18px,3vh,28px)] max-md:grid-cols-1">
          <h3 class="text-[clamp(1.625rem,2.9vw,2.5rem)]">{{ i.title }}</h3>
          <p class="text-[1.0625rem] leading-normal text-ink-2">{{ i.description }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>
