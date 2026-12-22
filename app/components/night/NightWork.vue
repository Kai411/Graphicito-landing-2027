<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The work, shown on one screen in a dark room. The section is taller than the view and its room
 * stays put (position: sticky) while you scroll through it, so there is no pinning script to fight
 * with touch scrolling. Each client gets an equal share of the scroll: their site comes up on the
 * screen and pans, and the room takes on their colour.
 *
 * The room is one rendered still per client, all from the same camera. The camera faces the screen
 * squarely, so the live screenshot lies over it as a plain rectangle (.screen in night.css).
 */
const projects = site.work.projects
const n = projects.length
// Each client's glow, light enough to read as text on the dark room.
const hues: Record<string, string> = { piid: '#A897FF', mcdonalds: '#FF8E5E', honda: '#FFBE45', maybank: '#7CC0FA', netflix: '#FF7A78', yes: '#FF86C6' }
// The end of the title takes the current client's colour.
const title = site.work.title.split(/(?=runs at scale)/)
const hue = computed(() => hues[projects[active.value]!.image!.match(/([^/]+)\.\w+$/)![1]!])
const still = (image: string) => asset(image.replace('/images/work/', '/images/night/room-'))
const root = ref<HTMLElement | null>(null)
const active = ref(0)
const pan = ref(0)
let goal = -1
let stop = () => {}
const letGo = () => { goal = -1 } // the visitor scrolls away before the jump lands
onMounted(() => {
  const { $ScrollTrigger } = useNuxtApp()
  const moves = !prefersReducedMotion()
  const st = $ScrollTrigger.create({
    trigger: root.value,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: ({ progress }) => {
      const at = Math.min(progress * n, n - 0.001)
      if (goal === Math.floor(at)) goal = -1
      if (goal >= 0) return // on the way to a picked name: skip the clients in between
      active.value = Math.floor(at)
      if (moves) pan.value = at % 1
    },
  })
  addEventListener('wheel', letGo, { passive: true })
  addEventListener('touchmove', letGo, { passive: true })
  stop = () => {
    st.kill()
    removeEventListener('wheel', letGo)
    removeEventListener('touchmove', letGo)
  }
})
onBeforeUnmount(() => stop())

function show(i: number) {
  if (i === active.value) return
  goal = i
  active.value = i
  pan.value = 0
  const el = root.value!
  const top = el.getBoundingClientRect().top + scrollY
  scrollToY(top + ((i + 0.12) / n) * (el.offsetHeight - innerHeight))
}
</script>

<template>
  <section id="work" ref="root" aria-labelledby="n-work" class="room" :style="{ '--n': n, '--hue': hue }">
    <div class="view">
      <div class="set">
        <img
          v-for="(p, i) in projects"
          :key="p.name"
          :src="still(p.image!)"
          alt=""
          loading="lazy"
          decoding="async"
          class="still"
          :class="{ on: i === active }"
        >
        <div class="screen">
          <div v-for="(p, i) in projects" :key="p.name" class="page" :class="{ on: i === active }" :aria-hidden="i !== active">
            <img
              :src="asset(p.image!)"
              :alt="`Screenshot of the ${p.name} project`"
              loading="lazy"
              decoding="async"
              :style="{ '--pan': i === active ? pan : i < active ? 1 : 0 }"
            >
          </div>
        </div>
      </div>
      <div class="wrap words">
        <h2 id="n-work">{{ title[0] }}<span class="hue">{{ title[1] }}</span></h2>
        <p class="t-lead">{{ site.work.lead }}</p>
        <ul>
          <li v-for="(p, i) in projects" :key="p.name">
            <button type="button" :aria-current="i === active ? 'true' : undefined" @click="show(i)">{{ p.name }}</button>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
