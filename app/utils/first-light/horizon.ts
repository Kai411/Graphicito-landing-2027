import { fullView, hex, program } from './math'

/* Where the pointer has been: a small wave simulation (r now, g before) and the light it leaves (b). */
const SIM = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uS; uniform vec2 uN; uniform float uHy, uA, uF, uE; uniform vec4 uP;
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; float t = clamp(dot(p - a, d) / max(dot(d, d), 1e-6), 0., 1.); return length(p - a - d * t); }
void main(){
  vec2 uv = gl_FragCoord.xy / uN, e = 1. / uN; vec4 c = texture(uS, uv);
  float q = clamp((uv.y - uHy) / (1. - uHy), 0., 1.), k = mix(.10, .5, q);
  float l = texture(uS, uv - vec2(e.x, 0)).r + texture(uS, uv + vec2(e.x, 0)).r - 2. * c.r;
  float t = texture(uS, uv - vec2(0, e.y)).r + texture(uS, uv + vec2(0, e.y)).r - 2. * c.r;
  float h = (2. * c.r - c.g + .42 * l + .42 * k * t) * .984;
  float glow = (texture(uS, uv - vec2(e.x, 0)).b + texture(uS, uv + vec2(e.x, 0)).b + texture(uS, uv - vec2(0, e.y)).b + texture(uS, uv + vec2(0, e.y)).b) * .25;
  float b = mix(c.b, glow, .10) * .981;
  vec2 m = vec2(uA, 1. / max(k, .14));
  float r = mix(.012, .05, q), d = seg(uv * m, uP.xy * m, uP.zw * m), f = exp(-d * d / (r * r));
  h += f * uF; b = min(b + f * uE, 1.);
  o = vec4(h, c.r, b, 1.);
}`

const DRAW = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uS, uM; uniform vec2 uR;
uniform float uHy, uK, uSx, uP, uHigh, uDown, uW; uniform vec3 cA, cB, cC;
const vec3 NIGHT = vec3(.0275, .0314, .0941);
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
/* An arc of light: a pale aqua rim that opens through blue into ultramarine and night. */
#define TO(col, at) c = mix(c, col, clamp((d - z) / ((at) - z), 0., 1.)); z = at;
vec3 arc(float x, float d){
  float s = x - uSx, n = 1. / (1. + s * s / .10), w = 1. / (1. + s * s / .55);
  float t = .024 * (.72 + .62 * n), h = .56 * uHigh * (.66 + .5 * w) * max(uP, .05), z = 0.;
  if (d < 0.) { float g = clamp(1. + d / (3.8 * t), 0., 1.); vec3 e = mix(vec3(.082, .19, .56), vec3(.51, .84, .90), smoothstep(.45, .85, g)); e = mix(e, vec3(.725, .969, .918), smoothstep(.8, 1., g)); return mix(NIGHT, e, g * g * g * (g * (g * 6. - 15.) + 10.)); }
  vec3 c = vec3(.725, .969, .918);
  TO(vec3(.561, .941, .894), .4 * t) TO(vec3(.420, .839, .902), .75 * t) TO(vec3(.310, .714, .910), 1.1 * t + .005 * h) TO(vec3(.212, .506, .898), 1.65 * t + .02 * h) TO(vec3(.173, .384, .878), 2.2 * t + .04 * h)
  TO(vec3(.149, .271, .808), 2.4 * t + .12 * h) TO(vec3(.133, .212, .722), 2.6 * t + .2 * h) TO(vec3(.102, .149, .553), 2.6 * t + .35 * h) TO(vec3(.075, .110, .400), 2.6 * t + .5 * h) TO(vec3(.059, .082, .298), 2.6 * t + .625 * h) TO(vec3(.043, .055, .196), 2.6 * t + .75 * h) TO(vec3(.031, .039, .122), 2.6 * t + .875 * h) TO(NIGHT, 2.6 * t + h)
  return c;
}
/* The room behind a client's screen: one soft lamp in the client's colour. */
vec3 room(vec2 p, float A){
  vec2 e = (p - vec2(uSx, uHy - .25)) / vec2(min(.60, .82 * A), .265); float r = dot(e, e); vec3 g;
  vec3 a2 = pow(cA, vec3(1.8)), b2 = pow(cB, vec3(1.35)); g = cC * exp(-r * 1.05) + b2 * 1.45 * exp(-r * 2.1) + a2 * .7 * exp(-r * 5.5);
  return NIGHT + (1. - NIGHT) * (1. - exp(-g * 1.15));
}
void main(){
  float A = uR.x / uR.y; vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) / uR.y;
  float u = p.x - .5 * A, hor = uHy + uK * u * u, d = p.y - hor;
  float q = clamp((p.y - uHy) / (1. - uHy), 0., 1.); vec4 s = texture(uS, vec2(p.x / A, p.y));
  vec3 up = arc(p.x, -d), rm;
  if (p.y < uHy) rm = room(p, A);
  else {
    float f = p.y - uHy; rm = mix(NIGHT, room(vec2(p.x, uHy - f * .9), A), .42 * (1. - smoothstep(0., .85, q)));
    vec4 m = textureLod(uM, vec2(p.x / A, uHy - f), 1.2 + q * 4.6); rm = mix(rm, m.rgb / max(m.a, .001), m.a * .34 * (1. - smoothstep(0., .6, q)));
  }
  vec3 c = mix(up, rm, uW);
  /* the grain itself catches the light where the pointer has been */
  float g = hash(floor(gl_FragCoord.xy / max(uR.y / 900., 1.)) + 3.), b = clamp(s.b + abs(s.r) * .8, 0., 1.);
  c += mix(cA, vec3(1.), .3) * smoothstep(1. - b * .55, 1.02, g) * b * .8 + cB * b * b * .22;
  c = mix(c, NIGHT, uDown * smoothstep(.5, 1., p.y));
  o = vec4(c, 1.);
}`

