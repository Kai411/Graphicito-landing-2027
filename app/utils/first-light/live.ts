import { stories } from '~/data/stories'
import { Horizon } from './horizon'
import { ease, hex, mix, mix3, smooth } from './math'
import { pose, screenSizes, type Shore, type ShoreOptions, type View } from './pose'

const INTRO = 3.4 // seconds, the count and the first light

/**
 * The hero and Work on a computer, and everything there that follows the mouse: the light and its trails,
 * the cursor and the lit row in Services. Touch screens never load this file.
 */
export class LiveShore implements Shore {
  near = 0
  sun = 0.72
  live = true
  private root: HTMLElement
  private el
  private horizon: Horizon
  private stop = new AbortController()
  private view: View = { W: 0, H: 0, phone: false }
  private sizes: { w: number; h: number }[] = []
  private length = 0
  private rest: boolean // no drifting light and no trails
  private drawn = ''
  private acc = 0
  private intro: number
  private sunTo = 0.72
  private lift = 0.5
  private ptr: { x: number; y: number } | null = null
  private idle = 0
  private mode = ''
  private looked = 0
  private cur: { x: number; y: number } | null = null
  private key = ''
  private tone = ''
  private aim = 0.6 // where the cursor's lit rim points, in radians from the top
  private y = 0
  private clip = ''
  private shots: (ImageBitmap | undefined)[] = []
  private rowAt = -1

