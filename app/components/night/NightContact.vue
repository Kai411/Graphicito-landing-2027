<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
const { Drawer, open, button } = useContactDrawer()
</script>

<template>
  <section id="contact" aria-labelledby="n-contact" class="ultra band sea">
    <div class="wrap">
      <h2 id="n-contact" class="rv t-close -ml-[0.03em] max-w-[9em]">{{ c.title }}</h2>
      <div class="rv mt-10 flex flex-col items-start gap-7">
        <p class="t-lead max-w-[40ch]">{{ c.lead }}</p>
        <NightButton v-bind="button">{{ c.cta.label }}</NightButton>
      </div>
      <CopyEmail class="rv copy mt-9" :email="site.email" />
    </div>
  </section>
  <component :is="Drawer" v-if="Drawer" v-model:open="open" look="dawn" class="ultra" />
</template>
