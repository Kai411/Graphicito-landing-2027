<script setup lang="ts">
/**
 * Page orchestration: track how far each screen has scrolled in (drives the 3D poses), reveal text,
 * snap gently to screens and deck steps, and keep in-page links on the same eased scroll.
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
    $gsap.from('#hero .rv', { y: 28, opacity: 0, duration: 0.9, stagger: 0.09, ease: 'power3.out', delay: 0.1 })
    sections.slice(1).forEach((s) => {
      const items = s.querySelectorAll('.rv')
      if (items.length) $gsap.from(items, { y: 32, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 65%', toggleActions: 'play none none reverse' } })
    })

    // Slow, eased snapping to each screen and each deck step, only when already close to one.
    const snap = $ScrollTrigger.create({
      start: 0, end: 'max',
      snap: {
        snapTo: (v: number) => {
          const max = $ScrollTrigger.maxScroll(window)
          if (!max) return v
          const y = v * max
          let best = 0, bd = Infinity
          for (const p of snapPoints(sections)) { const d = Math.abs(p - y); if (d < bd) { bd = d; best = p } }
          return bd > innerHeight * 0.45 ? v : Math.min(1, Math.max(0, best / max))
        },
        duration: { min: 0.9, max: 1.6 }, delay: 0.12, ease: 'power2.inOut', inertia: false,
      },
    })
    cleanups.push(() => snap.kill())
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
