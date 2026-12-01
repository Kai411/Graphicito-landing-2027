<script setup lang="ts">
/**
 * Page orchestration: track how far each screen has scrolled in (drives the 3D poses), reveal text,
 * smooth-scroll and snap gently to screens and deck steps, and keep in-page links on the same eased scroll.
 */
const { $gsap, $ScrollTrigger } = useNuxtApp()
const cleanups: Array<() => void> = []

function snapPoints(sections: HTMLElement[]) {
  const pts: number[] = [], sy = scrollY, t = stage.deck.trigger, n = stage.deck.count
  for (const s of sections) {
    if (s.id === 'work' && t && n > 1) { for (let k = 0; k < n; k++) pts.push(t.start + ((t.end - t.start) * k) / (n - 1)); continue }
    pts.push(s.getBoundingClientRect().top + sy)
  }
  pts.push($ScrollTrigger.maxScroll(window))
  return pts
}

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

    // Smooth wheel scrolling, then a slow eased snap once the scroll comes to rest. The snap follows
    // the direction you were going: one deliberate gesture moves to the next screen or deck step.
    // Inside a screen taller than the viewport it leaves you free until the next one is in view.
    // Runs off Lenis's scroll events, which also fire for native touch scrolling.
    cleanups.push(startSmoothScroll())
    const lenis = getLenis()
    if (lenis) {
      lenis.stop() // no scrolling behind the loading screen
      pageReady.then(() => lenis.start())
      let timer: ReturnType<typeof setTimeout> | undefined
      let rest = lenis.scroll
      const settle = () => {
        const y = lenis.scroll, moved = y - rest, vh = innerHeight
        const pts = snapPoints(sections)
        const ahead = moved >= 0 ? pts.filter(p => p > y + 1).sort((a, b) => a - b)[0] : pts.filter(p => p < y - 1).sort((a, b) => b - a)[0]
        const behind = moved >= 0 ? pts.filter(p => p <= y + 1).sort((a, b) => b - a)[0] : pts.filter(p => p >= y - 1).sort((a, b) => a - b)[0]
        let target: number | undefined
        if (Math.abs(moved) > 40 && ahead !== undefined && Math.abs(ahead - y) < vh * 0.9) target = ahead
        else if (behind !== undefined && Math.abs(behind - y) < vh * 0.25) target = behind
        if (target === undefined || Math.abs(target - y) < 2) { rest = y; return }
        const to = target
        lenis.scrollTo(to, {
          duration: Math.min(1.6, Math.max(0.9, (Math.abs(to - y) / vh) * 2.4)),
          easing: easeInOutCubic,
          onComplete: () => { rest = to },
        })
      }
      const onScroll = () => { clearTimeout(timer); timer = setTimeout(settle, 160) }
      lenis.on('scroll', onScroll)
      cleanups.push(() => { clearTimeout(timer); lenis.off('scroll', onScroll) })
    }
  }

  // In-page links use the same eased scroll as snapping, so the two never fight.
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
  addEventListener('resize', refresh)
  cleanups.push(() => removeEventListener('resize', refresh))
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
