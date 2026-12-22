<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The example deploy run beside a stack of five machines. Scrolling runs it: each stage goes from
 * waiting to running to done, and its light strip comes up with it. `at` counts finished stages, so
 * 2.4 means two are done and the third is 40% through. Without scripting, or with reduced motion,
 * the run is shown finished.
 */
const s = site.infra
const n = s.pipeline.length
const at = ref(n)
const share = (i: number) => Math.min(Math.max(at.value - i, 0), 1)
const state = (i: number) => (share(i) === 1 ? 'done' : share(i) > 0 ? 'running' : 'waiting')
// Still 0 is the first strip alone, so it never goes fully dark: the stack stays visible.
const light = (i: number) => (i ? share(i) : 0.25 + 0.75 * share(0))

const log = ref<HTMLElement | null>(null)
let stop = () => {}
onMounted(() => {
  if (prefersReducedMotion()) return
  const { $ScrollTrigger } = useNuxtApp()
  const run = ({ progress }: { progress: number }) => { at.value = progress * n }
  const st = $ScrollTrigger.create({ trigger: log.value, start: 'top 82%', end: 'bottom 58%', onUpdate: run, onRefresh: run })
  stop = () => st.kill()
})
onBeforeUnmount(() => stop())
</script>

<template>
  <section id="infrastructure" aria-labelledby="n-infra" class="band">
    <div class="wrap grid grid-cols-3 items-stretch gap-6 max-md:grid-cols-1 max-md:gap-8">
      <div class="relative aspect-[8/9] md:aspect-auto md:min-h-full overflow-hidden rounded-[4px] bg-[#070818] max-md:order-1 max-md:aspect-[16/10]">
        <img
          v-for="(p, i) in s.pipeline"
          :key="p.label"
          :src="asset(`/images/night/stack-${i}.webp`)"
          :alt="i === 0 ? 'Five stacked machines in a dark room, lit one by one' : ''"
          loading="lazy"
          class="absolute inset-0 size-full object-cover"
          :style="{ opacity: light(i) }"
        >
      </div>
      <!-- On phones the picture sits between the text and the log, so its strips light beside the stages. -->
      <div class="flex flex-col justify-between gap-10 max-md:contents md:col-span-2">
        <div>
          <h2 id="n-infra" class="rv"><NightTitle :text="s.title" hue="handled." /></h2>
          <div class="rv mt-7 grid grid-cols-2 gap-6 max-lg:grid-cols-1">
            <div v-for="c in s.columns" :key="c.title">
              <h3 class="text-xl text-(--cyan)">{{ c.title }}</h3>
              <p class="mt-2 max-w-[42ch] text-base leading-normal text-ink-2">{{ c.body }}</p>
            </div>
          </div>
        </div>
        <div ref="log" class="max-md:order-2">
          <p id="n-log" class="pb-3 text-sm text-ink-2">{{ s.terminalLabel }}</p>
          <ol aria-labelledby="n-log" class="border-b border-fog">
            <li v-for="(p, i) in s.pipeline" :key="p.label" class="stage" :class="state(i)" :style="{ '--done': share(i) }">
              <span class="text-lg font-medium">{{ p.label }}</span>
              <span class="text-base">{{ state(i) === 'done' ? p.detail : state(i) }}</span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>
</template>
