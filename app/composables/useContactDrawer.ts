import type { Component } from 'vue'
import { site } from '~/data/site'

/**
 * The button that opens the contact drawer. The drawer and its form are a separate download, fetched and
 * put in place once the Contact section is near, so they cost the page nothing before that and open at once. The button is an email
 * link underneath, so it still works without JavaScript or if the download fails.
 */
export function useContactDrawer() {
  const Drawer = shallowRef<Component | null>(null)
  const open = ref(false)
  const href = `mailto:${site.email}`
  const load = async () => { Drawer.value ??= markRaw((await import('~/components/ui/ContactDrawer.vue')).default) }
  const early = () => { load().catch(() => {}) }
  let near: IntersectionObserver | undefined
  onMounted(() => {
    near = new IntersectionObserver(([e]) => {
      if (!e!.isIntersecting) return
      near!.disconnect()
      // In a quiet moment, so it doesn't interrupt the scroll that brought the section here.
      if ('requestIdleCallback' in window) requestIdleCallback(early, { timeout: 1500 })
      else setTimeout(early, 400)
    }, { rootMargin: '25% 0px' })
    near.observe(document.getElementById('contact')!)
  })
  onBeforeUnmount(() => near?.disconnect())
  const show = async (e: Event) => {
    e.preventDefault()
    try { await load(); open.value = true } catch { location.href = href }
  }
  return { Drawer, open, button: { href, 'aria-haspopup': 'dialog' as const, onPointerenter: early, onFocus: early, onClick: show } }
}
