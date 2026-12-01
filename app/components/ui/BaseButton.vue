<script setup lang="ts">
/** Pill link-button. `tone="panel"` flips the ghost style for the dark Builduo ground. */
const props = withDefaults(defineProps<{
  href: string
  variant?: 'primary' | 'ghost'
  tone?: 'paper' | 'panel'
  external?: boolean
}>(), { variant: 'primary', tone: 'paper', external: false })

const styles = computed(() => {
  if (props.variant === 'primary') return 'border-transparent bg-brand text-on-brand hover:-translate-y-0.5'
  return props.tone === 'panel'
    ? 'border-on-panel text-on-panel hover:bg-on-panel hover:text-panel'
    : 'border-ink text-ink hover:bg-ink hover:text-paper'
})
</script>

<template>
  <a
    :href="href"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener' : undefined"
    class="inline-flex items-center justify-center gap-2.5 rounded-full border-[1.5px] px-[26px] py-4 text-base leading-none font-semibold no-underline transition-[transform,background-color,color] duration-200 motion-reduce:transition-none stacked:px-[22px] stacked:py-[15px]"
    :class="styles"
  ><slot /></a>
</template>
