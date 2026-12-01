<script setup lang="ts">
// Without JavaScript nothing would ever lift the loading screen, so hide it outright.
useHead({ noscript: [{ innerHTML: '<style>#loader{display:none}</style>' }] })
</script>

<template>
  <NuxtPage />
  <LoadingScreen />
</template>
