<script setup lang="ts">
/** A figure that counts up once when its section comes into view. Server-rendered at its final value. */
const props = defineProps<{ value: number; suffix?: string; label: string }>()
const shown = ref(`${props.value}${props.suffix ?? ''}`)
const el = ref<HTMLElement | null>(null)
const { $gsap, $ScrollTrigger } = useNuxtApp()
let st: { kill: () => void } | undefined

onMounted(() => {
  if (!el.value || prefersReducedMotion()) return
  const o = { v: 0 }
  st = $ScrollTrigger.create({
    trigger: el.value.closest('[data-screen]') ?? el.value,
    start: 'top 55%',
    once: true,
    onEnter: () => $gsap.fromTo(o, { v: 0 }, { v: props.value, duration: 1.6, ease: 'power2.out', onUpdate: () => { shown.value = `${Math.round(o.v)}${props.suffix ?? ''}` } }),
  })
})
onBeforeUnmount(() => st?.kill())
</script>

<template>
  <div ref="el" class="flex items-baseline justify-between gap-4 border-b border-on-panel/25 py-4">
    <strong class="font-display text-stat font-extrabold tracking-[-0.02em] text-brand tabular-nums [font-stretch:125%]">{{ shown }}</strong>
    <span class="text-end text-base text-on-panel-2">{{ label }}</span>
  </div>
</template>
