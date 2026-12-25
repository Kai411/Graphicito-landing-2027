<script setup lang="ts">
import '~/assets/css/night.css'
import '~/assets/css/night-2.css'
import font from '~/assets/fonts/host-grotesk-latin.woff2?url'
import type { FirstLight } from '~/utils/first-light/engine'
import { LITE } from '~/utils/first-light/pose'

/**
 * First light: a bolder layout of /night, kept beside it for comparison. It takes its colours, dusk, wave,
 * grain and footer from /night (dark only) and its copy from data/site.ts; the client stories are in
 * data/stories.ts. The components are plain HTML, and utils/first-light moves them.
 */
definePageMeta({ loader: false }) // it has its own opening
const KEY = 'g-night-2-seen'
useHead({
  meta: [
    { name: 'robots', content: 'noindex' }, // same copy as /, so keep it out of search
    { name: 'theme-color', content: '#070818', media: '(prefers-color-scheme: light)' },
    { name: 'theme-color', content: '#070818', media: '(prefers-color-scheme: dark)' },
  ],
  link: [{ rel: 'preload', as: 'font', type: 'font/woff2', href: font, crossorigin: '' }],
  // Marks a repeat visit before the first paint, so the opening's dark start is not shown again.
  script: [{ innerHTML: `(function(){try{if(sessionStorage.getItem('${KEY}'))document.documentElement.setAttribute('data-first-seen','')}catch(e){}})()`, tagPosition: 'head' }],
  // Without JavaScript nothing can rise, so show the hero and go straight to the sections below it.
  noscript: [{ innerHTML: '<style>.n2 .shore{height:100svh!important}.n2 :is(.bar,.head,.herofoot){visibility:visible!important}</style>' }],
})

const { $gsap, $ScrollTrigger } = useNuxtApp()
const root = ref<HTMLElement | null>(null)
const open = ref(-1)
const pictures = ref(false)
const lite = ref(false) // a touch screen or a narrow window
let engine: FirstLight | undefined
let left = false
const cleanups: Array<() => void> = []

async function boot() {
  engine?.destroy()
  engine = undefined
  open.value = -1
  const touch = lite.value = matchMedia(LITE).matches
  const [{ FirstLight }, Shore] = await Promise.all([
    import('~/utils/first-light/engine'),
    touch ? import('~/utils/first-light/lite').then(m => m.LiteShore) : import('~/utils/first-light/live').then(m => m.LiveShore),
    nextTick(),
  ])
  if (left || touch !== lite.value || engine) return
  let seen = scrollY > 0.2 * innerHeight || !!location.hash
  try { seen ||= !!sessionStorage.getItem(KEY) } catch {}
  engine = new FirstLight({
    root: root.value!,
    ticker: $gsap.ticker,
    seen,
    Shore,
    onIntroEnd: () => {
      pictures.value = true
      try { sessionStorage.setItem(KEY, '1') } catch {}
    },
    setOpen: (i) => { open.value = i },
  })
  // Touch screens have no opening to wait for; the client pictures wait for the first screen instead.
  if (touch) {
    try { sessionStorage.setItem(KEY, '1') } catch {}
    if (document.readyState === 'complete') pictures.value = true
    else addEventListener('load', () => { pictures.value = true }, { once: true })
  }
}

onMounted(() => {
  document.documentElement.removeAttribute('data-night') // /night's daylight setting doesn't apply here
  if (!prefersReducedMotion()) cleanups.push(startSmoothScroll())
  document.fonts?.ready.then(() => $ScrollTrigger.refresh())
  const query = matchMedia(LITE)
  query.addEventListener('change', boot)
  cleanups.push(() => query.removeEventListener('change', boot))
  boot()
})
onBeforeUnmount(() => { left = true; engine?.destroy(); cleanups.forEach(f => f()) })

const onClick = (e: MouseEvent) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
  const target = a && document.getElementById(a.getAttribute('href')!.slice(1))
  if (!target) return
  e.preventDefault()
  scrollToY(target.id === 'hero' ? 0 : target.getBoundingClientRect().top + scrollY)
}
</script>

<template>
  <div ref="root" class="night n2" @click="onClick">
    <!-- While a story is open the page under it can't be reached by keyboard or screen reader. -->
    <div :inert="open >= 0">
      <FirstBar />
      <main>
        <FirstShore :pictures="pictures" :lite="lite" @open="i => engine?.openStory(i)" />
        <FirstServices />
        <FirstInfra @cut="i => engine?.cut(i)" @again="engine?.replay()" />
        <FirstBuilduo />
        <FirstContact />
      </main>
      <NightFooter />
    </div>
    <FirstStory v-if="open >= 0" :index="open" @close="engine?.closeStory()" @next="engine?.nextStory()" />
    <div class="grain" aria-hidden="true" :style="{ backgroundImage: `url(${asset('/images/night/grain.png')})` }" />
    <div class="cur" aria-hidden="true">
      <u /><i /><div class="lens" :style="{ '--grain': `url(${asset('/images/night-2/cursor-grain.webp')})` }"><div class="lit" /></div>
      <b class="o">Open<svg viewBox="0 0 16 16"><path d="M4 12 12 4M5.5 4H12v6.5" /></svg></b><b class="n">Next<svg viewBox="0 0 16 16"><path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" /></svg></b><b class="c"><svg viewBox="0 0 16 16"><path d="M13.5 8h-11M7 3.5 2.5 8 7 12.5" /></svg>Back</b><b class="k">Cut</b>
    </div>
  </div>
</template>
