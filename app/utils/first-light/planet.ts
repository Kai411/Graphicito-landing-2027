import { LAND } from './land'
import { clamp, fullView, mix, program, smooth, type Uniforms, type Vec3 } from './math'
import { SERVERS } from './servers'

/* The planet: a dot for every patch of land, lit by the servers standing on it. */
const GLOBE = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uL; uniform vec2 uR, uC, uWave; uniform mat3 uM; uniform float uRad, uStep, uDot, uT, uSun, uDawn, uBase, uFade, uH; uniform vec4 uN[8]; uniform vec3 uO;
const vec3 NIGHT = vec3(.0275, .0314, .0941), ICE = vec3(.796, .918, .984), SKY = vec3(.302, .588, .961), BLUE = vec3(.165, .122, .761), AQUA = vec3(.486, .949, .878); const float PI = 3.14159265;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 f = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y), q = vec2(f.x - uC.x, uC.y - f.y) / uRad; float r = length(q), up = f.y / uR.y; vec3 c = NIGHT;
  vec2 s = normalize(vec2(uSun, .9)); float face = r > 0. ? dot(q / max(r, 1e-4), s) : 0., day = smoothstep(-.25, 1., face); day *= day;
  float px = 1. / uRad, inside = smoothstep(px, -px, r - 1.);
  float d = max(r - 1., 0.); vec3 air = (BLUE * .95 * exp(-d * 5.5) + SKY * .55 * exp(-d * 17.) + ICE * .55 * exp(-d * 70.)) * day * uDawn;
  if (r < 1.) {
    float z = sqrt(1. - r * r); vec3 e = vec3(q, z) * uM;
    float la = asin(clamp(e.y, -1., 1.)), lo = atan(e.x, e.z), row = round(la / uStep) * uStep, n = max(1., floor(2. * PI * cos(row) / uStep)), k = round(lo / (2. * PI) * n), l2 = k / n * 2. * PI;
    vec3 g = vec3(cos(row) * sin(l2), sin(row), cos(row) * cos(l2)), v = uM * g;
    float land = texture(uL, vec2(fract(l2 / (2. * PI) + .5), .5 - row / PI)).r, rr = uDot * mix(.42, 1., z), dd = length(v.xy - q) * uRad;
    float lit = 0., near = 0.; for (int i = 0; i < 8; i++) { float a = 1. - dot(g, uN[i].xyz); lit += uN[i].w * exp(-a * 26.); near += uN[i].w * exp(-a * 190.); }
    float ang = acos(clamp(dot(g, uO), -1., 1.)), wave = exp(-pow((ang - uWave.x) / .085, 2.)) * uWave.y, tw = .78 + .22 * sin(uT * (.6 + hash(vec2(row, k))) + 40. * hash(vec2(k, row)));
    vec3 col = mix(BLUE * .62, vec3(.24, .36, .92), uBase) * tw; col = mix(col, SKY, min(lit * .95, 1.)); col = mix(col, ICE, min(near + wave * .9, 1.));
    float a = land * smoothstep(rr + .7, rr - .7, dd) * mix(.25, 1., smoothstep(0., .5, z));
    vec3 sea = NIGHT * .82 + BLUE * (.05 + .10 * uBase) * (1. - z) + (BLUE * .22 * lit + SKY * .13 * near + SKY * .10 * wave) * smoothstep(0., .4, z);
    float rim = pow(1. - z, 3.2); sea += (BLUE * .75 * rim + SKY * .55 * pow(rim, 2.6) + ICE * .75 * pow(rim, 9.)) * day * uDawn;
    c = mix(c + air, mix(sea, col, a), inside);
  } else c += air;
  float top = smoothstep(0., .22, up), low = 1. - smoothstep(uR.y - uFade, uR.y - uFade * .12, f.y); low = low * low * (3. - 2. * low);
  c = mix(NIGHT, c, top * low); c += (hash(f + fract(uT) * 91.7) - .5) * .028; o = vec4(c, 1.);
}`
/** A place on the globe as a point on a sphere of radius 1. */
const unit = (lo: number, la: number): Vec3 => {
  const a = (lo * Math.PI) / 180,
    b = (la * Math.PI) / 180
  return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]
}

const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const slerp = (a: Vec3, b: Vec3, t: number): Vec3 => {
  const w = Math.acos(clamp(dot3(a, b), -1, 1))
  if (w < 1e-4) return a
  const s = Math.sin(w)
  const x = Math.sin((1 - t) * w) / s
  const y = Math.sin(t * w) / s
  return a.map((v, i) => v * x + b[i]! * y) as Vec3
}

const SPOTS = SERVERS.map(({ name, lon, lat }) => ({ name, e: unit(lon, lat) }))
/** Which servers the network joins. */
const WIRES: [number, number][] = [
  [0, 1], [0, 3], [0, 6], [0, 2], [3, 2], [3, 5], [5, 4], [2, 4], [6, 7], [3, 6], [1, 2],
]
/** Which of the three batches each server goes live in. */
const BATCH = [0, 0, 1, 0, 2, 2, 1, 2]

/** Where the traffic comes from. */
const FOLK = ([
  [77, 28], [80, 13], [88, 22], [96, 20], [100, 14], [105, 21], [106, 11], [98, 3], [110, -7], [119, -5], [113, 0],
  [125, 7], [104, 30], [117, 32], [120, 28], [116, 40], [126, 45], [135, 35], [141, 43], [130, 32], [67, 25], [45, 25],
  [51, 35], [58, 23], [69, 34], [78, 9], [134, -25], [116, -31], [145, -36], [140, -4], [91, 24], [73, 41],
] as [number, number][]).map(([a, b]) => unit(a, b))

/** When each stage of the deploy starts, in seconds. */
export const TIMES = { push: 0, ci: 1.3, infra: 3.1, deploy: 4.9, health: 7.5, end: 8.9 }

interface Point { x: number; y: number; z?: number; on: boolean }
interface Job { e: Vec3; to: Vec3; at: number; t: number; v: number }

/** The planet and, on a second canvas, the deploy and the traffic that cross it. Drawn once per frame. */
export class Planet {
  /** Seconds since the deploy started, or -1 before it has. */
  clk = -1
  /** Per server: 0 while up, or the time (ms) it comes back. */
  down = SPOTS.map(() => 0)
  /** Seconds since a server went down or came back, for the ring that spreads from `ho`. */
  private hit: number | null = null
  private ho: Vec3 = SPOTS[0]!.e
  /** Where the push leaves the log. */
  from = { x: 0, y: 0 }
  w = 0
  h = 0
  cy = 0
  rad = 1
  /** Share of the full resolution to draw the globe at. */
  scale = 1
  private cx = 0
  private lat = 0
  private fade = 1
  private s = 1
  private k = 1
  private sun = 0
  private lv = SPOTS.map(() => 0)
  private m: number[] = []
  private x: CanvasRenderingContext2D
  private g: WebGL2RenderingContext | null
  private u: Uniforms = {}
  private jobs: Job[] = FOLK.map((e, i) => ({ e, to: SPOTS[0]!.e, at: -1, t: (i * 0.381) % 1, v: 0.3 + ((i * 7) % 5) * 0.045 }))

  constructor(private c: HTMLCanvasElement, private w2: HTMLCanvasElement, private spots: HTMLElement[]) {
    this.x = w2.getContext('2d')!
    const g = (this.g = c.getContext('webgl2', { alpha: false, antialias: false }))
    if (!g) return
    const { p, u } = program(g, GLOBE)
    this.u = u
    g.useProgram(p)
    fullView(g)
    const raw = atob(LAND)
    const px = new Uint8Array(288 * 144)
    for (let i = 0; i < px.length; i++) px[i] = raw.charCodeAt(i >> 3) & (128 >> (i & 7)) ? 255 : 0
    g.bindTexture(g.TEXTURE_2D, g.createTexture())
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1)
    g.texImage2D(g.TEXTURE_2D, 0, g.R8, 288, 144, 0, g.RED, g.UNSIGNED_BYTE, px)
    for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
  }

  size(w: number, h: number, cx: number, cy: number, rad: number, lat: number, fade: number) {
    Object.assign(this, { w, h, cx, cy, rad, lat: (lat * Math.PI) / 180, fade })
    const d = window.devicePixelRatio || 1
    const s = (this.s = Math.min(d, 2, Math.sqrt(2.6e6 / (w * h))) * this.scale)
    const k = (this.k = Math.min(d, 2))
    this.c.width = Math.round(w * s)
    this.c.height = Math.round(h * s)
    this.w2.width = Math.round(w * k)
    this.w2.height = Math.round(h * k)
  }

  start() {
    this.clk = 0
    this.down = SPOTS.map(() => 0)
    this.lv = SPOTS.map(() => 0)
    for (const j of this.jobs) j.at = -1
  }

  /** Take server i down until `until` (ms), or bring it back with 0. */
  setDown(i: number, until: number) {
    this.down[i] = until
    this.hit = 0
    this.ho = SPOTS[i]!.e
  }

  /** The server that takes over from i. */
  standIn(i: number) { return this.nearest(SPOTS[i]!.e, i) }

  private view(e: Vec3): Vec3 {
    const m = this.m as [number, number, number, number, number, number, number, number, number]
    return [m[0] * e[0] + m[1] * e[1] + m[2] * e[2], m[3] * e[0] + m[4] * e[1] + m[5] * e[2], m[6] * e[0] + m[7] * e[1] + m[8] * e[2]]
  }

  private at(e: Vec3, lift = 1): Point {
    const v = this.view(e)
    return {
      x: this.cx + v[0] * lift * this.rad,
      y: this.cy - v[1] * lift * this.rad,
      z: v[2],
      on: v[2] > 0 || Math.hypot(v[0], v[1]) * lift > 1,
    }
  }

  private arc(a: Vec3, b: Vec3, t: number) {
    const w = Math.acos(clamp(dot3(a, b), -1, 1))
    return this.at(slerp(a, b, t), 1 + (0.05 + 0.32 * Math.min(w, 1.2)) * Math.sin(Math.PI * t))
  }

  up(i: number) {
    return this.lv[i]! > 0.4 && !this.down[i]
  }

  /** The closest server that is up, leaving out `but`. */
  private nearest(e: Vec3, but = -1) {
    let b = -1
    let bd = -2
    SPOTS.forEach((s, i) => {
      if (i === but || !this.up(i)) return
      const d = dot3(s.e, e)
      if (d > bd) {
        bd = d
        b = i
      }
    })
    return b
  }

  /** enter: 0 when the planet comes into view, 1 when it faces you. sun: -1..1, where the light is. */
  draw(dt: number, time: number, enter: number, sun: number, calm: boolean) {
    const { w, h, rad } = this
    const c = this.clk
    const seg = (a: number, b: number) => smooth(a, b, c)
    const live = c >= TIMES.health
    if (c >= 0) this.clk = calm ? 99 : c + dt
    this.sun += (sun - this.sun) * (1 - Math.exp(-dt * 3))
    const lon = mix(40, 101, enter) + (calm ? 0 : Math.sin(time * 0.12) * 3) + this.sun * 5
    const a = (lon * Math.PI) / 180
    const C = Math.cos(a)
    const S = Math.sin(a)
    const ca = Math.cos(this.lat)
    const sa = Math.sin(this.lat)
    this.m = [C, 0, -S, -sa * S, ca, -sa * C, ca * S, sa, ca * C]
    SPOTS.forEach((s, i) => {
      const on = c >= TIMES.deploy + BATCH[i]! * 0.85 + 0.15 && !this.down[i]
      this.lv[i] = calm ? +on : this.lv[i]! + (+on - this.lv[i]!) * (1 - Math.exp(-dt * (this.down[i] ? 9 : 3.5)))
    })
    const { g, u, s } = this
    if (g) {
      g.viewport(0, 0, this.c.width, this.c.height)
      const step = clamp(10.5 / rad, 0.0175, 0.03)
      g.uniform2f(u.uR!, w * s, h * s)
      g.uniform2f(u.uC!, this.cx * s, this.cy * s)
      g.uniform1f(u.uRad!, rad * s)
      g.uniform1f(u.uStep!, step)
      g.uniform1f(u.uDot!, step * rad * 0.29 * s)
      g.uniform1f(u.uFade!, Math.max(this.fade, 1) * s)
      g.uniformMatrix3fv(u.uM!, true, this.m)
      g.uniform1f(u.uT!, time % 600)
      g.uniform1f(u.uSun!, 0.75 + this.sun * 0.9)
      g.uniform1f(u.uDawn!, 0.5 + 0.25 * enter + 0.45 * seg(TIMES.health, TIMES.end))
      g.uniform1f(u.uBase!, seg(TIMES.health, TIMES.end))
      const wv =
        this.hit != null
          ? { o: this.ho, r: this.hit * 0.9, a: 0.55 * (1 - smooth(0.3, 1.1, this.hit)) }
          : { o: SPOTS[0]!.e, r: (c - TIMES.health) * 1.5, a: c > TIMES.health ? 1 - smooth(1.1, 2.1, c - TIMES.health) : 0 }
      if (this.hit != null && (this.hit += dt) > 1.2) this.hit = null
      g.uniform2f(u.uWave!, wv.r, calm ? 0 : wv.a)
      g.uniform3f(u.uO!, ...wv.o)
      g.uniform4fv(
        u.uN!,
        SPOTS.flatMap((p, i) => [...p.e, this.lv[i]!]),
      )
      g.drawArrays(g.TRIANGLES, 0, 3)
    }
    this.lines(c, dt, live, calm)
  }

  private lines(c: number, dt: number, live: boolean, calm: boolean) {
    const { x, k, w, h } = this
    x.setTransform(k, 0, 0, k, 0, 0)
    x.clearRect(0, 0, w, h)
    x.lineCap = 'round'
    const low = (y: number) => 1 - smooth(h - this.fade, h - this.fade * 0.3, y)
    const O = this.at(SPOTS[0]!.e)
    const hue = '124,242,224'
    const run = (P: Point[], col: string, wd: number, al: (t: number) => number) => {
      for (let i = 1; i < P.length; i++) {
        const p = P[i - 1]!
        const q = P[i]!
        const f = al(i / (P.length - 1)) * low(q.y)
        if (!p.on || !q.on || f < 0.01) continue
        x.strokeStyle = `rgba(${col},${f.toFixed(3)})`
        x.lineWidth = wd
        x.beginPath()
        x.moveTo(p.x, p.y)
        x.lineTo(q.x, q.y)
        x.stroke()
      }
    }
    const ring = (p: Point, r: number, col: string, al: number, wd = 1.5) => {
      if (al < 0.01 || p.z! < 0) return
      x.strokeStyle = `rgba(${col},${(al * low(p.y)).toFixed(3)})`
      x.lineWidth = wd
      x.beginPath()
      x.arc(p.x, p.y, r, 0, 7)
      x.stroke()
    }
    // push: the commit leaves the log and lands in Kuala Lumpur
    if (c >= 0 && c < TIMES.ci + 0.5) {
      const q = smooth(0, TIMES.ci, c)
      const A = this.from
      const tail = smooth(TIMES.ci - 0.3, TIMES.ci + 0.5, c)
      const P: Point[] = []
      for (let i = 0; i <= 28; i++) {
        const t = mix(tail, q, i / 28)
        P.push({ x: mix(A.x, O.x, t), y: mix(A.y, O.y, t) - Math.sin(Math.PI * t) * this.rad * 0.34, on: true })
      }
      run(P, hue, 2.5, (t) => t * t)
    }
    // ci: three rings close on it, one for each check
    if (c >= TIMES.ci && c < TIMES.infra + 0.4)
      for (let i = 0; i < 3; i++) {
        const q = (c - TIMES.ci - i * 0.5) / 0.75
        if (q > 0) ring(O, mix(95, 11 + i * 9, smooth(0, 1, q)), hue, smooth(0, 0.3, q) * (1 - smooth(TIMES.infra - 0.1, TIMES.infra + 0.4, c)), 2)
      }
    // infra: the network draws itself outward
    WIRES.forEach(([a, b], i) => {
      const q = smooth(TIMES.infra + i * 0.09, TIMES.infra + 0.85 + i * 0.09, c)
      if (q <= 0) return
      const dim = this.down[a] || this.down[b] ? 0.06 : live ? 0.26 : 0.5
      const P: Point[] = []
      for (let j = 0; j <= 24; j++) P.push(this.arc(SPOTS[a]!.e, SPOTS[b]!.e, (j / 24) * q))
      run(P, '138,190,255', 1.25, () => dim)
    })
    // traffic: people reach for the nearest server that is up
    if (c > TIMES.deploy + 1)
      this.jobs.forEach((j) => {
        const n = this.nearest(j.e)
        if (n < 0) return
        if (j.at !== n) {
          if (j.at < 0) j.to = SPOTS[n]!.e
          j.at = n
        }
        j.to = slerp(j.to, SPOTS[n]!.e, 1 - Math.exp(-dt * 5))
        if (!calm) j.t = (j.t + dt * j.v) % 1.55
        const h1 = calm ? 1 : Math.min(j.t, 1)
        const h0 = calm ? 0 : Math.max(0, j.t - 0.55)
        const P: Point[] = []
        if (h1 <= h0) return
        for (let i = 0; i <= 10; i++) P.push(this.arc(j.e, j.to, mix(h0, h1, i / 10)))
        const al = smooth(TIMES.deploy + 1, TIMES.health + 0.6, c) * (calm ? 0.35 : 1)
        run(P, '203,255,246', 2.2, (t) => t * al)
      })
    SPOTS.forEach((s, i) => {
      const p = this.at(s.e)
      const l = this.lv[i]!
      const seen = i ? smooth(TIMES.infra + 0.4 + i * 0.08, TIMES.infra + 0.9 + i * 0.08, c) : smooth(TIMES.push + 0.9, TIMES.ci, c)
      const f = p.z! > 0.08 ? low(p.y) : 0
      const b = this.spots[i]!
      b.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`
      b.style.visibility = f > 0.5 && live ? 'visible' : 'hidden'
      if (!f || !seen) return
      ring(p, 9, this.down[i] ? '255,142,94' : '203,234,251', seen * (this.down[i] ? 1 : 0.75) * f)
      const R = 30 * l
      if (l > 0.02) {
        const G = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, R)
        for (const [o, v] of [[0, 0.55], [0.2, 0.36], [0.45, 0.14], [0.7, 0.04], [1, 0]] as const) G.addColorStop(o, `rgba(${hue},${v * l * f})`)
        x.fillStyle = G
        x.beginPath()
        x.arc(p.x, p.y, R, 0, 7)
        x.fill()
        x.fillStyle = `rgba(230,255,250,${l * f})`
        x.beginPath()
        x.arc(p.x, p.y, 4.5 * l, 0, 7)
        x.fill()
      }
      if (this.down[i] && !calm) {
        const q = ((performance.now() / 1000) % 1.4) / 1.4
        ring(p, 9 + 22 * q, '255,142,94', (1 - q) * 0.6 * f)
      }
    })
  }

  free() {
    this.g?.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
