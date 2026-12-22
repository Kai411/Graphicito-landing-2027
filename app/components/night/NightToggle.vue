<script setup lang="ts">
const { isLight, toggle } = useNightTheme()
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="!isLight"
    aria-label="Dark mode"
    class="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-ink"
    @click="toggle"
  >
    <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path v-if="isLight" d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
      <template v-else>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </template>
    </svg>
  </button>
</template>
