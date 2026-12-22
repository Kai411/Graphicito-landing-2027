<script setup lang="ts">
/** A heading's words with one phrase in colour (.hue). The copy stays whole in site.ts. */
const props = defineProps<{ text: string, hue: string }>()
const parts = computed(() => {
  const at = props.text.indexOf(props.hue)
  return at < 0 ? [props.text, '', ''] : [props.text.slice(0, at), props.hue, props.text.slice(at + props.hue.length)]
})
</script>

<template>
  <span>{{ parts[0] }}<span v-if="parts[1]" class="hue">{{ parts[1] }}</span>{{ parts[2] }}</span>
</template>
