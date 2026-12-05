import { SCENES, SCENE_H, SCENE_W } from './serviceScenes'

// Live two-ink dither for the Services screen. Scenes are drawn in grey on small offscreen canvases
// every frame, then thresholded against an 8x8 Bayer matrix straight into 32-bit pixels.

const B8 = (() => {
  const m = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]
  return Float32Array.from(m, v => (v + 0.5) / 64)
})()
const B4 = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], v => (v + 0.5) / 16)
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Pack an 0..1 RGB triple as a little-endian RGBA word (alpha 0..255). */
export function rgba32(c: number[], a = 255) {
  return ((a << 24) | (Math.round(c[2]! * 255) << 16) | (Math.round(c[1]! * 255) << 8) | Math.round(c[0]! * 255)) >>> 0
}

function offscreen(w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  return { c, o: c.getContext('2d', { willReadFrequently: true })! }
}

/**
 * Renders scene `pos` into `target` (SCENE_W x SCENE_H). Between whole steps it dissolves into the
 * next scene: 4px blocks flip in Bayer order behind a diagonal front, a few block rows slip sideways
 * while the change is under way, and the front itself is drawn in a third ink.
 */
export class SceneDither {
  private a = offscreen(SCENE_W, SCENE_H)
  private b = offscreen(SCENE_W, SCENE_H)
  private tctx: CanvasRenderingContext2D
  private img: ImageData
  private px: Uint32Array
  private shift = new Int16Array(SCENE_H >> 2)

  constructor(target: HTMLCanvasElement) {
    target.width = SCENE_W; target.height = SCENE_H
    this.tctx = target.getContext('2d')!
    this.img = this.tctx.createImageData(SCENE_W, SCENE_H)
    this.px = new Uint32Array(this.img.data.buffer)
  }

  /** Transition amount for a scroll position: holds still near whole steps, eases in between. */
  static mix(pos: number) {
    const f = pos - Math.floor(pos)
    return smooth(clamp01((f - 0.12) / 0.76))
  }

  /** `cell` > 1 renders in coarser square pixels (used to resolve a scene as it arrives). */
  render(pos: number, t: number, ink: number[], paper: number[], edge: number[], cell = 1) {
    const W = SCENE_W, H = SCENE_H, last = SCENES.length - 1
    const k = Math.max(0, Math.min(last, Math.floor(pos)))
    const tr = k >= last ? 0 : SceneDither.mix(pos)
    const from = tr < 1 ? k : k + 1
    SCENES[from]!(this.a.o, t + from * 1.7)
    const A = this.a.o.getImageData(0, 0, W, H).data
    let B: Uint8ClampedArray | null = null
    if (tr > 0 && tr < 1) { SCENES[k + 1]!(this.b.o, t + (k + 1) * 1.7); B = this.b.o.getImageData(0, 0, W, H).data }

    const I = rgba32(ink), P = rgba32(paper), E = rgba32(edge)
    const amp = B ? Math.sin(tr * Math.PI) : 0
    for (let r = 0; r < this.shift.length; r++) {
      const h1 = hash(r * 7.3 + k * 31.1)
      this.shift[r] = h1 > 0.72 ? Math.round((hash(r * 3.1 + k * 17.7) - 0.5) * 2 * amp * 26) : 0
    }
    const px = this.px
    for (let y = 0; y < H; y++) {
      const by = y >> 2, dy = (y / H) * 0.72, sh = this.shift[by]!
      const row8 = (y & 7) * 8, row4 = (by & 3) * 4
      for (let x = 0; x < W; x++) {
        let src = A
        let edgeHit = false
        if (B) {
          const bx = x >> 2
          const thr = (dy + (x / W) * 0.28) * 0.5 + B4[row4 + (bx & 3)]! * 0.5
          if (thr < tr) src = B
          else if (thr - tr < 0.05) edgeHit = true
        }
        if (edgeHit) { px[y * W + x] = ((x + y) & 1) ? E : P; continue }
        let sx = x + (src === B ? sh : -sh)
        sx = sx < 0 ? 0 : sx >= W ? W - 1 : sx
        let sy = y, th: number
        if (cell > 1) {
          const qx = (sx / cell) | 0, qy = (y / cell) | 0
          sx = Math.min(W - 1, qx * cell + (cell >> 1)); sy = Math.min(H - 1, qy * cell + (cell >> 1))
          th = B8[(qy & 7) * 8 + (qx & 7)]!
        } else th = B8[row8 + (x & 7)]!
        const i = (sy * W + sx) * 4
        const l = (src[i]! * 0.299 + src[i + 1]! * 0.587 + src[i + 2]! * 0.114) / 255
        px[y * W + x] = l > th ? P : I
      }
    }
    this.tctx.putImageData(this.img, 0, 0)
    return tr
  }
}

