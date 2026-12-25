import { RISE, STEP, stories } from '~/data/stories'
import { clamp, mix, smooth } from './math'

const LAST = stories.length - 1

/** Touch screens and narrow windows: no hover, no WebGL light. night-2.css has the same query. */
export const LITE = '(max-width: 47.99rem), (hover: none) and (pointer: coarse)'

export interface View { W: number; H: number; phone: boolean }

/** Height of the horizon and how much it curves: as the hero shows it, and in Work. In screens. */
export const lines = (phone: boolean) => ({ hero: phone ? 0.52 : 0.615, work: phone ? 0.6 : 0.665, curve: phone ? 0.3 : 0.1 })

/** The size of each client's screen. */
export function screenSizes({ W, H, phone }: View) {
  const tall = (lines(phone).work - (phone ? 0.245 : 0.2)) * H
  const wide = W * (phone ? 0.8 : 0.5)
  return stories.map((p) => {
    const h = Math.min(tall * p.height, wide / p.ratio)
    return { w: h * p.ratio, h }
  })
}

/**
 * Where everything in the opening, the hero and Work stands after `y` screens of scroll. The desktop
 * draws from it every frame; phones turn it into scroll-driven animations once.
 */
export function pose(y: number, view: View, sizes: { w: number; h: number }[], intro = 1) {
  const { W, H, phone } = view
  const at = lines(phone)
  const rise = smooth(0.4, RISE, y)
  const raw = clamp((y - RISE) / STEP - 0.15, 0, LAST)
  const f = Math.floor(raw) + smooth(0.22, 0.78, raw % 1) // which client, with a rest on each
  const dawn = smooth(0, 0.62, intro)
  const hy = mix(mix(1.02, at.hero, 1 - (1 - dawn) ** 2), at.work, smooth(0.15, 1, y))
  const k = mix(at.curve, 0, smooth(0.2, 0.95, y))

  // The skyline: the current client at full size in the middle, the others behind it
  const gap = W * (phone ? 0.05 : 0.035)
  let x = 0
  const placed = sizes.map((q, i) => {
    const z = 1 - 0.46 * smooth(0, 1, Math.abs(i - f))
    const mid = x + (q.w * z) / 2
    x += q.w * z + gap
    return { ...q, z, mid }
  })
  const a = Math.floor(f)
  const b = Math.min(a + 1, LAST)
  const cx = W * 0.5 - mix(placed[a]!.mid, placed[b]!.mid, f - a)
  return {
    hy, k, rise, f, a, b,
    /** From the hero's light (0) to the client's room (1) */
    turn: smooth(0.45, 1, y),
    /** From client a's colours (0) to client b's (1) */
    blend: smooth(0.2, 0.8, f - a),
    head: ((1 - smooth(0.7, 1, intro)) * 0.62 + smooth(0, 0.75, y) * 0.62) * H,
    foot: smooth(0.86, 1, intro) * (1 - smooth(0.05, 0.4, y)),
    screens: placed.map((q, i) => {
      const away = Math.abs(i - f)
      const mid = q.mid + cx
      return {
        w: q.w, h: q.h, z: q.z, mid,
        /** How far it is still behind the horizon, and how far the curve drops under it */
        off: (1 - smooth(0.35 + 0.09 * away, RISE - 0.12 + 0.05 * Math.min(away, 2), y)) * q.h * 1.15,
        drop: k * ((mid - W / 2) / H) ** 2 * H,
        lit: 1 - 0.7 * smooth(0.15, 0.9, away),
      }
    }),
    caps: stories.map((_, i) => {
      const away = Math.abs(i - f)
      return { o: away >= 0.42 ? 0 : (1 - smooth(0.1, 0.42, away)) * smooth(0.85, RISE, y), dy: (i - f) * 40 }
    }),
  }
}
export type Pose = ReturnType<typeof pose>

/** What the engine needs from either way of moving the hero and Work. */
export interface Shore {
  /** The client nearest the middle. */
  near: number
  /** Where the light is, 0 to 1 across the view. */
  sun: number
  /** Whether it needs a frame all the time, or moves with the scroll by itself. */
  live: boolean
  measure(view: View, length: number): void
  frame(y: number, dt: number, time: number): void
  /** Only where there is a mouse. */
  moveCursor?(dt: number): void
  /** Lower the drawing resolution. `last` when there is no lower step. */
  setScale(scale: number, last: boolean): void
  destroy(): void
}
export interface ShoreOptions { root: HTMLElement; calm: boolean; seen: boolean; onIntroEnd: () => void }
