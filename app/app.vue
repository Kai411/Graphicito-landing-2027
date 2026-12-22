<script setup lang="ts">
// Pages can opt out of the loading screen with definePageMeta({ loader: false }).
const route = useRoute()
// Without JavaScript nothing would ever lift the loading screen, so hide it outright.
useHead({ noscript: [{ innerHTML: '<style>#loader{display:none}</style>' }] })
</script>

<template>
  <NuxtPage />
  <LoadingScreen v-if="route.meta.loader !== false" />
</template>
