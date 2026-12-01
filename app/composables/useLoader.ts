/**
 * Tracks what the first screen needs before the loading screen lifts: fonts, the portfolio images
 * and the first WebGL frame. `pageReady` resolves when the loading screen starts to leave, which is
 * when the hero intro plays. Progress shown on the loader is the real share of these tasks.
 */
const tasks = new Map<string, boolean>()
const listeners = new Set<() => void>()
let resolveReady: () => void = () => {}

export const pageReady: Promise<void> = import.meta.client ? new Promise(r => { resolveReady = r }) : Promise.resolve()

export const loader = {
  add(name: string) { if (!tasks.has(name)) tasks.set(name, false); listeners.forEach(f => f()) },
  done(name: string) { tasks.set(name, true); listeners.forEach(f => f()) },
  progress() {
    if (!tasks.size) return 0
    let d = 0; tasks.forEach(v => { if (v) d++ })
    return d / tasks.size
  },
  onChange(f: () => void) { listeners.add(f); return () => listeners.delete(f) },
  finish() { resolveReady() },
}