  constructor(private o: ShoreOptions) {
    const root = this.root = o.root
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!
    const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)]
    this.el = {
      nav: $('.bar'), above: $('.above'), head: $('.head'), foot: $('.herofoot'), count: $('.count'),
      workhead: $('.workhead'), screens: $$('.screen'), caps: $$('.cap'), beam: $('.beam'), rows: $$('.row'), cursor: $('.cur'), lit: $('.cur .lit'),
    }
    this.rest = o.calm
    this.intro = o.seen || o.calm ? 1 : 0
    this.horizon = new Horizon($<HTMLCanvasElement>('.light'))

    const on = { passive: true, signal: this.stop.signal } as const
    this.el.screens.forEach((s, i) => { const im = s.querySelector('img')!; im.addEventListener('load', () => this.prepare(im, i), on) })
    root.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return
      root.classList.toggle('lamp', !o.calm)
      this.ptr = { x: e.clientX, y: e.clientY }
      this.idle = 0
      if (e.target instanceof Element) this.look(e.target)
    }, on)
    root.addEventListener('pointerleave', () => root.classList.remove('lamp'), on)
    this.el.rows.forEach((r, i) => r.addEventListener('pointerenter', () => this.setRow(i), on))
    if (this.intro === 1) o.onIntroEnd()
  }

  measure(view: View, length: number) {
    this.length = length
    if (view.W === this.view.W && view.H === this.view.H) return
    this.view = view
    this.sizes = screenSizes(view)
    this.horizon.size(view.W, view.H)
    this.key = this.drawn = ''
    const r = Math.max(this.rowAt, 0)
    this.rowAt = -1
    this.setRow(r)
  }

  setScale(scale: number, last: boolean) {
    this.horizon.scale = scale
    this.horizon.size(this.view.W, this.view.H)
    this.rest ||= last
    this.key = this.drawn = ''
  }

  destroy() {
    this.stop.abort()
    this.horizon.free()
    this.root.classList.remove('lamp')
    const { nav, above, head, foot, count, workhead, screens, caps } = this.el
    for (const el of [nav, above, head, foot, count, workhead, ...screens, ...caps]) el.removeAttribute('style')
  }

  frame(y: number, dt: number, time: number) {
    this.moveCursor(dt)
    const { W, H } = this.view
    const { horizon, rest } = this
    if (this.intro < 1) {
      // Scrolling is a request to see the page, so it hurries the opening along.
      this.intro = Math.min(1, this.intro + (dt / INTRO) * (y > 0.02 ? 4 : 1))
      if (this.intro === 1) this.o.onIntroEnd()
    }
    this.idle += dt

    // Until someone moves, a slow visitor made of nothing drifts across the light.
    const q = time * 0.55
    const gone = Math.max(0, y - (this.length / H - 1)) // how far the pinned view has scrolled away
    const sliding = gone > 0 && y !== this.y
    this.y = y
    const ghost = !rest && !gone && (!this.ptr || this.idle > 9) ? { x: W * (0.5 + 0.33 * Math.sin(q)), y: H * (0.86 + 0.07 * Math.sin(q * 2.3)) } : null
    // The pointer as the pinned view sees it. Below that view it is over the next section and lights nothing here.
    const p = this.ptr && { x: this.ptr.x, y: this.ptr.y + gone * H }
    const P = ghost || (p && p.y <= H ? p : null)
    if (P) this.sunTo = P.x / W
    this.sun += (this.sunTo - this.sun) * ease(dt, 3.2)
    this.lift += ((P && !ghost ? 1 - P.y / H : 0.5) - this.lift) * 0.05

    // The light's own simulation always runs at 60 steps a second.
    this.acc += dt
    const steps = Math.min(3, Math.floor(this.acc * 60))
    this.acc = Math.min(this.acc - steps / 60, 0.05)
    if (y >= this.length / H) return
    this.place(y)
    // Nor does the view leave a trail by sliding away under a pointer that stands still.
    if (!P || sliding) horizon.leave()
    else if (!rest && this.intro > 0.6) horizon.touch(P.x / W, P.y / H, ghost ? 0.55 : 1)
    if (!rest) for (let i = 0; i < steps; i++) horizon.step()
    const now = rest ? JSON.stringify(horizon.v, (_, n) => typeof n === 'number' ? +n.toFixed(3) : n) + this.key : ''
    if (!rest || now !== this.drawn) horizon.render() // at rest, draw only what changed
    this.drawn = now
  }

  private place(y: number) {
    const { above, head, foot, count, workhead, screens, caps, nav } = this.el
    const { view, horizon, intro } = this
    const { W, H } = view
    const v = horizon.v
    const p = pose(y, view, this.sizes, intro)
    const { hy, k, rise, turn } = p
    const show = (el: HTMLElement, o: number) => { el.style.opacity = String(o); el.style.visibility = o < 0.01 ? 'hidden' : 'visible' }

    // Cut what stands behind the horizon along its curve. A clip path, not a mask: Safari repaints a mask at
    // full resolution each time it changes. At rest nothing touches the line, so nothing is cut.
    const line = hy * H
    const r = k > 0.0005 ? H / (2 * k) : 0
    const edge = r ? line + r - Math.sqrt(r * r - (W / 2) ** 2) : line // where the curve meets the sides
    const clip = intro === 1 && y < 0.01 ? 'none' : `path("M0 0H${W}V${edge.toFixed(1)}${r ? `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 0 0 ${edge.toFixed(1)}` : 'H0'}Z")`
    if (clip !== this.clip) above.style.clipPath = this.clip = clip

    head.style.transform = `translate3d(0,${p.head.toFixed(1)}px,0)`
    show(foot, p.foot)
    nav.style.opacity = String(smooth(0.8, 1, intro))
    if (intro < 0.8) {
      count.style.transform = `translate3d(0,${((hy + smooth(0.62, 0.76, intro) * 0.4) * H).toFixed(1)}px,0) translateY(-100%)`
      count.textContent = String(Math.round(100 * smooth(0.02, 0.6, intro)))
    }
    count.style.visibility = intro < 0.8 ? 'visible' : 'hidden'
    show(workhead, rise)
    p.screens.forEach((q, i) => {
      const s = screens[i]!.style
      s.width = `${q.w}px`
      s.height = `${q.h}px`
      s.transform = `translate3d(${(q.mid - q.w / 2).toFixed(1)}px,${(line - q.h + q.off + q.drop + 3).toFixed(1)}px,0) scale(${q.z.toFixed(4)})`
      s.setProperty('--lit', q.lit.toFixed(3))
      s.visibility = rise < 0.01 ? 'hidden' : 'visible'
    })
    p.caps.forEach((c, i) => {
      show(caps[i]!, c.o)
      caps[i]!.style.transform = `translate3d(0,${c.dy.toFixed(1)}px,0)`
    })
    this.near = Math.round(p.f)

    // Light: aqua and ultramarine at first, then each client's own colours behind their screen
    const tone = (key: 'hue' | 'mid') => mix3(hex(stories[p.a]![key]), hex(stories[p.b]![key]), p.blend)
    v.a = mix3(hex('#7CF2E0'), tone('hue'), turn)
    v.b = mix3(hex('#2F80F0'), tone('mid'), turn)
    v.c = mix3(hex('#2A1FC2'), mix3(tone('mid'), hex('#070818'), 0.5), turn)
    v.w = turn
    const rgb = `rgb(${tone('hue').map(c => Math.round(c * 255)).join(',')})`
    if (rgb !== this.tone) workhead.style.setProperty('--tone', this.tone = rgb)
    const out = this.length / H - 1
    v.down = smooth(out - 0.3, out + 0.05, y)
    v.hy = hy
    v.k = k
    v.sx = mix(this.sun, 0.5 + (this.sun - 0.5) * 0.3, turn)
    v.p = 0.06 + 0.94 * smooth(0.05, 0.75, intro)
    v.high = 0.9 + 0.3 * this.lift

    // What the floor reflects
    const key = [p.f.toFixed(3), rise.toFixed(3), hy.toFixed(4), this.shots.filter(Boolean).length, W, H].join()
    if (key === this.key) return
    this.key = key
    const g = horizon.mx
    g.setTransform(horizon.ms, 0, 0, horizon.ms, 0, 0)
    g.clearRect(0, 0, W, H)
    if (rise > 0.005) p.screens.forEach((q, i) => {
      const im = this.shots[i]
      const w = q.w * q.z
      const full = q.h * q.z
      const x = q.mid - w / 2
      const top = line - full + q.off
      const h = Math.min(full, line - top) // the part above the line
      if (x > W || x + w < 0 || h <= 0 || !im) return
      g.globalAlpha = 1
      g.fillStyle = '#04050D'
      g.fillRect(x, top, w, h)
      g.globalAlpha = q.lit
      g.drawImage(im, 0, 0, im.width, im.height * (h / full), x, top, w, h)
    })
    g.globalAlpha = 1
    horizon.dirty = true
  }

  /** Decode a client's screen ahead of time and keep a small copy for its reflection, so neither holds up the scroll. */
  private async prepare(im: HTMLImageElement, i: number) {
    try {
      await im.decode()
      const w = im.naturalWidth
      this.shots[i] = await createImageBitmap(im, 0, 0, w, Math.min(im.naturalHeight, Math.round(w / stories[i]!.ratio)), { resizeWidth: 360, resizeQuality: 'medium' })
      this.key = ''
    } catch {} // no reflection for this one
  }

  /* Services: a line of light under the row that is pointed at. */
  private setRow(i: number) {
    if (this.rowAt === i) return
    this.rowAt = i
    const { rows, beam } = this.el
    const r = rows[i]!
    rows.forEach((x, j) => x.classList.toggle('on', i === j))
    beam.style.transform = `translate3d(0,${r.offsetTop + r.offsetHeight}px,0)`
  }

  /** Say what a click on this element does. */
  private look(target: Element | null) {
    const t = target?.closest<HTMLElement>('[data-cur],a,button')
    const m = t ? t.dataset.cur || 'link' : ''
    if (m !== this.mode) this.el.cursor.dataset.mode = this.mode = m
  }

  moveCursor(dt: number) {
    const p = this.ptr
    if (!p) return
    // The page also moves under a still pointer, so look again at what is there a few times a second.
    if ((this.looked += dt) > 0.12) { this.looked = 0; this.look(document.elementFromPoint(p.x, p.y)) }
    const e = ease(dt, 24)
    // The rim turns its light towards where the pointer is going, and stays there when it stops.
    const dx = this.cur ? p.x - this.cur.x : 0
    const dy = this.cur ? p.y - this.cur.y : 0
    const turn = Math.atan2(dx, -dy) - this.aim
    this.aim += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease(dt, 7) * Math.min(Math.hypot(dx, dy) / 24, 1)
    this.el.lit.style.transform = `rotate(${this.aim.toFixed(3)}rad)`
    this.cur = this.cur ? { x: mix(this.cur.x, p.x, e), y: mix(this.cur.y, p.y, e) } : { ...p }
    this.el.cursor.style.transform = `translate3d(${this.cur.x.toFixed(1)}px,${this.cur.y.toFixed(1)}px,0)`
  }
}
