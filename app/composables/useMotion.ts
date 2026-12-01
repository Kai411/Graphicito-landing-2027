/** True when the visitor asked the OS for reduced motion. Client only. */
export function prefersReducedMotion(): boolean {
  return import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Phones and tablets: touch is the main input and there's no hover. They keep native scrolling. */
export function isTouchPrimary(): boolean {
  return import.meta.client && window.matchMedia('(hover: none) and (pointer: coarse)').matches
}

/** Narrow or portrait layouts put text under the 3D object instead of beside it. */
export function isStackedLayout(): boolean {
  return import.meta.client && (window.innerWidth < 768 || window.innerWidth / window.innerHeight < 0.95)
}

/** Eased scroll to a y position. Uses Lenis when smooth scrolling is on, so the two never fight. */
export function scrollToY(y: number, duration = 1.1) {
  const lenis = getLenis()
  if (lenis) { lenis.scrollTo(y, { duration, easing: easeInOutCubic }); return }
  const { $gsap } = useNuxtApp()
  if (prefersReducedMotion() || !$gsap) { window.scrollTo(0, y); return }
  // Native snapping (touch devices) would fight a frame-by-frame tween, so let the browser glide.
  if (document.documentElement.classList.contains('snap-native')) { window.scrollTo({ top: y, behavior: 'smooth' }); return }
  const proxy = { y: window.scrollY }
  $gsap.to(proxy, { y, duration, ease: 'power2.inOut', overwrite: true, onUpdate: () => window.scrollTo(0, proxy.y) })
}
