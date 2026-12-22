<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The work, shown on one screen in a dark room. The section is taller than the view and its room
 * stays put (position: sticky) while you scroll through it, so there is no pinning script to fight
 * with touch scrolling. Each client gets an equal share of the scroll: their site comes up on the
 * screen and holds still at its top, then pans, and the room takes on their colour.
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
// Phones get a smaller copy, cut to the part the screen ever shows (820 x 1025 at most).
const small = (image: string) => asset(image.replace('/images/work/', '/images/night/page-'))

// The pan, as shares of one client's scroll: still until HOLD, at the bottom from REST on. However
// fast the visitor scrolls, a new client also stays at its top for BEAT ms (the fade takes 550).
const HOLD = 0.35
const REST = 0.9
const BEAT = 900
const root = ref<HTMLElement | null>(null)
const active = ref(0)
const pages = ref<HTMLElement[]>([])
// Only the first client's pictures come with the page. The rest wait until it has loaded, so ten pictures
// that aren't on screen don't compete with the hero for a phone's connection.
const all = ref(false)
let goal = -1
let stop = () => {}
const letGo = () => { goal = -1 } // the visitor scrolls away before the jump lands

// The pan is written straight to the element, not through Vue, and eases after the scroll position.
let want = 0
let pan = 0
let speed = 0
let since = 0
const setPan = (i: number, v: number) => { pan = v; pages.value[i]?.style.setProperty('--pan', v.toFixed(4)) }
function activate(i: number, from: number) {
  active.value = i
  speed = 0
  since = performance.now()
  setPan(i, from)
}
/** One frame of a critically damped spring from pan to want, at no more than 1.6 screenfuls a second. */
function ease(_time: number, ms: number) {
  if (performance.now() - since < BEAT) return
  if (Math.abs(want - pan) < 0.0005 && Math.abs(speed) < 0.005) return
  const dt = Math.min(ms / 1000, 0.05)
  const w = 2 / 0.16
  const k = Math.exp(-w * dt)
  const gap = Math.min(Math.max(pan - want, -0.256), 0.256)
  const to = pan - gap
  const t = (speed + w * gap) * dt
  speed = (speed - w * t) * k
  setPan(active.value, Math.min(Math.max(to + (gap + t) * k, 0), 1))
}

onMounted(() => {
  const loadAll = () => { all.value = true }
  if (document.readyState === 'complete') loadAll()
  else addEventListener('load', loadAll, { once: true })
  const { $gsap, $ScrollTrigger } = useNuxtApp()
  const moves = !prefersReducedMotion()
  const st = $ScrollTrigger.create({
    trigger: root.value,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: ({ progress }) => {
      const at = Math.min(progress * n, n - 0.001)
      const i = Math.floor(at)
      if (goal === i) goal = -1
      if (goal >= 0) return // on the way to a picked name: skip the clients in between
      want = moves ? Math.min(Math.max((at - i - HOLD) / (REST - HOLD), 0), 1) : 0
      // Scrolling back up meets a client where it was left, at the bottom.
      if (i !== active.value) activate(i, moves && i < active.value ? 1 : 0)
    },
    onToggle: ({ isActive }) => {
      if (!moves) return
      $gsap.ticker.remove(ease)
      if (isActive) $gsap.ticker.add(ease)
      else setPan(active.value, want)
    },
  })
  addEventListener('wheel', letGo, { passive: true })
  addEventListener('touchmove', letGo, { passive: true })
  stop = () => {
    st.kill()
    removeEventListener('load', loadAll)
    $gsap.ticker.remove(ease)
    removeEventListener('wheel', letGo)
    removeEventListener('touchmove', letGo)
  }
})
onBeforeUnmount(() => stop())

function show(i: number) {
  if (i === active.value) return
  goal = i
  want = 0
  activate(i, 0)
  const el = root.value!
  const top = el.getBoundingClientRect().top + scrollY
  scrollToY(top + ((i + HOLD / 2) / n) * (el.offsetHeight - innerHeight))
}
</script>

<template>
  <section id="work" ref="root" aria-labelledby="n-work" class="room" :style="{ '--n': n, '--hue': hue }">
    <div class="view">
      <div class="set">
        <img
          v-for="(p, i) in projects"
          :key="p.name"
          :src="all || !i ? still(p.image!) : undefined"
          alt=""
          loading="lazy"
          decoding="async"
          class="still"
          :class="{ on: i === active, near: Math.abs(i - active) < 2 }"
        >
        <div class="screen">
          <div v-for="(p, i) in projects" :key="p.name" ref="pages" class="page" :class="{ on: i === active, near: Math.abs(i - active) < 2 }" :aria-hidden="i !== active">
            <picture>
              <source media="(max-width: 30rem)" :srcset="all || !i ? small(p.image!) : undefined">
              <img :src="all || !i ? asset(p.image!) : undefined" :alt="`Screenshot of the ${p.name} project`" loading="lazy" decoding="async">
            </picture>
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
