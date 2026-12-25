import { nextTick } from 'vue'
import { RISE, STEP, stories } from '~/data/stories'
import { Horizon } from './horizon'
import { clamp, ease, hex, mix, mix3, smooth } from './math'
import { Planet, TIMES } from './planet'
import { SERVERS } from './servers'

const OUT = 'cubic-bezier(.16,1,.3,1)'
const MOVE = 'cubic-bezier(.65,0,.15,1)'
const INK = '#EAF4F6'
const NIGHT = '#070818'
const INTRO = 3.4 // seconds, the count and the first light
/** Drawing resolution, step by step, for devices that can't keep up. On the last one the light also rests. */
const SCALES = [1, 0.6, 0.35, 0.25]
const SLOW = 36 // average ms a frame. A phone in Low Power Mode runs at 33 and should keep its quality
const LAST = stories.length - 1

interface Rect { x: number; y: number; w: number; h: number }
type Step = 'waiting' | 'running' | 'done' | 'hurt'

export interface FirstLightOptions {
  root: HTMLElement
  /** GSAP's ticker, so each frame draws after Lenis has moved the page. */
  ticker: { add: (f: () => void) => void; remove: (f: () => void) => void }
  /** Skip the opening: already seen, or the page starts further down. */
  seen: boolean
  onIntroEnd: () => void
  /** Show story i, or close it with -1. */
  setOpen: (i: number) => void
}

/**
 * Everything that moves on /night-2. The components render plain HTML and this places it: one horizon is
 * shared by the opening, the hero and Work, and whatever comes or goes does it through that line.
 */
export class FirstLight {
  private root: HTMLElement
  private calm = matchMedia('(prefers-reduced-motion: reduce)')
  private fine = matchMedia('(hover: hover) and (pointer: fine)')
  private narrow = matchMedia('(max-width: 47.99rem)')
  private el
  private horizon: Horizon
  private planet: Planet | null = null
  private ro: ResizeObserver
  private stop = new AbortController()

  // The view, and where the sections are, in pixels. Measured on resize, never while drawing.
  private W = 0
  private H = 0
  private phone = false
  private shoreH = 0
  private infraTop = 0
  private infraH = 0

  private t0 = performance.now()
  private then = this.t0
  private acc = 0
  private pace = 16 // average ms between frames
  private level = 0
  private drawn = ''
  private intro = 0
  private y = 0
  private rush = 0
  private sun = 0.72
  private sunTo = 0.72
  private tilt: number | null = null
  private lift = 0.5
  private ptr: { x: number; y: number } | null = null
  private used = false
  private idle = 0
  private mode = ''
  private looked = 0
  private cur: { x: number; y: number } | null = null
  private key = ''
  private tone = ''
  private clip = ''
  private odd = false
  private shots: (ImageBitmap | undefined)[] = []
  private near = 0
  private rowAt = -1
  private fit = ''
  private said = ''
  private againOff: boolean | null = null

  private open = -1
  private moving = false
  private back: HTMLElement | null = null

  constructor(private o: FirstLightOptions) {
    const root = this.root = o.root
    const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!
    const $$ = <T extends HTMLElement = HTMLElement>(s: string) => [...root.querySelectorAll<T>(s)]
    this.el = {
      nav: $('.bar'), shore: $('.shore'), pin: $('.pin'), above: $('.above'), head: $('.head'), foot: $('.herofoot'), count: $('.count'),
      workhead: $('.workhead'), screens: $$('.screen'), caps: $$('.cap'), names: $$('.cap .name'),
      beam: $('.beam'), rows: $$('.row'),
      infra: $('.infra'), sky: $('.sky'), run: $('.run'), spots: $$('.spot'), tell: $('.tell'), again: $('.again'),
      steps: $$('.step').map(s => ({ s, det: s.querySelector<HTMLElement>('.det')!, bar: s.querySelector('i')!, done: s.querySelector('.det')!.textContent! })),
      cursor: $('.cur'),
    }
    this.el.screens.forEach((s, i) => { const im = s.querySelector('img')!; im.addEventListener('load', () => this.prepare(im, i), { signal: this.stop.signal }) })
    this.horizon = new Horizon($<HTMLCanvasElement>('.light'))
    if (o.seen || this.calm.matches) this.intro = 1
    root.classList.add('live')

    this.ro = new ResizeObserver(this.measure)
    this.ro.observe(this.el.pin)
    this.ro.observe(root)
    this.measure()
    this.listen()
    o.ticker.add(this.tick)
    if (this.intro === 1) o.onIntroEnd()
  }

