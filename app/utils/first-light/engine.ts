import { nextTick } from 'vue'
import { RISE, STEP, stories } from '~/data/stories'
import { clamp, mix, smooth } from './math'
import type { Planet } from './planet'
import type { Shore, ShoreOptions } from './pose'
import { SERVERS, TIMES } from './servers'

const OUT = 'cubic-bezier(.16,1,.3,1)'
const MOVE = 'cubic-bezier(.65,0,.15,1)'
const INK = '#EAF4F6'
const NIGHT = '#070818'
/** Drawing resolution, step by step, for devices that can't keep up. On the last one the hero's light also rests. */
const SCALES = [1, 0.6, 0.35, 0.25]
const SLOW = 36 // average ms a frame. A phone in Low Power Mode runs at 33 and should keep its quality

interface Rect { x: number; y: number; w: number; h: number }
type Step = 'waiting' | 'running' | 'done' | 'hurt'

export interface FirstLightOptions {
  root: HTMLElement
  /** GSAP's ticker, so each frame draws after Lenis has moved the page. */
  ticker: { add: (f: () => void) => void; remove: (f: () => void) => void }
  /** Skip the opening: already seen, or the page starts further down. */
  seen: boolean
  onIntroEnd: () => void
  /** How the hero and Work move: live.ts or lite.ts. */
  Shore: new (o: ShoreOptions) => Shore
  /** Show story i, or close it with -1. */
  setOpen: (i: number) => void
}

/**
 * Everything that moves on /night-2. The components render plain HTML and this places it. The opening, the hero
 * and Work are in live.ts (computers) and lite.ts (touch screens); the rest is here.
 */
