<script setup lang="ts">
/** The Graphicito mark: one petal, repeated every 30 degrees. Takes the text colour. Below 25px use the 8-petal favicon drawing instead. */
const petal = 'M100.000 0.000C107.721 12.327 112.951 27.149 115.284 42.960C111.396 47.867 107.817 53.127 104.614 58.675C102.958 61.543 101.419 64.459 100.000 67.412C98.581 64.459 97.042 61.543 95.386 58.675C92.183 53.127 88.604 47.867 84.716 42.960C87.049 27.149 92.279 12.327 100.000 0.000z'
</script>

<template>
  <svg viewBox="0 0 200 200" fill="currentColor" aria-hidden="true">
    <path v-for="i in 12" :key="i" :d="petal" :transform="`rotate(${(i - 1) * 30} 100 100)`" />
  </svg>
</template>
