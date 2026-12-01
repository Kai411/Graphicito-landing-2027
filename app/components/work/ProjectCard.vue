<script setup lang="ts">
import type { Project } from '~/data/site'

/**
 * One portfolio card. In the grid fallback it is a plain card. Inside the pinned deck it becomes a
 * 3D layer: the screenshot in full colour when the card is in front, a coarse dither while it waits
 * behind, and a floating dithered detail chip that lifts toward you as the card arrives.
 */
const props = defineProps<{ project: Project; index: number }>()
const src = computed(() => (props.project.image ? asset(props.project.image) : ''))
</script>

<template>
  <article
    class="card flex min-w-0 flex-col border-[1.5px] border-ink bg-paper text-ink
      deck:absolute deck:top-1/2 deck:left-1/2 deck:w-(--w) deck:[--w:min(44vw,560px)] stacked:deck:[--w:min(76vw,420px)]
      deck:-ml-[calc(var(--w)/2)] deck:-mt-[calc(var(--w)*0.42)] deck:backface-hidden deck:transform-3d deck:will-change-[transform,opacity]"
    :data-name="project.name"
  >
    <div class="relative aspect-[4/3] max-w-full overflow-visible deck:transform-3d">
      <div class="absolute inset-0 overflow-hidden">
        <img
          v-if="src"
          :src="src"
          :alt="`Screenshot of the ${project.name} project`"
          :style="{ objectPosition: project.focus ?? '50% 0%' }"
          class="block size-full object-cover"
          decoding="async"
        >
        <DitherImage v-else :kind="project.kind" :seed="index + 1" class="size-full" />
        <DitherImage
          data-coarse
          :src="project.image"
          :focus="project.focus"
          :kind="project.kind"
          :seed="index + 1"
          :width="200"
          :height="150"
          :cell="3"
          class="absolute inset-0 size-full opacity-0"
        />
      </div>
      <div data-chip-a class="absolute right-[-7%] bottom-[-10%] hidden w-[21%] border-[1.5px] border-ink bg-paper deck:block deck:will-change-transform deck:[transform:translateZ(calc(20px+var(--a,0)*110px))]">
        <DitherImage
          :src="project.image"
          :focus="project.image ? '50% 100%' : undefined"
          kind="chip"
          :seed="index + 1"
          :width="60"
          :height="112"
          class="h-auto w-full"
        />
      </div>
      <span
        v-if="!project.image"
        data-chip-b
        class="absolute top-[-4.5%] left-[5%] hidden rounded-full bg-ink px-3 py-1.5 text-cap font-semibold whitespace-nowrap text-paper deck:block deck:will-change-transform deck:[transform:translateZ(calc(30px+var(--a,0)*150px))]"
      >Stand-in image</span>
    </div>
    <div class="flex items-baseline justify-between gap-3 border-t-[1.5px] border-ink px-4 pt-3 pb-3.5">
      <h3 class="text-[1.0625rem]">{{ project.name }}</h3>
    </div>
  </article>
</template>