export class FirstLight {
  private root: HTMLElement
  private calm = matchMedia('(prefers-reduced-motion: reduce)')
  private narrow = matchMedia('(max-width: 47.99rem)')
  private el
  private shore: Shore
  private planet: Planet | null = null
  private asked = false
  private io: IntersectionObserver | null = null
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
  private pace = 16 // average ms between frames
  private level = 0
  private y = 0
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
      nav: $('.bar'), shore: $('.shore'), pin: $('.pin'), screens: $$('.screen'), names: $$('.cap .name'),
      infra: $('.infra'), sky: $('.sky'), run: $('.run'), stage: $('.globe'), spots: $$('.spot'), tell: $('.tell'), again: $('.again'),
      steps: $$('.step').map(s => ({ s, det: s.querySelector<HTMLElement>('.det')!, bar: s.querySelector('i')!, done: s.querySelector<HTMLElement>('.det')!.dataset.done! })),
    }
    this.shore = new o.Shore({ root, calm: this.calm.matches, seen: o.seen, onIntroEnd: o.onIntroEnd })
    root.classList.add('live')
    this.ro = new ResizeObserver(this.measure)
    this.ro.observe(this.el.pin)
    this.ro.observe(root)
    this.measure()
    if (this.shore.live) o.ticker.add(this.tick)
    else {
      // Frames only while the planet is near. The rest of the page needs none.
      addEventListener('scroll', this.scrolled, { passive: true, signal: this.stop.signal })
      this.io = new IntersectionObserver(([e]) => {
        o.ticker.remove(this.tick)
        if (e!.isIntersecting) { this.then = performance.now(); o.ticker.add(this.tick) }
      }, { rootMargin: '100% 0px' })
      this.io.observe(this.el.infra)
    }
  }

  destroy() {
    this.o.ticker.remove(this.tick)
    this.ro.disconnect()
    this.stop.abort()
    this.io?.disconnect()
    this.shore.destroy()
    this.planet?.free()
    this.planet = null
    this.root.classList.remove('live')
  }

  private measure = () => {
    const { pin, shore, infra } = this.el
    this.W = pin.clientWidth
    this.H = pin.clientHeight
    this.phone = this.narrow.matches
    this.shoreH = shore.offsetHeight
    this.infraTop = infra.getBoundingClientRect().top + scrollY
    this.infraH = infra.offsetHeight
    this.shore.measure({ W: this.W, H: this.H, phone: this.phone }, this.shoreH)
    this.fitPlanet()
  }

  /** The bar leaves on the way down, past Work, and comes back on the way up. */
  private steer(y: number) {
    const v = y - this.y
    if (Math.abs(v) < 0.0005) return
    this.y = y
    const past = y > this.shoreH / this.H - 0.95
    this.el.nav.classList.toggle('away', past && v > 0)
    this.el.nav.classList.toggle('over', past)
  }

  private scrolled = () => {
    if (this.open >= 0) return
    const y = Math.max(scrollY, 0) / this.H
    this.steer(y)
    if (y < this.shoreH / this.H) this.shore.frame(y, 0, 0)
  }

  private tick = () => {
    const t = performance.now()
    const gap = t - this.then
    this.then = t
    if (document.hidden) return
    this.keepPace(gap)
    const dt = Math.min(gap / 1000, 0.05)
    if (this.open >= 0 && !this.moving) return this.shore.moveCursor?.(dt) // the story covers everything
    const y = Math.max(scrollY, 0) / this.H
    const time = (t - this.t0) / 1000
    if (this.shore.live) {
      this.steer(y)
      this.shore.frame(y, dt, time)
    }
    this.deploy(y, dt, this.calm.matches, time)
  }

  /** Lower the drawing resolution a step when frames keep coming late. */
  private keepPace(gap: number) {
    this.pace = mix(this.pace, Math.min(gap, 200), 0.12)
    if (this.pace < SLOW || this.level === SCALES.length - 1) return
    this.pace = 16
    this.level++
    this.shore.setScale(SCALES[this.level]!, this.level === SCALES.length - 1)
    this.fit = ''
    this.fitPlanet()
  }

  /* Infrastructure: the planet turns to face you, a deploy crosses it, and then you may break it. */
  private fitPlanet() {
    if (!this.planet) return
    const { stage, sky, run, steps } = this.el
    const { W, phone } = this
    // The canvases fill the section on wide screens. On phones they only cover the planet, a third of it.
    const top = stage.getBoundingClientRect().top - this.el.infra.getBoundingClientRect().top
    const h = stage.offsetHeight
    const r = phone ? W * 0.54 : Math.min(W * 0.4, h * 0.51)
    const cx = phone ? W * 0.5 : W * 0.71
    const cy = phone ? sky.offsetTop + sky.offsetHeight * 0.52 - top : h - r * 0.45
    const fit = [W, h, cx, cy].join()
    if (fit === this.fit) return // resizing clears the canvas
    this.fit = fit
    this.planet.scale = SCALES[this.level]!
    this.planet.top = top
    this.planet.size(W, h, cx, cy, r, phone ? 9 : -9, phone ? 1 : r * 0.62, this.shore.live ? 2 : 1.5)
    this.planet.from = phone
      ? { x: W * 0.1, y: run.offsetTop + 40 - top }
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

  private async askPlanet() {
    if (this.asked) return
    this.asked = true
    const { Planet } = await import('./planet')
    if (this.stop.signal.aborted) return
    const c = this.el.stage.querySelectorAll('canvas')
    this.fit = ''
    this.planet = new Planet(c[0]!, c[1]!, this.el.spots)
    this.fitPlanet()
  }

  private deploy(y: number, dt: number, calm: boolean, time: number) {
    const { steps, spots, again } = this.el
    const { H } = this
    const top = this.infraTop / H
    if (y < top - 2 || y > top + this.infraH / H) return
    if (!this.planet) {
      this.askPlanet()
      return
    }
    if (y < top - 1) return
    const p = this.planet
    const sight = (p.top + p.cy - p.rad * 0.35) / H + top // where the planet's upper half is
    if (p.clk < 0 && y + 0.62 > sight) this.replay(true)
    const now = performance.now()
    p.down.forEach((until, i) => {
      if (!until || now <= until) return
      p.setDown(i, 0)
      spots[i]!.removeAttribute('data-down')
      this.say(`${SERVERS[i]!.name} is back.${p.down.some(Boolean) ? '' : ' All checks passing.'}`)
    })
    p.draw(dt, time, smooth(top - 0.9, sight - 0.45, y), (this.shore.sun - 0.5) * 2, calm)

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
    if (!off && this.said === 'Deploying.') this.say(`It’s live. Now take a server down: ${this.shore.live ? 'click' : 'tap'} any light.`)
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
    if (i !== this.shore.near) {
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
