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
  link: [
    // Ahead of the styles and scripts, so the hero picture is there for the first paint. The media match
    // the <source> in NightHero.
    { rel: 'preload', as: 'image', href: asset('/images/night/hero-dark-tall.webp'), media: '(max-width: 47.99rem), (max-aspect-ratio: 19/20)', fetchpriority: 'high', tagPriority: 'critical' },
    { rel: 'preload', as: 'image', href: asset('/images/night/hero-dark.webp'), media: '(min-width: 48rem) and (min-aspect-ratio: 19/20)', fetchpriority: 'high', tagPriority: 'critical' },
    { rel: 'preload', as: 'font', type: 'font/woff2', href: font, crossorigin: '' },
  ],
  script: [{ innerHTML: nightThemeBoot, tagPosition: 'head' }],
})

const { $ScrollTrigger } = useNuxtApp()
const root = ref<HTMLElement | null>(null)

/**
 * Blocks below the first screen rise in once as they are reached. An observer, not ScrollTrigger: it
 * measures nothing while the page starts up, which on a slow phone was a third of the start-up work.
 */
function revealOnScroll(els: Iterable<HTMLElement>) {
  const hidden = new Set<Element>()
  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      const el = target as HTMLElement
      if (!isIntersecting && !hidden.has(el) && boundingClientRect.top >= innerHeight) { hidden.add(el); el.style.opacity = '0'; continue }
      // Also shows what a jump down the page has already passed.
      if (!isIntersecting && boundingClientRect.top >= 0) continue
      io.unobserve(el)
      if (!hidden.has(el)) continue // on screen from the start: leave it be
      el.style.opacity = ''
      if (isIntersecting) el.animate({ opacity: [0, 1], transform: ['translateY(28px)', 'none'] }, { duration: 800, easing: 'cubic-bezier(0.165, 0.84, 0.44, 1)' })
    }
  }, { rootMargin: '0px 0px -12% 0px' })
  for (const el of els) io.observe(el)
  return () => io.disconnect()
}

const cleanups: Array<() => void> = []
onMounted(() => {
  start()
  if (!prefersReducedMotion()) {
    cleanups.push(startSmoothScroll())
    cleanups.push(revealOnScroll(root.value!.querySelectorAll<HTMLElement>('.rv')))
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
