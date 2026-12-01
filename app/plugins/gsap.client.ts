import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default defineNuxtPlugin(() => {
  gsap.registerPlugin(ScrollTrigger)
  // A phone's address bar showing or hiding is a resize; don't recalculate every trigger for it.
  ScrollTrigger.config({ ignoreMobileResize: true })
  return { provide: { gsap, ScrollTrigger } }
})
