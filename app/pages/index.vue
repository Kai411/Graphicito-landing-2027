<script setup lang="ts">
/**
 * Page orchestration: track how far each screen has scrolled in (drives the 3D poses), reveal text,
 * smooth-scroll on desktop, and keep in-page links on the same eased scroll. Scrolling is free: pinned
 * screens scrub with the scroll but nothing snaps. Touch devices use native scrolling.
 */
// Only this page uses these fonts, so they load here rather than for every page in nuxt.config.
useHead({
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=JetBrains+Mono:wght@400;500&display=swap' },
  ],
})

const { $gsap, $ScrollTrigger } = useNuxtApp()
const cleanups: Array<() => void> = []
onMounted(() => {
  const still = prefersReducedMotion()
  const sections = [...document.querySelectorAll<HTMLElement>('[data-screen]')]
  stage.sections = sections
  stage.opaque = sections.filter(s => s.hasAttribute('data-opaque'))
  stage.progress = sections.map(() => 0)

  // Progress of each screen from "top enters viewport" to "top reaches top". Created after the work
  // deck's pin (children mount first), so positions below the pin include its spacing.
  sections.forEach((s, i) => {
    if (i === 0) return
    const st = $ScrollTrigger.create({
      trigger: s, start: 'top bottom', end: 'top top',
      onUpdate: (self: { progress: number }) => { stage.progress[i] = self.progress },
      onRefresh: (self: { progress: number }) => { stage.progress[i] = self.progress },
    })
    cleanups.push(() => st.kill())
  })

  if (!still) {
    // Hero intro waits behind the loading screen and plays as it lifts.
    const heroIn = $gsap.from('#hero .rv', { y: 28, opacity: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', delay: 0.25, paused: true })
    pageReady.then(() => heroIn.play())
    sections.slice(1).forEach((s) => {
      const items = s.querySelectorAll('.rv')
      if (items.length) $gsap.from(items, { y: 32, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 65%', toggleActions: 'play none none reverse' } })
    })

    // Smooth wheel scrolling on desktop; native scrolling on touch devices. No snapping anywhere.
    cleanups.push(startSmoothScroll())
    const lenis = getLenis()
    if (lenis) {
      lenis.stop() // no scrolling behind the loading screen
      pageReady.then(() => lenis.start())
    } else {
      const root = document.documentElement
      root.style.overflow = 'hidden'
      pageReady.then(() => { root.style.overflow = '' })
      cleanups.push(() => { root.style.overflow = '' })
    }
  }

  // In-page links glide with the same eased scroll.
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!a) return
    const target = document.getElementById(a.getAttribute('href')!.slice(1))
    if (!target) return
    e.preventDefault()
    scrollToY(target.id === 'work' && stage.deck.trigger ? stage.deck.trigger.start : target.getBoundingClientRect().top + scrollY)
  }
  document.addEventListener('click', onClick)
  cleanups.push(() => document.removeEventListener('click', onClick))

  const refresh = () => $ScrollTrigger.refresh()
  // Recalculate on real resizes only. On phones the address bar changes the height by ~50-120px as
  // you scroll; refreshing for that re-measures the pinned deck mid-scroll and makes the page jump.
  let lastW = innerWidth, lastH = innerHeight
  const onResize = () => {
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 150) return
    lastW = innerWidth; lastH = innerHeight
    refresh()
  }
  addEventListener('resize', onResize)
  cleanups.push(() => removeEventListener('resize', onResize))
  document.fonts?.ready.then(refresh)
  requestAnimationFrame(refresh)
})

onBeforeUnmount(() => cleanups.forEach(f => f()))
</script>

<template>
  <div>
    <DitherStage />
    <SiteHeader />
    <main class="relative z-[1] text-ink">
      <HeroSection />
      <WorkSection />
      <ServicesSection />
      <InfraSection />
      <BuilduoSection />
      <ContactSection />
    </main>
    <SiteFooter />
  </div>
</template>
