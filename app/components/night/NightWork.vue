<script setup lang="ts">
import { site } from '~/data/site'

/** Portfolio wall: one large picture beside two small ones, then the same mirrored. */
const projects = site.work.projects
const groups = [projects.slice(0, 3), projects.slice(3, 6)].map((items, g) => {
  // the widest screenshots carry the large slots
  const lead = g === 0 ? items.findIndex(p => p.name.includes('Honda')) : items.findIndex(p => p.name === 'Netflix')
  const big = items[Math.max(0, lead)]!
  return { big, small: items.filter(p => p !== big), flip: g === 1 }
})
const root = ref<HTMLElement | null>(null)
let io: IntersectionObserver | undefined
onMounted(() => {
  if (!isTouchPrimary()) return
  // No hover on touch: a card takes on its colours while it crosses the middle of the view.
  io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lit', e.isIntersecting)), { rootMargin: '-35% 0px -35% 0px' })
  root.value!.querySelectorAll('.shot').forEach(el => io!.observe(el))
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <section id="work" ref="root" aria-labelledby="n-work" class="band">
    <div class="wrap">
      <div class="cols rv mb-11 max-md:mb-8">
        <h2 id="n-work">{{ site.work.title }}</h2>
        <p class="t-lead text-ink-2">{{ site.work.lead }}</p>
      </div>
      <div class="flex flex-col gap-10 max-md:gap-6">
        <div
          v-for="g in groups"
          :key="g.big.name"
          class="grid grid-cols-3 gap-6 max-md:grid-cols-1"
        >
          <NightShot :project="g.big" big :class="['md:col-span-2', g.flip && 'md:order-2']" />
          <div class="flex flex-col justify-between gap-6">
            <NightShot v-for="p in g.small" :key="p.name" :project="p" />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
