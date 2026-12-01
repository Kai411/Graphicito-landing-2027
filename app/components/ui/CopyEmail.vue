<script setup lang="ts">
const props = defineProps<{ email: string }>()
const out = ref<HTMLElement | null>(null)
const label = ref('Copy email')
let timer: ReturnType<typeof setTimeout> | undefined

function selectText() {
  if (!out.value) return
  const r = document.createRange(); r.selectNodeContents(out.value)
  const s = getSelection(); s?.removeAllRanges(); s?.addRange(r)
  label.value = 'Selected, press Ctrl+C'
}
async function copy() {
  try {
    await navigator.clipboard.writeText(props.email)
    label.value = 'Copied'
    clearTimeout(timer); timer = setTimeout(() => { label.value = 'Copy email' }, 1800)
  } catch { selectText() }
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-3">
    <output ref="out" class="font-display text-[clamp(1.25rem,1rem+1vw,1.75rem)] font-bold tracking-[-0.01em] [overflow-wrap:anywhere] select-all [font-stretch:112%]">{{ email }}</output>
    <button type="button" class="cursor-pointer rounded-full border border-ink bg-paper px-3.5 py-2 text-sm text-ink hover:bg-ink hover:text-paper" @click="copy">{{ label }}</button>
  </div>
</template>
