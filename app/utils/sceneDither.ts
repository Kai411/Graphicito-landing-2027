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

  render(pos: number, t: number, ink: number[], paper: number[], edge: number[]) {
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
        const i = (y * W + sx) * 4
        const l = (src[i]! * 0.299 + src[i + 1]! * 0.587 + src[i + 2]! * 0.114) / 255
        px[y * W + x] = l > B8[row8 + (x & 7)]! ? P : I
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
