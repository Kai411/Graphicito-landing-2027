const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const bayer4 = (x: number, y: number) => (BAYER4[(y & 3) * 4 + (x & 3)]! + 0.5) / 16
const to255 = (c: number[]) => c.map(v => Math.round(v * 255))

function seeded(seed: number) {
  let s = seed * 9301 + 49297
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 }
}

/** Two-ink ordered dither of whatever is drawn on `source`, written into `target`. */
export function ditherInto(source: HTMLCanvasElement, target: HTMLCanvasElement, cell: number, ink: number[], paper: number[]) {
  const w = target.width, h = target.height
  const sctx = source.getContext('2d')!, tctx = target.getContext('2d')!
  const src = sctx.getImageData(0, 0, w, h).data
  const out = tctx.createImageData(w, h)
  const a = to255(ink), b = to255(paper)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const bx = Math.floor(x / cell), by = Math.floor(y / cell)
      const si = (Math.min(h - 1, by * cell + (cell >> 1)) * w + Math.min(w - 1, bx * cell + (cell >> 1))) * 4
      const l = (src[si]! * 0.299 + src[si + 1]! * 0.587 + src[si + 2]! * 0.114) / 255
      const c = l > bayer4(bx, by) ? b : a
      const i = (y * w + x) * 4
      out.data[i] = c[0]!; out.data[i + 1] = c[1]!; out.data[i + 2] = c[2]!; out.data[i + 3] = 255
    }
  }
  tctx.putImageData(out, 0, 0)
}

/** Grey wireframe of a website, an app screen or a phone, used until real screenshots are added. */
export function drawStandIn(canvas: HTMLCanvasElement, kind: 'web' | 'app' | 'chip', seed: number) {
  const w = canvas.width, h = canvas.height, o = canvas.getContext('2d')!, r = seeded(seed)
  const g = o.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#f4f4f4'); g.addColorStop(1, '#b8b8b8'); o.fillStyle = g; o.fillRect(0, 0, w, h)
  if (kind === 'web') {
    o.fillStyle = '#fff'; o.fillRect(16, 16, w - 32, h - 26)
    o.fillStyle = '#8a8a8a'; o.fillRect(16, 16, w - 32, 10)
    o.fillStyle = '#2e2e2e'; o.fillRect(28, 38, 70 + r() * 40, 10); o.fillRect(28, 52, 50 + r() * 40, 10)
    o.fillStyle = '#777'; o.fillRect(28, 74, 64, 38); o.fillStyle = '#a8a8a8'; o.fillRect(100, 74, 64, 38)
    o.fillStyle = '#555'; o.fillRect(28, 120, 36, 7)
    const rg = o.createRadialGradient(w * 0.74, h * 0.34, 2, w * 0.74, h * 0.34, 50)
    rg.addColorStop(0, '#3a3a3a'); rg.addColorStop(1, 'rgba(58,58,58,0)'); o.fillStyle = rg; o.fillRect(0, 0, w, h)
  } else if (kind === 'app') {
    o.fillStyle = '#2a2a2a'; o.fillRect(72, 10, 56, 130); o.fillStyle = '#f4f4f4'; o.fillRect(77, 20, 46, 110)
    o.fillStyle = '#666'; o.fillRect(82, 26, 36, 26); o.fillStyle = '#999'
    for (let k = 0; k < 5; k++) o.fillRect(82, 58 + k * 12, 20 + r() * 14, 6)
    o.fillStyle = '#444'; o.fillRect(82, 118, 36, 7)
    o.fillStyle = '#d0d0d0'; o.fillRect(16, 36, 40, 76); o.fillRect(144, 46, 40, 66)
  } else {
    o.fillStyle = '#1e1e1e'; o.fillRect(0, 0, w, h); o.fillStyle = '#f2f2f2'; o.fillRect(5, 8, w - 10, h - 16)
    o.fillStyle = '#555'; o.fillRect(10, 14, w - 20, 22); o.fillStyle = '#9a9a9a'
    for (let j = 0; j < 5; j++) o.fillRect(10, 44 + j * 12, 14 + r() * 26, 6)
    o.fillStyle = '#333'; o.fillRect(10, h - 22, w - 20, 8)
  }
}

/** Draw an image into a canvas with object-fit: cover and an optional object-position ("50% 0%"). */
export function drawCover(canvas: HTMLCanvasElement, img: HTMLImageElement, focus = '50% 50%') {
  const w = canvas.width, h = canvas.height, ctx = canvas.getContext('2d')!
  const [fx = 50, fy = 50] = focus.split(/\s+/).map(v => parseFloat(v))
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * s, dh = img.naturalHeight * s
  ctx.drawImage(img, (w - dw) * fx / 100, (h - dh) * fy / 100, dw, dh)
}

/** A tile that fades from solid at the bottom to nothing at the top in dithered cells, as a picture. */
export function ditherFade(cols: number, rows: number, ink: string): string {
  const cell = 8 // drawn at twice its 4px size, so it stays crisp on dense screens
  const canvas = document.createElement('canvas')
  canvas.width = cols * cell
  canvas.height = rows * cell
  const o = canvas.getContext('2d')!
  o.fillStyle = ink
  for (let y = 0; y < rows; y++) {
    const t = (y + 0.5) / rows
    const dense = t * t * (3 - 2 * t)
    for (let x = 0; x < cols; x++) if (dense > bayer4(x, y)) o.fillRect(x * cell, y * cell, cell, cell)
  }
  return canvas.toDataURL()
}
