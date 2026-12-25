<script setup lang="ts">
import { site } from '~/data/site'
const s = site.services
</script>

<template>
  <section id="services" aria-labelledby="f-svc" class="ultra dusk serv">
    <div class="thirds intro">
      <h2 id="f-svc">{{ s.title }}</h2>
      <p>{{ s.lead }}</p>
    </div>
    <div class="rows">
      <div class="beam" aria-hidden="true" />
      <div v-for="(i, k) in s.items" :key="i.title" class="thirds row">
        <h3><span class="no" aria-hidden="true">0{{ k + 1 }}</span>{{ i.title }}</h3>
        <p>{{ i.description }}</p>
      </div>
    </div>
  </section>
</template>
