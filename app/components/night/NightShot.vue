<script setup lang="ts">
import type { Project } from '~/data/site'

/** A project screenshot printed in one tone, with the full-colour original on top for hover. */
const props = defineProps<{ project: Project; big?: boolean }>()
const src = asset(props.project.image!)
const toned = asset(props.project.image!.replace('/images/work/', '/images/night/work/'))
const pos = { objectPosition: props.project.focus ?? '50% 0%' }
</script>

<template>
  <article class="shot rv flex flex-col">
    <div class="relative flex-[1_0_auto] overflow-hidden rounded-[4px] bg-paper-2" :class="big ? 'aspect-[1.72] max-md:aspect-[1.5]' : 'aspect-[1.6] max-md:aspect-[1.5]'">
      <img :src="toned" :alt="`Screenshot of the ${project.name} project`" :style="pos" loading="lazy" decoding="async" class="absolute inset-0 size-full object-cover">
      <img :src="src" alt="" :style="pos" loading="lazy" decoding="async" class="absolute inset-0 size-full object-cover">
    </div>
    <h3 class="pt-3.5 text-[1.1875rem]">{{ project.name }}</h3>
  </article>
</template>
