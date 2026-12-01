<script setup lang="ts">
import { ICON_SIZE, MOON, SUN } from '~/utils/pixelIcons'

/** Light/dark switch with dithered pixel icons. Follows the system until it is first used. */
const { isDark, toggle } = useTheme()
const icons = [{ key: 'sun', cells: SUN }, { key: 'moon', cells: MOON }]
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="isDark"
    aria-label="Dark mode"
    class="relative inline-flex h-7 w-[52px] shrink-0 cursor-pointer items-center justify-between rounded-full border border-fog px-[5px] hover:border-ink"
    @click="toggle"
  >
    <span
      aria-hidden="true"
      class="absolute top-[2px] left-[2px] size-[22px] rounded-full bg-ink transition-transform duration-300 ease-out motion-reduce:transition-none"
      :class="isDark ? 'translate-x-6' : 'translate-x-0'"
    />
    <svg
      v-for="(icon, i) in icons"
      :key="icon.key"
      :viewBox="`0 0 ${ICON_SIZE} ${ICON_SIZE}`"
      aria-hidden="true"
      shape-rendering="crispEdges"
      class="relative size-4 transition-colors duration-300 motion-reduce:transition-none"
      :class="(i === 1) === isDark ? 'text-paper' : 'text-ink-2'"
    >
      <rect v-for="([x, y]) in icon.cells" :key="`${x}-${y}`" :x="x" :y="y" width="1" height="1" fill="currentColor" />
    </svg>
  </button>
</template>