interface Target { t: WebGLTexture; f: WebGLFramebuffer }

/**
 * The light behind the hero and the Work room. `v` is what to draw: the height (hy) and curve (k) of the
 * horizon, where the light is (sx), its strength (p, high), how far the arc has turned into the client's
 * room (w), the fade into the next section (down) and the three colours.
 */
export class Horizon {
  v = { hy: 0.6, k: 0.02, sx: 0.7, p: 1, high: 1, down: 0, w: 0, a: hex('#7CF2E0'), b: hex('#2F80F0'), c: hex('#2A1FC2') }
  /** What the floor reflects, drawn by the engine. Set `dirty` after changing it. */
  readonly mx: CanvasRenderingContext2D
  readonly ms = 0.5
  /** Share of the full resolution to draw at. The engine lowers it on slow devices. */
  scale = 1
  dirty = true
  /** Forget where the pointer was, so a new touch doesn't draw a line from the last one. */
  last: { x: number; y: number } | null = null
  private mir = document.createElement('canvas')
  private g: WebGL2RenderingContext | null = null
  private ok = false
  private w = 0
  private h = 0
  private n: [number, number] | null = null
  private bufs: Target[] = []
  private mt: WebGLTexture | null = null
  private to: { x: number; y: number; push: number } | null = null
  private sim!: ReturnType<typeof program>
  private draw!: ReturnType<typeof program>

