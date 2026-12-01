import Lenis from 'lenis'

/**
 * Smooth (inertial) wheel scrolling via Lenis, driven by GSAP's ticker so ScrollTrigger, the pinned
 * work deck and the 3D stage all read the same eased position. Not started on touch devices, which
 * keep the browser's own scrolling, or when the visitor prefers reduced motion.
 */
let lenis: Lenis | null = null

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function getLenis() { return lenis }

export function startSmoothScroll(): () => void {
  if (lenis || prefersReducedMotion() || isTouchPrimary()) return () => {}
  const { $gsap, $ScrollTrigger } = useNuxtApp()
  const instance = new Lenis({
    // Light smoothing: catches up a quarter of the way each frame, so it settles in ~0.25s
    // instead of gliding. Raise toward 1 for less smoothing, lower for more.
    lerp: 0.25,
    smoothWheel: true,
    wheelMultiplier: 1,
  })
  lenis = instance
  instance.on('scroll', $ScrollTrigger.update)
  const raf = (time: number) => instance.raf(time * 1000)
  $gsap.ticker.add(raf, false, true) // first in the frame, before the stage draws
  $gsap.ticker.lagSmoothing(0)
  return () => { $gsap.ticker.remove(raf); instance.destroy(); if (lenis === instance) lenis = null }
}
