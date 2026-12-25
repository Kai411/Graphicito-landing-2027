import { stories } from '~/data/stories'
import { hex, mix, mix3, smooth, type Vec3 } from './math'
import { lines, pose, screenSizes, type Pose, type Shore, type ShoreOptions, type View } from './pose'

type Values = number[]
interface Track {
  el: HTMLElement
  at: (p: Pose) => Values
  css: (v: Values) => Record<string, string>
  /** How far each value may be off between two keyframes. */
  slack: Values
}

const NIGHT = hex('#070818')
const rgb = (c: Vec3, a = 1) => `rgb(${c.map(v => Math.round(v * 255)).join(' ')}${a < 1 ? ` / ${(a * 100).toFixed(1)}%` : ''})`
const n = (v: number, d = 1) => String(+v.toFixed(d))

/**
 * The hero and Work on touch screens. Nothing is drawn while scrolling: the light is a few CSS gradients,
 * and every move is a transform or an opacity. Where the browser has scroll-driven animations, the moves
 * are worked out once and handed to it, so scrolling runs no script at all. Others get the same values
 * from the scroll event.
 */
export class LiteShore implements Shore {
  near = 0
  sun = 0.5
  live = false
  private view: View = { W: 0, H: 0, phone: true }
  private length = 0
  private sizes: { w: number; h: number }[] = []
  private tracks: Track[] = []
  private driven = CSS.supports('animation-timeline: scroll()') && CSS.supports('animation-range: 0px 100px')
  private sheet = document.createElement('style')
  private pin: HTMLElement
  private screens: HTMLElement[]
  private mirrors: HTMLElement[]
  private lamps: HTMLElement[]
  private floors: HTMLElement[]
  private caps: HTMLElement[]
  private foot: HTMLElement
  private up: boolean | null = null

  constructor({ root }: ShoreOptions) {
    const $ = (s: string) => root.querySelector<HTMLElement>(s)!
    const $$ = (s: string) => [...root.querySelectorAll<HTMLElement>(s)]
    this.pin = $('.pin')
    this.screens = $$('.screen')
    this.mirrors = $$('.mirror')
    this.lamps = $$('.room-light')
    this.floors = $$('.floor')
    this.caps = $$('.cap')
    this.foot = $('.herofoot')
    document.head.append(this.sheet)

    const move = (v: Values) => ({ transform: `translate3d(0,${n(v[0]!)}px,0)` })
    const fade = (v: Values) => ({ opacity: n(v[0]!, 3) })
    const place = (v: Values) => ({ transform: `translate3d(${n(v[0]!)}px,${n(v[1]!)}px,0) scale(${n(v[2]!, 4)})` })
    const lamp = (i: number) => (p: Pose) => {
      // Each room covers the one before it, which goes out once it is hidden.
      const on = i === p.a ? 1 : i === p.b ? p.blend : 0
      return [on * p.turn]
    }
    const line = (p: Pose) => (p.hy - lines(this.view.phone).hero) * this.view.H
    this.tracks = [
      ...[$('.back'), $('.front')].map(el => ({ el, at: (p: Pose) => [line(p)], css: move, slack: [0.4] })),
      { el: $('.head'), at: p => [p.head], css: move, slack: [0.4] },
      { el: this.foot, at: p => [p.foot], css: fade, slack: [0.01] },
      { el: $('.workhead'), at: p => [p.rise], css: fade, slack: [0.01] },
      { el: $('.tone'), at: p => mix3(hex(stories[p.a]!.hue), hex(stories[p.b]!.hue), p.blend), css: v => ({ color: rgb(v as Vec3) }), slack: [0.02, 0.02, 0.02] },
      ...[...this.lamps, ...this.floors].map((el, j) => ({ el, at: lamp(j % stories.length), css: fade, slack: [0.01] })),
      ...this.screens.flatMap((el, i) => [
        { el, at: (p: Pose) => { const q = p.screens[i]!; return [q.mid - q.w / 2, p.hy * this.view.H - q.h + q.off + q.drop + 1, q.z] }, css: place, slack: [0.4, 0.4, 0.002] },
        { el: el.querySelector('img')!, at: (p: Pose) => [p.screens[i]!.lit], css: fade, slack: [0.01] },
      ]),
      ...this.mirrors.map((el, i) => ({
        el,
        at: (p: Pose) => { const q = p.screens[i]!; return [q.mid - q.w / 2, -q.off, q.z, q.lit] },
        css: (v: Values) => ({ ...place(v), opacity: n(v[3]!, 3) }),
        slack: [0.4, 0.4, 0.002, 0.01],
      })),
      ...this.caps.map((el, i) => ({ el, at: (p: Pose) => [p.caps[i]!.dy, p.caps[i]!.o], css: (v: Values) => ({ ...move(v), opacity: n(v[1]!, 3) }), slack: [0.4, 0.01] })),
    ]
  }