  constructor(private c: HTMLCanvasElement) {
    this.mx = this.mir.getContext('2d')!
    c.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.ok = false
    })
    c.addEventListener('webglcontextrestored', () => this.init())
    this.init()
  }

  private init() {
    const g = (this.g = this.c.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }))
    if (!g) return
    if (!g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) return
    this.sim = program(g, SIM)
    this.draw = program(g, DRAW)
    fullView(g)
    this.mt = this.tex(g, g.LINEAR_MIPMAP_LINEAR)
    this.bufs = []
    this.n = null
    this.ok = true
    this.dirty = true
    if (this.w) this.size(this.w, this.h)
  }

  private tex(g: WebGL2RenderingContext, min: number) {
    const t = g.createTexture()!
    g.bindTexture(g.TEXTURE_2D, t)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, min)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
    return t
  }

  size(w: number, h: number) {
    this.w = w
    this.h = h
    // A phone's screen has three pixels to the point, but the light is soft: one is enough there.
    const s = Math.min(devicePixelRatio || 1, w < 768 ? 1 : 1.5) * this.scale
    this.c.width = Math.round(w * s)
    this.c.height = Math.round(h * s)
    this.mir.width = Math.round(w * this.ms)
    this.mir.height = Math.round(h * this.ms)
    this.dirty = true
    const g = this.g
    if (!this.ok || !g) return
    const n: [number, number] = w > h ? [360, Math.round((360 * h) / w)] : [Math.round((360 * w) / h), 360]
    this.n = n
    for (const b of this.bufs) { g.deleteTexture(b.t); g.deleteFramebuffer(b.f) }
    this.bufs = [0, 1].map(() => {
      const t = this.tex(g, g.LINEAR)
      const f = g.createFramebuffer()!
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, n[0], n[1], 0, g.RGBA, g.HALF_FLOAT, null)
      g.bindFramebuffer(g.FRAMEBUFFER, f)
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0)
      g.clearColor(0, 0, 0, 1)
      g.clear(g.COLOR_BUFFER_BIT)
      return { t, f }
    })
    this.last = null
  }
  /** x and y in 0..1 of the canvas. push: how much light this touch leaves. */
  touch(x: number, y: number, push = 1) {
    this.to = { x, y, push }
  }

  /** The pointer is no longer over the canvas: its next touch starts a new trail. */
  leave() {
    this.to = this.last = null
  }

  step() {
    const g = this.g
    if (!this.ok || !g || !this.n) return
    const { p, u } = this.sim
    const [A, B] = this.bufs as [Target, Target]
    const t = this.to
    let f = 0
    let e = 0
    let P: [number, number, number, number] = [-9, -9, -9, -9]
    if (t && this.last) {
      const dx = ((t.x - this.last.x) * this.w) / this.h
      const dy = t.y - this.last.y
      const sp = Math.min(Math.hypot(dx, dy), 0.12)
      if (sp > 0.0004) {
        P = [this.last.x, this.last.y, t.x, t.y]
        f = -Math.min(sp * 5, 0.13) * t.push
        e = Math.min(sp * 9, 0.34) * t.push
      }
    }
    if (t) this.last = { x: t.x, y: t.y }
    g.bindFramebuffer(g.FRAMEBUFFER, B.f)
    g.viewport(0, 0, this.n[0], this.n[1])
    g.useProgram(p)
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, A.t)
    g.uniform1i(u.uS!, 0)
    g.uniform2f(u.uN!, ...this.n)
    g.uniform1f(u.uHy!, this.v.hy)
    g.uniform1f(u.uA!, this.w / this.h)
    g.uniform1f(u.uF!, f)
    g.uniform1f(u.uE!, e)
    g.uniform4f(u.uP!, ...P)
    g.drawArrays(g.TRIANGLES, 0, 3)
    this.bufs = [B, A]
  }

  render() {
    const g = this.g
    if (!this.ok || !g || !this.n) return
    const { p, u } = this.draw
    const v = this.v
    g.activeTexture(g.TEXTURE1)
    g.bindTexture(g.TEXTURE_2D, this.mt)
    if (this.dirty) {
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.mir)
      g.generateMipmap(g.TEXTURE_2D)
      this.dirty = false
    }
    g.bindFramebuffer(g.FRAMEBUFFER, null)
    g.viewport(0, 0, this.c.width, this.c.height)
    g.useProgram(p)
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, this.bufs[0]!.t)
    g.uniform1i(u.uS!, 0)
    g.uniform1i(u.uM!, 1)
    g.uniform2f(u.uR!, this.c.width, this.c.height)
    g.uniform1f(u.uHy!, v.hy)
    g.uniform1f(u.uK!, v.k)
    g.uniform1f(u.uSx!, (v.sx * this.w) / this.h)
    g.uniform1f(u.uP!, v.p)
    g.uniform1f(u.uHigh!, v.high)
    g.uniform1f(u.uDown!, v.down)
    g.uniform1f(u.uW!, v.w)
    g.uniform3fv(u.cA!, v.a)
    g.uniform3fv(u.cB!, v.b)
    g.uniform3fv(u.cC!, v.c)
    g.drawArrays(g.TRIANGLES, 0, 3)
  }

  free() {
    this.g?.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