/**
 * A big two-digit counter ("01" to "04") in coarse dither, ink on transparent. The second digit rolls
 * like an odometer between steps, and a slow light band sweeps across the pixels.
 */
export class NumeralDither {
  static W = 104
  static H = 72
  private s = offscreen(NumeralDither.W, NumeralDither.H)
  private tctx: CanvasRenderingContext2D
  private img: ImageData
  private px: Uint32Array

  constructor(target: HTMLCanvasElement) {
    target.width = NumeralDither.W; target.height = NumeralDither.H
    this.tctx = target.getContext('2d')!
    this.img = this.tctx.createImageData(NumeralDither.W, NumeralDither.H)
    this.px = new Uint32Array(this.img.data.buffer)
  }

  render(pos: number, t: number, ink: number[], font: string) {
    const W = NumeralDither.W, H = NumeralDither.H, o = this.s.o
    o.clearRect(0, 0, W, H)
    o.fillStyle = '#fff'; o.fillRect(0, 0, W, H)
    const k = Math.floor(pos), f = SceneDither.mix(pos)
    const g = o.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#9a9a9a'); g.addColorStop(0.55, '#262626'); g.addColorStop(1, '#000')
    o.fillStyle = g
    o.font = `800 ${H * 1.06}px ${font}`
    o.textBaseline = 'alphabetic'
    if ('fontStretch' in o) (o as unknown as { fontStretch: string }).fontStretch = 'expanded'
    const base = H * 0.9
    o.fillText('0', 0, base)
    const x2 = o.measureText('0').width * 0.98
    o.save(); o.beginPath(); o.rect(x2, 0, W - x2, H); o.clip()
    o.fillText(String(k + 1), x2, base - f * H)
    if (f > 0) o.fillText(String(k + 2), x2, base + (1 - f) * H)
    o.restore()

    const d = o.getImageData(0, 0, W, H).data
    const I = rgba32(ink), px = this.px
    const band = ((t * 0.18) % 1.6) - 0.3
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4
        let l = d[i]! / 255
        if (l < 0.98) {
          const u = (x / W) * 0.8 + (y / H) * 0.2 - band
          l += Math.exp(-u * u * 40) * 0.42
        }
        px[y * W + x] = l > B4[(y & 3) * 4 + (x & 3)]! ? 0 : I
      }
    }
    this.tctx.putImageData(this.img, 0, 0)
  }
}

/**
 * A block dither wipe for a small panel: at 0 nothing is inked, at 1 everything is. In between, 2x2
 * blocks switch on in Bayer order behind a soft left-to-right front, so the fill arrives as dither.
 */
export function ditherWipe(target: HTMLCanvasElement, p: number, ink: number[]) {
  const W = target.width, H = target.height, o = target.getContext('2d')!
  const img = o.createImageData(W, H), px = new Uint32Array(img.data.buffer), I = rgba32(ink)
  const q = p * 1.45
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const bx = x >> 1, by = y >> 1
      if ((x / W) * 0.45 + B4[(by & 3) * 4 + (bx & 3)]! < q) px[y * W + x] = I
    }
  }
  o.putImageData(img, 0, 0)
}

