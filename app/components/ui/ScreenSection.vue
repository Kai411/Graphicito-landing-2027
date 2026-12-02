<script setup lang="ts">
/**
 * One full-viewport screen. Transparent screens show the 3D stage behind them; `ground` paints a
 * solid colour instead and marks the screen opaque so the stage can pause while it covers the view.
 */
const props = withDefaults(defineProps<{
  id: string
  labelledby: string
  ground?: 'none' | 'brand' | 'panel' | 'paper'
  /** Where content sits on narrow/portrait screens: under the 3D object (end) or centred. */
  stackedAlign?: 'end' | 'center'
}>(), { ground: 'none', stackedAlign: 'end' })

const groundClass = computed(() => ({
  none: '',
  brand: 'bg-brand text-on-brand',
  panel: 'bg-panel text-on-panel',
  paper: 'bg-paper text-ink',
}[props.ground]))
</script>

<template>
  <section
    :id="id"
    :aria-labelledby="labelledby"
    data-screen
    :data-opaque="ground !== 'none' ? '' : undefined"
    class="relative box-border flex min-h-svh items-center pt-[calc(var(--head)+40px)] pb-12"
    :class="[groundClass, stackedAlign === 'end'
      ? 'stacked:items-end stacked:pt-[calc(var(--head)+34svh)] stacked:pb-7'
      : 'stacked:pt-[calc(var(--head)+40px)]']"
  >
    <slot />
  </section>
</template>
