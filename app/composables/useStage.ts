/**
 * Shared, non-reactive state for the WebGL stage. Sections, the work deck, services and
 * liquid-glass panels write into it; DitherStage reads it every frame.
 */
export const STAGE_KEYS = ['ox', 'oy', 'sc', 'rx', 'ry', 'seam', 'ex', 'co'] as const
export type StageKey = typeof STAGE_KEYS[number]
export type StageState = Record<StageKey, number>

/** One pose per full-screen section, in page order. Rotations stay front-facing (|rx| <= 0.5). */
export const DESKTOP_POSES: StageState[] = [
  { ox: 0.58, oy: -0.02, sc: 0.95, rx: 0.42, ry: -0.26, seam: -0.15, ex: 0, co: 0 }, // hero
  { ox: 0, oy: 0, sc: 0.9, rx: 0, ry: -0.2, seam: 0.1, ex: 0.2, co: 0 }, // work (covered)
  { ox: 0.5, oy: 0.2, sc: 0.74, rx: 0.4, ry: -0.3, seam: -0.2, ex: 0.12, co: 0 }, // services (behind the glass sheets)
  { ox: 0.78, oy: 0.06, sc: 0.6, rx: 0.5, ry: -0.32, seam: 0.02, ex: 0.25, co: 0 }, // infrastructure (opens with the deploy run)
  { ox: 0.55, oy: 0, sc: 0.9, rx: 0.35, ry: -0.25, seam: 0.1, ex: 0.4, co: 0.5 }, // builduo (covered)
  { ox: 0.5, oy: 0, sc: 0.95, rx: 0.5, ry: -0.3, seam: -0.05, ex: 0, co: 1 }, // contact
]
// Phones and portrait: the object sits in the top third, clear of the text below it.
export const STACKED_POSES: StageState[] = DESKTOP_POSES.map(p => ({ ...p, ox: 0, oy: 0.6, sc: 0.78, ex: p.ex * 0.6 }))

/** zoom < 1 magnifies what's behind (panels 0.93, a loupe ~0.6); tint 1 = the panel legibility tint, 0 = clear. */
export interface GlassOptions { zoom?: number; tint?: number }
export interface GlassEntry extends GlassOptions { el: HTMLElement }
export interface PinInfo { trigger: { start: number; end: number } | null; count: number }

export const stage = {
  sections: [] as HTMLElement[],
  opaque: [] as HTMLElement[],
  progress: [] as number[],
  svc: { rot: 0, ex: 0, seam: 0 },
  /** Infrastructure's deploy run: how far the stack has opened and turned. */
  inf: { rot: 0, ex: 0 },
  intro: { off: 2.6 },
  /** Set while something covers the page, such as the contact drawer: the scene keeps its last picture. */
  held: false,
  glass: [] as GlassEntry[],
  deck: { trigger: null as null | { start: number; end: number }, count: 0 },
  /** Other pinned, stepped screens by section id, for jumping to a step. */
  pins: {} as Record<string, PinInfo>,
}

export function useStage() {
  function registerGlass(el: HTMLElement, opts: GlassOptions = {}) {
    if (!stage.glass.some(g => g.el === el)) stage.glass.push({ el, ...opts })
  }
  function unregisterGlass(el: HTMLElement) {
    stage.glass = stage.glass.filter(g => g.el !== el)
  }
  return { stage, registerGlass, unregisterGlass }
}
