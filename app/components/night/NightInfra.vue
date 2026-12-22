<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The example deploy run beside a stack of five machines. Picking a stage (hover, focus or tap)
 * lights the stack from the top down to that stage. Five stills are cross-faded by opacity.
 */
const s = site.infra
const n = s.pipeline.length
const active = ref(n - 1)
const pick = (i: number) => { active.value = i }
const leave = (e: PointerEvent) => { if (e.pointerType !== 'touch') pick(n - 1) }
</script>

<template>
  <section id="infrastructure" aria-labelledby="n-infra" class="band">
    <div class="wrap grid grid-cols-3 items-stretch gap-6 max-md:grid-cols-1 max-md:gap-8">
      <div class="rv relative aspect-[8/9] md:aspect-auto md:min-h-full overflow-hidden rounded-[4px] bg-[#070818] max-md:aspect-square">
        <img
          v-for="(p, i) in s.pipeline"
          :key="p.label"
          :src="asset(`/images/night/stack-${i}.webp`)"
          :alt="i === 0 ? 'Five stacked machines in a dark room, lit one by one' : ''"
          loading="lazy"
          class="absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out motion-reduce:transition-none"
          :class="i <= active ? 'opacity-100' : 'opacity-0'"
        >
      </div>
      <div class="flex flex-col justify-between gap-10 md:col-span-2">
        <div>
          <h2 id="n-infra" class="rv">{{ s.title }}</h2>
          <div class="rv mt-7 grid grid-cols-2 gap-6 max-lg:grid-cols-1">
            <div v-for="c in s.columns" :key="c.title">
              <h3 class="text-xl">{{ c.title }}</h3>
              <p class="mt-2 max-w-[42ch] text-base leading-normal text-ink-2">{{ c.body }}</p>
            </div>
          </div>
        </div>
        <div role="group" :aria-label="s.terminalLabel" class="rv border-b border-fog" @pointerleave="leave">
          <p class="pb-3 text-sm text-ink-2">{{ s.terminalLabel }}</p>
          <button
            v-for="(p, i) in s.pipeline"
            :key="p.label"
            type="button"
            :aria-pressed="active === i"
            class="grid min-h-14 w-full cursor-pointer grid-cols-2 items-center gap-6 max-md:grid-cols-[minmax(0,7rem)_minmax(0,1fr)] border-t border-fog text-left focus-visible:outline-offset-[-3px]"
            @pointerenter="pick(i)"
            @focus="pick(i)"
            @click="pick(i)"
          >
            <span class="text-lg font-medium" :class="i <= active ? 'text-ink' : 'text-ink-2'">{{ p.label }}</span>
            <span class="text-base" :class="active === i ? 'text-brand' : 'text-ink-2'">{{ p.detail }}</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