/** Text in coarse two-ink dither, ink on transparent, with a slow light band; sized to its canvas. */
export function ditherText(target: HTMLCanvasElement, text: string, t: number, ink: number[], font: string, align: 'left' | 'right' = 'left') {
  const W = target.width, H = target.height
  const s = offscreen(W, H), o = s.o
  o.fillStyle = '#fff'; o.fillRect(0, 0, W, H)
  const g = o.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#a0a0a0'); g.addColorStop(0.55, '#262626'); g.addColorStop(1, '#000')
  o.fillStyle = g
  o.font = `800 ${H * 1.06}px ${font}`
  if ('fontStretch' in o) (o as unknown as { fontStretch: string }).fontStretch = 'expanded'
  o.textAlign = align
  o.fillText(text, align === 'left' ? 0 : W, H * 0.9)
  const d = o.getImageData(0, 0, W, H).data
  const tctx = target.getContext('2d')!
  const img = tctx.createImageData(W, H), px = new Uint32Array(img.data.buffer), I = rgba32(ink)
  const band = ((t * 0.16) % 1.6) - 0.3
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let l = d[(y * W + x) * 4]! / 255
      if (l < 0.98) { const u = (x / W) * 0.85 + (y / H) * 0.15 - band; l += Math.exp(-u * u * 40) * 0.42 }
      if (l <= B4[(y & 3) * 4 + (x & 3)]!) px[y * W + x] = I
    }
  }
  tctx.putImageData(img, 0, 0)
}

/** Read a hex colour token from :root (e.g. "--on-panel") as 0..1 RGB. */
export function cssRGB(name: string): number[] {
  let v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!v.startsWith('#')) return [1, 1, 1]
  if (v.length === 4) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]
  return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255)
}

/**
 * A slow interference field in coarse dither: two drifting wave sets make thin contour lines that
 * drift across the canvas, faded out toward the left so text there stays on a clean ground.
 */
export function ditherField(target: HTMLCanvasElement, t: number, ink: number[], alpha: number) {
  const W = target.width, H = target.height, o = target.getContext('2d')!
  const img = o.createImageData(W, H), px = new Uint32Array(img.data.buffer), I = rgba32(ink, alpha)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H
      const w = Math.sin(u * 9 + t * 0.5 + Math.sin(v * 5 - t * 0.3) * 1.6) + Math.sin(v * 11 - t * 0.4 + u * 4)
      const c = Math.abs((w * 1.4 + 8) % 1 - 0.5) * 2 // 0 on a contour line
      const line = Math.max(0, 1 - c / 0.34)
      const mask = Math.max(0, Math.min(1, (u - 0.46) / 0.36)) * (0.6 + 0.4 * v)
      if (line * mask > B4[(y & 3) * 4 + (x & 3)]! + 0.06) px[y * W + x] = I
    }
  }
  o.putImageData(img, 0, 0)
}

export interface FlowRect { x: number; y: number; w: number; h: number }

/**
 * A slow, flowing dither field in brand ink on paper, one canvas pixel per dither cell. Soft blooms
 * drift through it; `mask(u, v)` thins it where text sits, and each rect in `shadows` gets a dense
 * dithered drop shadow (in canvas pixels) so panels lift off the field without any blur or glass.
 */
export function ditherFlow(
  target: HTMLCanvasElement, t: number, shift: number, ink: number[], paper: number[],
  mask: (u: number, v: number) => number, shadows: FlowRect[] = [],
) {
  const W = target.width, H = target.height, o = target.getContext('2d')!
  const img = o.createImageData(W, H), px = new Uint32Array(img.data.buffer)
  const I = rgba32(ink), P = rgba32(paper)
  for (let y = 0; y < H; y++) {
    const v = y / H
    for (let x = 0; x < W; x++) {
      const u = x / W, s = u * 1.6 + shift
      const a = Math.sin(s * 3.1 + t * 0.32 + Math.sin(v * 2.4 - t * 0.21) * 1.5)
      const b = Math.cos(v * 2.9 - t * 0.26 + s * 1.4)
      const l = 0.5 + 0.5 * a * b // 0..1
      let d = Math.max(0, (l - 0.34) / 0.66)
      d = Math.pow(d, 1.8) * 0.5 * mask(u, v)
      for (const r of shadows) {
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) { d = Math.max(d, 0.62); break }
      }
      px[y * W + x] = d > B4[(y & 3) * 4 + (x & 3)]! ? I : P
    }
  }
  o.putImageData(img, 0, 0)
}
