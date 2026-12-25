<script setup lang="ts">
import { site } from '~/data/site'
const b = site.builduo
</script>

<template>
  <section id="builduo" aria-labelledby="f-bd" class="lift buil">
    <div class="thirds intro">
      <h2 id="f-bd">{{ b.title }}</h2>
      <div class="side">
        <p>{{ b.lead }}</p>
        <a class="btn line" :href="b.cta.href" target="_blank" rel="noopener">{{ b.cta.label }}</a>
      </div>
    </div>
    <dl class="figures thirds" :aria-label="b.statsLabel">
      <div v-for="st in b.stats" :key="st.label"><dt>{{ st.label }}</dt><dd>{{ st.value }}{{ st.suffix }}</dd></div>
    </dl>
  </section>
</template>
