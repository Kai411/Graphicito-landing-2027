<script setup lang="ts">
import '~/assets/css/night.css'
import font from '~/assets/fonts/host-grotesk-latin.woff2?url'

/**
 * Night still: an alternative design of the home page, kept separate from the one at /. It shares
 * the copy in data/site.ts and the smooth scrolling; colours, type and sections are its own.
 */
definePageMeta({ loader: false }) // it has its own opening, NightLoader
const { start } = useNightTheme()
useHead({
  meta: [
    { name: 'robots', content: 'noindex' }, // same copy as /, so keep it out of search
    // replaces the main site's browser-bar colours on this page
    { name: 'theme-color', content: '#070818', media: '(prefers-color-scheme: light)' },
    { name: 'theme-color', content: '#070818', media: '(prefers-color-scheme: dark)' },
  ],
  link: [{ rel: 'preload', as: 'font', type: 'font/woff2', href: font, crossorigin: '' }],
  script: [{ innerHTML: nightThemeBoot, tagPosition: 'head' }],
})

const { $gsap, $ScrollTrigger } = useNuxtApp()
const root = ref<HTMLElement | null>(null)
const cleanups: Array<() => void> = []
onMounted(() => {
  start()
  if (!prefersReducedMotion()) {
    cleanups.push(startSmoothScroll())
    root.value!.querySelectorAll<HTMLElement>('.rv').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return // already on screen: leave it be
      const t = $gsap.from(el, { y: 28, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } })
      cleanups.push(() => { t.scrollTrigger?.kill(); t.kill() })
    })
  }
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
    const target = a && document.getElementById(a.getAttribute('href')!.slice(1))
    if (!target) return
    e.preventDefault()
    scrollToY(target.id === 'hero' ? 0 : target.getBoundingClientRect().top + scrollY)
  }
  root.value!.addEventListener('click', onClick)
  document.fonts?.ready.then(() => $ScrollTrigger.refresh())
})
onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <div ref="root" class="night">
    <NightLoader />
    <NightHeader />
    <main>
      <NightHero />
      <NightWork />
      <NightServices />
      <NightInfra />
      <NightBuilduo />
      <NightContact />
    </main>
    <NightFooter />
    <div class="grain" aria-hidden="true" :style="{ backgroundImage: `url(${asset('/images/night/grain.png')})` }" />
  </div>
</template>
