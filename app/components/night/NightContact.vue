<script setup lang="ts">
import { site } from '~/data/site'
const c = site.contact
</script>

<template>
  <section id="contact" aria-labelledby="n-contact" class="ultra band sea">
    <div class="wrap">
      <h2 id="n-contact" class="rv t-close -ml-[0.03em] max-w-[9em]">{{ c.title }}</h2>
      <p class="rv t-lead mt-10 max-w-[40ch]">{{ c.lead }}</p>
      <ContactForm class="rv mt-9 max-w-[592px]" />
      <CopyEmail class="rv copy mt-9" :email="site.email" />
    </div>
  </section>
</template>
