import type { Component } from 'vue'
import { site } from '~/data/site'

/**
 * The button that opens the contact drawer. The drawer and its form are a separate download, fetched when
 * someone is about to use the button, so they cost the page nothing before that. The button is an email
 * link underneath, so it still works without JavaScript or if the download fails.
 */
export function useContactDrawer() {
  const Drawer = shallowRef<Component | null>(null)
  const open = ref(false)
  const href = `mailto:${site.email}`
  const load = async () => { Drawer.value ??= markRaw((await import('~/components/ui/ContactDrawer.vue')).default) }
  const early = () => { load().catch(() => {}) }
  const show = async (e: Event) => {
    e.preventDefault()
    try { await load(); open.value = true } catch { location.href = href }
  }
  return { Drawer, open, button: { href, 'aria-haspopup': 'dialog' as const, onPointerenter: early, onFocus: early, onClick: show } }
}
