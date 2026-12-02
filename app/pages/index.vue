<script setup lang="ts">
/**
 * Page orchestration: track how far each screen has scrolled in (drives the 3D poses), reveal text,
 * smooth-scroll and snap gently to screens and deck steps, and keep in-page links on the same eased scroll.
 * Touch devices skip the smooth scrolling and snap natively with CSS scroll-snap instead.
 */
const { $gsap, $ScrollTrigger } = useNuxtApp()
const cleanups: Array<() => void> = []
const snapLayer = ref<HTMLElement>()

function snapPoints(sections: HTMLElement[]) {
  const pts: number[] = [], sy = scrollY, t = stage.deck.trigger, n = stage.deck.count
  for (const s of sections) {
    if (s.id === 'work' && t && n > 1) { for (let k = 0; k < n; k++) pts.push(t.start + ((t.end - t.start) * k) / (n - 1)); continue }
    const pin = stage.pins[s.id]
    if (pin?.trigger && pin.count > 1) { const pt = pin.trigger; for (let k = 0; k < pin.count; k++) pts.push(pt.start + ((pt.end - pt.start) * k) / (pin.count - 1)); continue }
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
    } else if (isTouchPrimary()) {
      // Phones: the browser scrolls and the browser snaps. A JS snap that starts while the finger's
      // momentum is still running fights it, so instead we lay invisible snap targets at the same
      // points (screens and deck steps) and let CSS proximity snapping do the rest.
      const root = document.documentElement
      root.classList.add('snap-native')
      const placeSnaps = () => {
        const layer = snapLayer.value
        if (!layer) return
        layer.replaceChildren(...snapPoints(sections).map((y) => {
          const d = document.createElement('div')
          d.className = 'absolute inset-x-0 h-px snap-start'
          d.style.top = `${Math.round(y)}px`
          return d
        }))
      }
      $ScrollTrigger.addEventListener('refresh', placeSnaps)
      // No scrolling behind the loading screen.
      root.style.overflow = 'hidden'
      pageReady.then(() => { root.style.overflow = '' })
      cleanups.push(() => { $ScrollTrigger.removeEventListener('refresh', placeSnaps); root.classList.remove('snap-native'); root.style.overflow = '' })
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
    <div ref="snapLayer" aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 h-0" />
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
