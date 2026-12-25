<script setup lang="ts">
import { site } from '~/data/site'
</script>

<template>
  <header class="bar">
    <a class="logo" href="#hero"><LogoMark />{{ site.name }}</a>
    <nav aria-label="Main">
      <a v-for="l in site.nav" :key="l.href" :href="l.href">{{ l.label }}</a>
    </nav>
  </header>
</template>