  destroy() {
    this.o.ticker.remove(this.tick)
    this.ro.disconnect()
    this.stop.abort()
    this.horizon.free()
    this.planet?.free()
  }

  private listen() {
    const { root, horizon } = this
    const on = { passive: true, signal: this.stop.signal } as const
    const move = (x: number, y: number, target?: EventTarget | null) => {
      this.ptr = { x, y }
      this.used = true
      this.idle = 0
      if (target instanceof Element) this.look(target)
    }
    root.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return
      root.classList.toggle('lamp', this.fine.matches && !this.calm.matches)
      move(e.clientX, e.clientY, e.target)
    }, on)
    root.addEventListener('pointerleave', () => root.classList.remove('lamp'), on)
    root.addEventListener('touchstart', (e) => { horizon.last = null; move(e.touches[0]!.clientX, e.touches[0]!.clientY) }, on)
    root.addEventListener('touchmove', e => move(e.touches[0]!.clientX, e.touches[0]!.clientY), on)
    window.addEventListener('deviceorientation', (e: DeviceOrientationEvent) => { if (e.gamma != null && !this.fine.matches) this.tilt = clamp(0.5 + e.gamma / 60, 0.08, 0.92) }, on)
    this.el.rows.forEach((r, i) => r.addEventListener('pointerenter', () => this.setRow(i), on))
  }

  /** Say what a click on this element does. */
  private look(target: Element | null) {
    const t = target?.closest<HTMLElement>('[data-cur],a,button')
    this.setMode(t ? t.dataset.cur || 'link' : '')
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

  private setMode(m: string) {
    if (m !== this.mode) this.el.cursor.dataset.mode = this.mode = m
  }

  private measure = () => {
    const { pin, shore, infra } = this.el
    const W = pin.clientWidth
    const H = pin.clientHeight
    if (W !== this.W || H !== this.H) {
      this.W = W
      this.H = H
      this.drawn = ''
      this.phone = this.narrow.matches
      this.horizon.size(W, H)
      this.key = ''
      const r = Math.max(this.rowAt, 0)
      this.rowAt = -1
      this.setRow(r)
    }
    this.shoreH = shore.offsetHeight
    this.infraTop = infra.getBoundingClientRect().top + scrollY
    this.infraH = infra.offsetHeight
    this.fitPlanet()
  }

  private tick = () => {
    const t = performance.now()
    if (document.hidden) { this.then = t; return }
    this.frame(t)
  }

  private frame(t: number) {
    const gap = t - this.then
    const dt = Math.min(gap / 1000, 0.05)
    this.then = t
    this.keepPace(gap)
    // On a phone nobody is touching, the light only drifts: half the frames are enough, and save heat.
    this.odd = !this.odd
    const still = !this.fine.matches && this.intro === 1 && this.idle > 1 && scrollY / this.H === this.y
    const skip = still && this.odd
    this.moveCursor(dt)
    if (this.open >= 0 && !this.moving) return // the story covers everything
    const { W, H, horizon } = this
    const time = (t - this.t0) / 1000
    const y = Math.max(scrollY, 0) / H
    const calm = this.calm.matches
    const rest = calm || this.level === SCALES.length - 1 // no drifting light and no trails
    if (this.intro < 1) {
      // Scrolling is a request to see the page, so it hurries the opening along.
      this.intro = Math.min(1, this.intro + (dt / INTRO) * (y > 0.02 ? 4 : 1))
      if (this.intro === 1) this.o.onIntroEnd()
    }
    this.idle += dt

    // Until someone moves, a slow visitor made of nothing drifts across the light.
    const q = time * 0.55
    const ghost = !rest && (!this.used || this.idle > 9) ? { x: W * (0.5 + 0.33 * Math.sin(q)), y: H * (0.86 + 0.07 * Math.sin(q * 2.3)) } : null
    const P = ghost || this.ptr
    if (this.tilt != null && !this.fine.matches && this.idle > 1.5) this.sunTo = this.tilt
    else if (P) this.sunTo = P.x / W
    this.sun += (this.sunTo - this.sun) * ease(dt, 3.2)
    this.lift += ((P && !ghost ? 1 - P.y / H : 0.5) - this.lift) * 0.05

    const v = y - this.y
    const past = y > this.shoreH / H - 0.95
    if (Math.abs(v) > 0.0005) {
      this.el.nav.classList.toggle('away', past && v > 0)
      this.el.nav.classList.toggle('over', past)
    }
    this.y = y
    this.rush = Math.max(this.rush * Math.exp(-dt * 2.5), Math.min(Math.abs(v) * 14, 1))

    // The light's own simulation always runs at 60 steps a second.
    this.acc += dt
    const steps = skip ? 0 : Math.min(3, Math.floor(this.acc * 60))
    this.acc = Math.min(this.acc - steps / 60, 0.05)
    if (y < this.shoreH / H) {
      this.shore(y)
      if (P && !rest && this.intro > 0.6) horizon.touch(P.x / W, P.y / H, ghost ? 0.55 : 1)
      if (!rest) for (let i = 0; i < steps; i++) horizon.step()
      const now = rest ? JSON.stringify(horizon.v, (_, n) => typeof n === 'number' ? +n.toFixed(3) : n) + this.key : ''
      if (!skip && (!rest || now !== this.drawn)) horizon.render() // at rest, draw only what changed
      if (!skip) this.drawn = now
    }
    this.deploy(y, dt, calm, time)
    if (!this.fine.matches) this.nearRow()
  }

  /** Lower the drawing resolution a step when frames keep coming late. */
  private keepPace(gap: number) {
    this.pace = mix(this.pace, Math.min(gap, 200), 0.12)
    if (this.pace < SLOW || this.level === SCALES.length - 1) return
    this.pace = 16
    this.level++
    this.horizon.scale = SCALES[this.level]!
    this.horizon.size(this.W, this.H)
    this.key = this.drawn = this.fit = ''
    this.fitPlanet()
  }

  /** The opening, the hero and Work. y is the scroll in screens. */
  private shore(y: number) {
    const { above, head, foot, count, workhead, screens, caps, nav } = this.el
    const { W, H, phone, horizon, intro } = this
    const v = horizon.v
    const show = (el: HTMLElement, o: number) => { el.style.opacity = String(o); el.style.visibility = o < 0.01 ? 'hidden' : 'visible' }

    // Where the horizon is, and how much it curves
    const sink = smooth(0, 0.75, y)
    const rise = smooth(0.4, RISE, y)
    const raw = clamp((y - RISE) / STEP - 0.15, 0, LAST)
    const f = Math.floor(raw) + smooth(0.22, 0.78, raw % 1) // which client, with a rest on each
    const dawn = smooth(0, 0.62, intro)
    const hyWork = phone ? 0.6 : 0.665
    const hy = mix(mix(1.02, phone ? 0.52 : 0.615, 1 - (1 - dawn) ** 2), hyWork, smooth(0.15, 1, y))
    const k = mix(phone ? 0.3 : 0.1, 0, smooth(0.2, 0.95, y))
    // Cut what stands behind the horizon along its curve. A clip path, not a mask: Safari repaints a mask at
    // full resolution each time it changes. At rest nothing touches the line, so nothing is cut.
    const line = hy * H
    const r = k > 0.0005 ? H / (2 * k) : 0
    const edge = r ? line + r - Math.sqrt(r * r - (W / 2) ** 2) : line // where the curve meets the sides
    const clip = intro === 1 && y < 0.01 ? 'none' : `path("M0 0H${W}V${edge.toFixed(1)}${r ? `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 0 0 ${edge.toFixed(1)}` : 'H0'}Z")`
    if (clip !== this.clip) above.style.clipPath = this.clip = clip

    // Words
    head.style.transform = `translate3d(0,${(((1 - smooth(0.7, 1, intro)) * 0.62 + sink * 0.62) * H).toFixed(1)}px,0)`
    show(foot, smooth(0.86, 1, intro) * (1 - smooth(0.05, 0.4, y)))
    nav.style.opacity = String(smooth(0.8, 1, intro))
    if (intro < 0.8) {
      count.style.transform = `translate3d(0,${((hy + smooth(0.62, 0.76, intro) * 0.4) * H).toFixed(1)}px,0) translateY(-100%)`
      count.textContent = String(Math.round(100 * smooth(0.02, 0.6, intro)))
    }
    count.style.visibility = intro < 0.8 ? 'visible' : 'hidden'
    show(workhead, rise)

    // The skyline of screens: the current client at full size in the middle, the others behind it
    const tall = (hyWork - (phone ? 0.245 : 0.2)) * H
    const wide = W * (phone ? 0.8 : 0.5)
    const gap = W * (phone ? 0.05 : 0.035)
    const size = stories.map((p, i) => {
      const h = Math.min(tall * p.height, wide / p.ratio)
      return { w: h * p.ratio, h, z: 1 - 0.46 * smooth(0, 1, Math.abs(i - f)) }
    })
    let x = 0
    const mid = size.map((q) => { const m = x + (q.w * q.z) / 2; x += q.w * q.z + gap; return m })
    const a = Math.floor(f)
    const b = Math.min(a + 1, LAST)
    const cx = W * 0.5 - mix(mid[a]!, mid[b]!, f - a)
    const place = size.map((q, i) => {
      const away = Math.abs(i - f)
      const off = (1 - smooth(0.35 + 0.09 * away, RISE - 0.12 + 0.05 * Math.min(away, 2), y)) * q.h * 1.15
      const X = mid[i]! + cx
      const drop = k * ((X - W / 2) / H) ** 2 * H
      const lit = 1 - 0.7 * smooth(0.15, 0.9, away)
      const s = screens[i]!.style
      s.width = `${q.w}px`
      s.height = `${q.h}px`
      s.transform = `translate3d(${(X - q.w / 2).toFixed(1)}px,${(hy * H - q.h + off + drop + 3).toFixed(1)}px,0) scale(${q.z.toFixed(4)})`
      s.setProperty('--lit', lit.toFixed(3))
      s.visibility = rise < 0.01 ? 'hidden' : 'visible'
      return { x: X - (q.w * q.z) / 2, y: hy * H - q.h * q.z + off, w: q.w * q.z, h: q.h * q.z, lit }
    })
    caps.forEach((c, i) => {
      const away = Math.abs(i - f)
      show(c, away >= 0.42 ? 0 : (1 - smooth(0.1, 0.42, away)) * smooth(0.85, RISE, y))
      c.style.transform = `translate3d(0,${((i - f) * 40).toFixed(1)}px,0)`
    })
    this.near = Math.round(f)

    // Light: aqua and ultramarine at first, then each client's own colours behind their screen
    const tone = (key: 'hue' | 'mid' | 'deep') => mix3(hex(stories[a]![key]), hex(stories[b]![key]), smooth(0.2, 0.8, f - a))
    const turn = smooth(0.45, 1, y)
    v.a = mix3(hex('#7CF2E0'), tone('hue'), turn)
    v.b = mix3(hex('#2F80F0'), tone('mid'), turn)
    v.c = mix3(hex('#2A1FC2'), mix3(tone('mid'), hex(NIGHT), 0.5), turn)
    v.w = turn
    const rgb = `rgb(${tone('hue').map(c => Math.round(c * 255)).join(',')})`
    if (rgb !== this.tone) workhead.style.setProperty('--tone', this.tone = rgb)
    const out = this.shoreH / H - 1
    v.down = smooth(out - 0.3, out + 0.05, y)
    v.hy = hy
    v.k = k
    v.sx = mix(this.sun, 0.5 + (this.sun - 0.5) * 0.3, turn)
    v.p = 0.06 + 0.94 * smooth(0.05, 0.75, intro)
    v.high = 0.9 + 0.3 * this.lift

    // What the floor reflects
    const key = [f.toFixed(3), rise.toFixed(3), hy.toFixed(4), this.shots.filter(Boolean).length, W, H].join()
    if (key === this.key) return
    this.key = key
    const g = horizon.mx
    g.setTransform(horizon.ms, 0, 0, horizon.ms, 0, 0)
    g.clearRect(0, 0, W, H)
    if (rise > 0.005) place.forEach((q, i) => {
      const im = this.shots[i]
      if (q.x > W || q.x + q.w < 0 || !im) return
      const h = Math.min(q.h, hy * H - q.y) // the part above the line
      if (h <= 0) return
      g.globalAlpha = 1
      g.fillStyle = '#04050D'
      g.fillRect(q.x, q.y, q.w, h)
      g.globalAlpha = q.lit
      g.drawImage(im, 0, 0, im.width, im.height * (h / q.h), q.x, q.y, q.w, h)
    })
    g.globalAlpha = 1
    horizon.dirty = true
  }

  /* Services: a line of light under one row, the one pointed at or nearest the middle of a phone. */
  private setRow(i: number) {
    if (this.rowAt === i) return
    this.rowAt = i
    const { rows, beam } = this.el
    const r = rows[i]!
    rows.forEach((x, j) => x.classList.toggle('on', i === j))
    beam.style.transform = `translate3d(0,${r.offsetTop + r.offsetHeight}px,0)`
  }

  private nearRow() {
    const list = this.el.rows[0]!.parentElement!.getBoundingClientRect()
    if (list.bottom < 0 || list.top > this.H) return
    const at = clamp((this.H * 0.52 - list.top) / list.height, 0, 0.999)
    this.setRow(Math.floor(at * this.el.rows.length))
  }

  /* Infrastructure: the planet turns to face you, a deploy crosses it, and then you may break it. */
  private fitPlanet() {
    if (!this.planet) return
    this.planet.scale = SCALES[this.level]!
    const { sky, run, steps } = this.el
    const { W, infraH: h, phone } = this
    const r = phone ? W * 0.54 : Math.min(W * 0.4, h * 0.51)
    const cx = phone ? W * 0.5 : W * 0.71
    const cy = phone ? sky.offsetTop + sky.offsetHeight * 0.52 : h - r * 0.45
    const fit = [W, h, cx, cy].join()
    if (fit !== this.fit) this.planet.size(W, h, cx, cy, r, phone ? 9 : -9, phone ? 1 : r * 0.62) // resizing clears the canvas
    this.fit = fit
    this.planet.from = phone
      ? { x: W * 0.1, y: run.offsetTop + 40 }
      : { x: run.offsetWidth - parseFloat(getComputedStyle(run).paddingRight), y: steps[0]!.s.offsetTop + run.offsetTop + 40 }
  }

  private say(t: string) {
    if (this.said !== t) this.el.tell.textContent = this.said = t
  }

  /** Run the example deploy from the start. */
  replay(force = false) {
    if (!this.planet || (!force && this.planet.clk <= TIMES.end)) return
    this.planet.start()
    this.say('Deploying.')
    this.el.spots.forEach(b => b.removeAttribute('data-down'))
  }

  /** Take a server down for a few seconds. */
  cut(i: number) {
    const p = this.planet
    if (!p || p.clk < TIMES.health + 0.6 || p.down[i]) return
    if (SERVERS.filter((_, j) => p.up(j)).length <= 2) return this.say('Two servers left. Give the others a moment to come back.')
    p.setDown(i, performance.now() + 6500)
    this.el.spots[i]!.setAttribute('data-down', '')
    this.say(`${SERVERS[i]!.name} is down. Traffic moves to ${SERVERS[p.standIn(i)]!.name}.`)
  }

  private deploy(y: number, dt: number, calm: boolean, time: number) {
    const { steps, spots, again } = this.el
    const { H } = this
    const top = this.infraTop / H
    if (y < top - 2 || y > top + this.infraH / H) return
    if (!this.planet) {
      const c = this.el.infra.querySelectorAll('canvas')
      this.planet = new Planet(c[0]!, c[1]!, spots)
      this.fitPlanet()
    }
    if (y < top - 1) return
    const p = this.planet
    const sight = (p.cy - p.rad * 0.35) / H + top // where the planet's upper half is
    if (p.clk < 0 && y + 0.62 > sight) this.replay(true)
    const now = performance.now()
    p.down.forEach((until, i) => {
      if (!until || now <= until) return
      p.setDown(i, 0)
      spots[i]!.removeAttribute('data-down')
      this.say(`${SERVERS[i]!.name} is back.${p.down.some(Boolean) ? '' : ' All checks passing.'}`)
    })
    p.draw(dt, time, smooth(top - 0.9, sight - 0.45, y), (this.sun - 0.5) * 2, calm)

    const c = p.clk
    const at = [TIMES.push, TIMES.ci, TIMES.infra, TIMES.deploy, TIMES.health, TIMES.end]
    const bad = p.down.filter(Boolean).length
    steps.forEach(({ s, det, bar, done }, i) => {
      const q = clamp((c - at[i]!) / (at[i + 1]! - at[i]!))
      const st: Step = i === 4 && bad ? 'hurt' : q >= 1 ? 'done' : q > 0 ? 'running' : 'waiting'
      let text: string = st
      if (st === 'hurt') text = `${SERVERS.length - bad} of ${SERVERS.length} up, rerouting`
      else if (st === 'done') text = done
      else if (st === 'running' && i === 3) text = `rolling ${Math.min(3, 1 + Math.floor((c - TIMES.deploy) / 0.85))}/3`
      if (det.textContent !== text) det.textContent = text
      if (s.dataset.s !== st) s.dataset.s = st
      bar.style.setProperty('--q', q.toFixed(3))
    })
    const off = c < TIMES.end
    if (off !== this.againOff) again.toggleAttribute('data-off', this.againOff = off)
    if (!off && this.said === 'Deploying.') this.say(`It’s live. Now take a server down: ${this.fine.matches ? 'click' : 'tap'} any light.`)
  }

  private moveCursor(dt: number) {
    const p = this.ptr
    if (!p || !this.fine.matches) return
    // The page also moves under a still pointer, so look again at what is there a few times a second.
    if ((this.looked += dt) > 0.12 && this.root.classList.contains('lamp')) { this.looked = 0; this.look(document.elementFromPoint(p.x, p.y)) }
    const e = ease(dt, 24)
    this.cur = this.cur ? { x: mix(this.cur.x, p.x, e), y: mix(this.cur.y, p.y, e) } : { ...p }
    this.el.cursor.style.transform = `translate3d(${this.cur.x.toFixed(1)}px,${this.cur.y.toFixed(1)}px,0)`
  }

  /* Work to story: the screen and the name are the same two things on both pages, and they travel. */
  private $(s: string) { return this.root.querySelector<HTMLElement>(s)! }
  private late() { return [...this.root.querySelectorAll<HTMLElement>('.late')] }
  private rect(el: HTMLElement): Rect { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } }
  private ms(n: number) { return this.calm.matches ? 1 : n }
  private wait(ms: number) { return new Promise(r => setTimeout(r, ms)) }
  private storyY(i: number) { return (RISE + (i + 0.15) * STEP) * this.H }
  private async show(i: number) { this.open = i; this.o.setOpen(i); await nextTick() }

  private fly(el: HTMLElement, from: Rect, to: Rect, ms: number, back = false) {
    const a = { transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.w / to.w})` }
    const b = { transform: 'none' }
    return el.animate(back ? [b, a] : [a, b], { duration: ms, easing: MOVE, fill: 'both' })
  }

  private jump(y: number) {
    const lenis = getLenis()
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
    else scrollTo({ top: y, behavior: 'instant' })
  }

  private hideSource(i: number) {
    this.el.screens.forEach((s, j) => { s.style.opacity = i === j ? '0' : '' })
    this.el.names.forEach((s, j) => { s.style.opacity = i === j ? '0' : '' })
  }

  async openStory(i: number) {
    if (this.moving || this.open >= 0) return
    this.moving = true
    if (i !== this.near) {
      const y = this.storyY(i)
      scrollToY(y, 0.7)
      for (let n = 0; n < 24 && Math.abs(scrollY - y) > 2; n++) await this.wait(50)
      this.jump(y)
      await this.wait(60)
    }
    const src = this.back = this.el.screens[i]!
    const A = this.rect(src)
    const B = this.rect(this.el.names[i]!)
    this.root.classList.add('day')
    this.setMode('')
    getLenis()?.stop()
    await this.show(i)
    const flood = this.$('.flood')
    const shot = this.$('.shot')
    const name = this.$('.cname')
    const ms = this.ms(1050)
    const at = `${A.x + A.w / 2}px ${A.y + A.h / 2}px`
    this.$('.case').scrollTop = 0
    this.hideSource(i)
    flood.animate([{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${at})` }], { duration: ms, easing: MOVE, fill: 'both' })
    this.fly(shot, A, this.rect(shot), ms)
    this.fly(name, B, this.rect(name), ms)
    name.animate([{ color: INK }, { color: INK, offset: 0.25 }, { color: NIGHT, offset: 0.6 }, { color: NIGHT }], { duration: ms, fill: 'both' })
    this.late().forEach((x, j) => x.animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: this.ms(700), delay: ms * 0.62 + j * this.ms(60), easing: OUT, fill: 'both' }))
    await this.wait(ms + 30)
    this.moving = false
    this.$('.shut').focus({ preventScroll: true })
  }

  async closeStory() {
    if (this.moving || this.open < 0) return
    this.moving = true
    const i = this.open
    const page = this.$('.case')
    const flood = this.$('.flood')
    const shot = this.$('.shot')
    const name = this.$('.cname')
    const ms = this.ms(900)
    this.root.classList.remove('day')
    if (page.scrollTop > 4) {
      await page.animate([{ opacity: 1 }, { opacity: 0 }], { duration: this.ms(180) }).finished
      page.scrollTop = 0
      page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: this.ms(180) })
    }
    await this.wait(40) // let Work draw itself at the place the screen returns to
    const A = this.rect(this.el.screens[i]!)
    const B = this.rect(this.el.names[i]!)
    const at = `${A.x + A.w / 2}px ${A.y + A.h / 2}px`
    for (const a of [...shot.getAnimations(), ...name.getAnimations()]) a.cancel()
    this.late().forEach(x => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: this.ms(200), fill: 'both' }))
    flood.animate([{ clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px at ${at})` }, { clipPath: `circle(0px at ${at})` }], { duration: ms, easing: MOVE, fill: 'both' })
    this.fly(shot, A, this.rect(shot), ms, true)
    name.animate([{ color: NIGHT }, { color: INK, offset: 0.7 }, { color: INK }], { duration: ms, fill: 'both' })
    await this.fly(name, B, this.rect(name), ms, true).finished
    this.hideSource(-1)
    await this.show(-1)
    getLenis()?.start()
    this.moving = false
    this.back?.focus({ preventScroll: true })
  }

  async nextStory() {
    if (this.moving || this.open < 0) return
    this.moving = true
    const i = (this.open + 1) % stories.length
    const wipe = this.$('.wipe')
    const A = this.rect(this.$('.nextname'))
    this.jump(this.storyY(i))
    wipe.style.visibility = 'visible'
    const w = wipe.animate([{ transform: `translateY(${this.rect(this.$('.next')).y}px)` }, { transform: 'none' }], { duration: this.ms(700), easing: MOVE, fill: 'both' })
    await w.finished
    this.back = this.el.screens[i]!
    this.hideSource(i)
    await this.show(i)
    this.$('.case').scrollTop = 0
    const shot = this.$('.shot')
    const name = this.$('.cname')
    for (const x of [shot, name, ...this.late()]) x.getAnimations().forEach(a => a.cancel())
    const D = this.rect(name)
    const ms = this.ms(800)
    wipe.style.visibility = ''
    w.cancel()
    this.fly(name, { ...A, w: D.w }, D, ms)
    shot.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms, easing: OUT, fill: 'both' })
    this.late().forEach((x, j) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: this.ms(500), delay: this.ms(400 + j * 50), fill: 'both' }))
    await this.wait(ms)
    this.moving = false
    this.$('.shut').focus({ preventScroll: true })
  }
}
