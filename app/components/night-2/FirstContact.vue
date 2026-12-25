<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
const { Drawer, open, button } = useContactDrawer()
</script>

<template>
  <section id="contact" aria-labelledby="f-contact" class="ultra sea close">
    <h2 id="f-contact">{{ c.title }}</h2>
    <p>{{ c.lead }}</p>
    <div class="acts">
      <a class="btn solid" v-bind="button">{{ c.cta.label }}</a>
      <a class="mail" :href="`mailto:${site.email}`">{{ site.email }}</a>
    </div>
  </section>
  <component :is="Drawer" v-if="Drawer" v-model:open="open" look="dawn" class="ultra" />
</template>