  measure(view: View, length: number) {
    if (view.W === this.view.W && view.H === this.view.H && length === this.length) return
    this.view = view
    this.length = length
    this.sizes = screenSizes(view)
    this.sizes.forEach((q, i) => {
      for (const el of [this.screens[i]!, this.mirrors[i]!]) Object.assign(el.style, { width: `${q.w}px`, height: `${q.h}px` })
    })
    this.paintRooms()
    if (this.driven) this.bake()
    this.up = null
    this.frame(scrollY / view.H)
  }

  frame(y: number) {
    const p = pose(y, this.view, this.sizes)
    if (!this.driven) for (const t of this.tracks) Object.assign(t.el.style, t.css(t.at(p)))
    // What can be reached by tap, keyboard or screen reader
    const up = y > 0.3
    const near = Math.round(p.f)
    if (up === this.up && near === this.near) return
    this.up = up
    this.near = near
    this.pin.classList.toggle('up', up)
    this.foot.inert = up
    this.caps.forEach((c, i) => { c.inert = !up || i !== near })
  }

  /** Turn the whole scroll into keyframes: sample it finely, then keep only the points that matter. */
  private bake() {
    const { H } = this.view
    const end = this.length / H - 1
    const count = Math.ceil(end / 0.02)
    const poses = Array.from({ length: count + 1 }, (_, i) => pose((end * i) / count, this.view, this.sizes))
    let css = ''
    this.tracks.forEach((t, j) => {
      const v = poses.map(t.at)
      const keep = [0]
      // Ramer-Douglas-Peucker: split where a straight line is furthest off
      const split = (a: number, b: number) => {
        let worst = 1
        let at = -1
        for (let i = a + 1; i < b; i++) {
          const miss = Math.max(...v[i]!.map((x, c) => Math.abs(x - mix(v[a]![c]!, v[b]![c]!, (i - a) / (b - a))) / t.slack[c]!))
          if (miss > worst) { worst = miss; at = i }
        }
        if (at > 0) { split(a, at); split(at, b) } else keep.push(b)
      }
      split(0, count)
      css += `@keyframes first-${j}{${keep.map(i => `${n((i / count) * 100, 3)}%{${Object.entries(t.css(v[i]!)).map(e => e.join(':')).join(';')}}`).join('')}}`
      const s = t.el.style
      s.animation = `first-${j} linear both`
      s.setProperty('animation-timeline', 'scroll(root block)')
      s.setProperty('animation-range', `0px ${n(end * H)}px`)
    })
    this.sheet.textContent = css
  }

  /** Each client's room: one soft lamp in their colour behind the screen, and its light on the floor. */
  private paintRooms() {
    const { W, H, phone } = this.view
    const EDGE = 2.6 // where the lamp has faded out, in radii
    const rx = Math.min(0.6 * H, 0.82 * W)
    const deep = (1 - lines(phone).work) * H
    stories.forEach((s, i) => {
      const [a, b] = [hex(s.hue), hex(s.mid)]
      const c = mix3(b, NIGHT, 0.5)
      const at = (e: number) => {
        const r = e * e
        return NIGHT.map((v, j) => {
          const g = c[j]! * Math.exp(-r * 1.05) + b[j]! ** 1.35 * 1.45 * Math.exp(-r * 2.1) + a[j]! ** 1.8 * 0.7 * Math.exp(-r * 5.5)
          return v + (1 - v) * (1 - Math.exp(-g * 1.15)) * (1 - smooth(0.8, 1, e / EDGE))
        }) as Vec3
      }
      const steps = Array.from({ length: 21 }, (_, j) => j / 20)
      const stops = (f: (c: Vec3) => Vec3) => steps.map(t => `${rgb(f(at(t * EDGE)))} ${n(t * 100)}%`).join(',')
      this.lamps[i]!.style.background = `radial-gradient(${n(rx * EDGE)}px ${n(0.265 * H * EDGE)}px at 50% calc(100% - ${n(0.25 * H)}px),${stops(v => v)})`
      const fall = steps.map(t => `${rgb(NIGHT, smooth(0, 1, t))} ${n(t * 0.85 * deep)}px`).join(',')
      this.floors[i]!.style.background = `linear-gradient(${fall}),radial-gradient(${n(rx * EDGE)}px ${n(0.294 * H * EDGE)}px at 50% ${n(0.278 * H)}px,${stops(v => mix3(NIGHT, v, 0.42))})`
    })
  }

  setScale() {} // nothing is drawn here

  destroy() {
    this.sheet.remove()
    for (const { el } of this.tracks) el.removeAttribute('style')
    for (const el of [this.foot, ...this.caps]) el.inert = false
    this.pin.classList.remove('up')
  }
}
