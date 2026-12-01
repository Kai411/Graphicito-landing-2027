import Lenis from 'lenis'

/**
 * Smooth (inertial) wheel scrolling via Lenis, driven by GSAP's ticker so ScrollTrigger, the pinned
 * work deck and the 3D stage all read the same eased position. Touch keeps native scrolling.
 * Not started when the visitor prefers reduced motion.
 */
let lenis: Lenis | null = null

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function getLenis() { return lenis }

export function startSmoothScroll(): () => void {
  if (lenis || prefersReducedMotion()) return () => {}
  const { $gsap, $ScrollTrigger } = useNuxtApp()
  const instance = new Lenis({
    duration: 1.2,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // expo out: quick response, long glide
    smoothWheel: true,
    wheelMultiplier: 0.9,
  })
  lenis = instance
  instance.on('scroll', $ScrollTrigger.update)
  const raf = (time: number) => instance.raf(time * 1000)
  $gsap.ticker.add(raf)
  $gsap.ticker.lagSmoothing(0)
  return () => { $gsap.ticker.remove(raf); instance.destroy(); if (lenis === instance) lenis = null }
}
