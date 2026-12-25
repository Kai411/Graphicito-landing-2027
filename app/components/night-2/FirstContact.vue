<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
</script>

<template>
  <section id="contact" aria-labelledby="f-contact" class="ultra sea close">
    <h2 id="f-contact">{{ c.title }}</h2>
    <p>{{ c.lead }}</p>
    <div class="acts">
      <a class="btn solid" :href="`mailto:${site.email}`">{{ c.cta.label }}</a>
      <a class="mail" :href="`mailto:${site.email}`">{{ site.email }}</a>
    </div>
  </section>
</template>
