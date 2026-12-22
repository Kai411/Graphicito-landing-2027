<script setup lang="ts">
/** Night still link-button: solid aquamarine for the one main action, outline for the rest. */
withDefaults(defineProps<{ href: string; variant?: 'primary' | 'ghost'; external?: boolean }>(), { variant: 'primary', external: false })
</script>

<template>
  <a
    :href="href"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener' : undefined"
    class="inline-flex min-h-13 items-center justify-center rounded-[4px] border-[1.5px] px-[26px] text-base leading-none font-semibold no-underline transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transition-none max-sm:px-5"
    :class="variant === 'primary' ? 'border-brand bg-brand text-on-brand' : 'border-ink text-ink'"
  ><slot /></a>
</template>
