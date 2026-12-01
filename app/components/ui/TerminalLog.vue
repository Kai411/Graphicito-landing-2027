<script setup lang="ts">
import type { TerminalSegment } from '~/data/site'

/** A short, illustrative deploy log that types itself in line by line when its section arrives. */
defineProps<{ lines: TerminalSegment[][]; label: string }>()
const el = ref<HTMLElement | null>(null)
const { $gsap } = useNuxtApp()
let tween: { kill: () => void } | undefined

onMounted(() => {
  if (!el.value || prefersReducedMotion()) return
  tween = $gsap.from(el.value.children, {
    opacity: 0, x: -10, duration: 0.25, stagger: 0.45, ease: 'none',
    scrollTrigger: { trigger: el.value.closest('[data-screen]') ?? el.value, start: 'top 45%', toggleActions: 'play none none reset' },
  })
})
onBeforeUnmount(() => tween?.kill())
</script>

<template>
  <div ref="el" role="img" :aria-label="label" class="min-w-0 overflow-x-auto bg-panel font-mono text-sm leading-[1.7] text-on-panel stacked:text-[0.8125rem]">
    <div v-for="(line, i) in lines" :key="i" class="whitespace-pre">
      <span v-for="(seg, j) in line" :key="j" :class="{ 'text-on-panel-2': seg.tone === 'dim', 'text-brand': seg.tone === 'ok' }">{{ seg.text }}</span>
      <span v-if="i === lines.length - 1" class="inline-block h-[1.1em] w-[0.6em] animate-[blink_1s_steps(1)_infinite] bg-brand align-[-0.2em] motion-reduce:animate-none" />
    </div>
  </div>
</template>

<style>
@keyframes blink { 50% { opacity: 0; } }
</style>
