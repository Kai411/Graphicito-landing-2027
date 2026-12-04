// Small animated greyscale scenes, one per service, drawn at low resolution and then dithered to
// two inks by ServiceScene.vue. Tone does the work: gradients and soft shadows become dither
// density, so flat shapes read with depth. Dark = ink, light = paper.

export const SCENE_W = 280
export const SCENE_H = 210
export const SCENE_COUNT = 4

type C = CanvasRenderingContext2D

function rr(o: C, x: number, y: number, w: number, h: number, r: number) {
  o.beginPath()
  o.moveTo(x + r, y)
  o.arcTo(x + w, y, x + w, y + h, r)
  o.arcTo(x + w, y + h, x, y + h, r)
  o.arcTo(x, y + h, x, y, r)
  o.arcTo(x, y, x + w, y, r)
  o.closePath()
}
function fillRR(o: C, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  rr(o, x, y, w, h, r); o.fillStyle = fill; o.fill()
}
function lin(o: C, x0: number, y0: number, x1: number, y1: number, a: string, b: string) {
  const g = o.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g
}
function ground(o: C) {
  o.fillStyle = lin(o, 0, 0, 0, SCENE_H, '#f6f6f6', '#cfcfcf'); o.fillRect(0, 0, SCENE_W, SCENE_H)
}
function shadow(o: C, cx: number, cy: number, rx: number, ry: number, a = 0.55) {
  o.save(); o.translate(cx, cy); o.scale(1, ry / rx)
  const g = o.createRadialGradient(0, 0, 0, 0, 0, rx)
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)')
  o.fillStyle = g; o.beginPath(); o.arc(0, 0, rx, 0, Math.PI * 2); o.fill(); o.restore()
}
function cursor(o: C, x: number, y: number, s = 1) {
  o.save(); o.translate(x, y); o.scale(s, s)
  o.beginPath(); o.moveTo(0, 0); o.lineTo(0, 17); o.lineTo(4.5, 13); o.lineTo(8, 20); o.lineTo(11, 18.6); o.lineTo(7.6, 12); o.lineTo(13, 12); o.closePath()
  o.fillStyle = '#000'; o.fill(); o.lineWidth = 1.6; o.strokeStyle = '#fff'; o.stroke(); o.restore()
}
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Web development: a browser whose layout reflows, a cursor at work. */
function web(o: C, t: number) {
  ground(o)
  const b = Math.sin(t * 1.2) * 3
  shadow(o, 140, 192, 118, 13)
  fillRR(o, 36, 22 + b, 208, 156, 9, '#ffffff')
  rr(o, 36, 22 + b, 208, 18, 9); o.fillStyle = '#1a1a1a'; o.fill(); o.fillRect(36, 31 + b, 208, 9)
  o.fillStyle = '#ffffff'; [48, 57, 66].forEach(x => { o.beginPath(); o.arc(x, 31 + b, 2.4, 0, 7); o.fill() })
  fillRR(o, 86, 27 + b, 120, 8, 4, '#3a3a3a')
  fillRR(o, 50, 52 + b, 116, 50, 5, lin(o, 50, 52, 166, 102, '#1e1e1e', '#7a7a7a'))
  ;[[176, 58, 54], [176, 69, 42], [176, 80, 48]].forEach(([x, y, w]) => fillRR(o, x!, y! + b, w!, 6, 3, '#9a9a9a'))
  fillRR(o, 176, 91 + b, 34, 10, 5, '#1a1a1a')
  const tones = [['#5a5a5a', '#b5b5b5'], ['#2a2a2a', '#8a8a8a'], ['#7a7a7a', '#d0d0d0']]
  for (let k = 0; k < 3; k++) {
    const h = 34 + Math.sin(t * 1.5 + k * 1.9) * 12
    fillRR(o, 50 + k * 64, 112 + b, 56, h, 5, lin(o, 0, 112, 0, 112 + h, tones[k]![0]!, tones[k]![1]!))
  }
  cursor(o, 150 + Math.sin(t * 0.8) * 46, 122 + Math.cos(t * 1.1) * 22 + b, 1.1)
}

/** Mobile apps: a phone with a live feed, a second phone behind it. */
function mobile(o: C, t: number) {
  ground(o)
  const b = Math.sin(t * 1.1) * 3
  shadow(o, 150, 194, 100, 12)
  o.save(); o.translate(96, 112); o.rotate(-0.2)
  fillRR(o, -36, -68, 72, 136, 13, lin(o, 0, -68, 0, 68, '#b8b8b8', '#7a7a7a'))
  fillRR(o, -31, -62, 62, 124, 9, '#e6e6e6')
  for (let k = 0; k < 3; k++) fillRR(o, -25, -50 + k * 36, 50, 28, 5, '#bdbdbd')
  o.restore()
  const x = 128, y = 18 + b, w = 92, h = 176
  fillRR(o, x, y, w, h, 16, '#141414')
  fillRR(o, x + 5, y + 5, w - 10, h - 10, 12, '#fbfbfb')
  o.save(); rr(o, x + 5, y + 5, w - 10, h - 10, 12); o.clip()
  const off = (t * 22) % 42
  for (let k = -1; k < 6; k++) {
    const cy = y + 26 + k * 42 - off
    fillRR(o, x + 12, cy, w - 24, 34, 6, '#e2e2e2')
    fillRR(o, x + 17, cy + 5, 24, 24, 5, lin(o, 0, cy, 0, cy + 29, '#2a2a2a', '#7a7a7a'))
    fillRR(o, x + 46, cy + 9, 30, 5, 2.5, '#8a8a8a'); fillRR(o, x + 46, cy + 19, 20, 5, 2.5, '#b0b0b0')
  }
  o.fillStyle = '#fbfbfb'; o.fillRect(x + 5, y + 5, w - 10, 16)
  o.restore()
  fillRR(o, x + w / 2 - 15, y + 9, 30, 7, 3.5, '#141414')
  const p = 1 + Math.sin(t * 3) * 0.08
  o.beginPath(); o.arc(x + w - 22, y + h - 26, 11 * p, 0, 7); o.fillStyle = '#1a1a1a'; o.fill()
  fillRR(o, x + w / 2 - 16, y + h - 11, 32, 3, 1.5, '#9a9a9a')
}

/** UI/UX design: exploded layers, a component dragged into place. */
function uiux(o: C, t: number) {
  ground(o)
  const e = 12 + Math.sin(t * 0.9) * 5
  shadow(o, 150, 194, 120, 12, 0.45)
  const L = [{ c: '#cfcfcf' }, { c: '#9a9a9a' }, { c: '#ffffff' }]
  L.forEach((l, k) => {
    const lx = 40 + k * e * 1.7, ly = 34 + k * e
    fillRR(o, lx + 6, ly + 8, 150, 108, 9, 'rgba(0,0,0,0.28)')
    fillRR(o, lx, ly, 150, 108, 9, l.c)
    if (k === 0) { o.setLineDash([4, 4]); o.lineWidth = 1.5; o.strokeStyle = '#555'; rr(o, lx + 8, ly + 8, 134, 92, 6); o.stroke(); o.setLineDash([]) }
  })
  const tx = 40 + 2 * e * 1.7, ty = 34 + 2 * e
  o.fillStyle = '#c4c4c4'
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) o.fillRect(tx + 12 + i * 16, ty + 12 + j * 16, 1.6, 1.6)
  o.setLineDash([3, 3]); o.lineWidth = 1.2; o.strokeStyle = '#8a8a8a'
  rr(o, tx + 14, ty + 64, 56, 22, 6); o.stroke(); rr(o, tx + 80, ty + 64, 56, 22, 6); o.stroke(); o.setLineDash([])
  fillRR(o, tx + 14, ty + 16, 122, 36, 6, lin(o, 0, ty + 16, 0, ty + 52, '#3a3a3a', '#9a9a9a'))
  const u = smooth(Math.sin(t * 1.2) * 0.5 + 0.5)
  const bx = tx + 14 + u * 66, by = ty + 64 - Math.sin(u * Math.PI) * 14
  fillRR(o, bx + 3, by + 5, 56, 22, 6, 'rgba(0,0,0,0.3)')
  fillRR(o, bx, by, 56, 22, 6, '#141414')
  cursor(o, bx + 40, by + 12, 1.1)
}

/** E-commerce: a product, a pulsing buy button, items flying into the cart. */
function shop(o: C, t: number) {
  ground(o)
  shadow(o, 120, 196, 96, 11)
  fillRR(o, 44, 20, 136, 170, 11, '#ffffff')
  fillRR(o, 52, 28, 120, 94, 7, lin(o, 0, 28, 0, 122, '#eeeeee', '#bdbdbd'))
  shadow(o, 112, 108, 34, 6, 0.5)
  const sx = 112, sy = 72 + Math.sin(t * 1.6) * 3
  const g = o.createRadialGradient(sx - 10, sy - 12, 2, sx, sy, 32)
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#8a8a8a'); g.addColorStop(1, '#141414')
  o.fillStyle = g; o.beginPath(); o.arc(sx, sy, 30, 0, 7); o.fill()
  fillRR(o, 54, 132, 80, 7, 3.5, '#3a3a3a'); fillRR(o, 54, 144, 52, 6, 3, '#a0a0a0')
  fillRR(o, 134, 130, 36, 12, 6, '#1a1a1a')
  const pulse = 1 + Math.max(0, Math.sin(t * 2.6)) * 0.06
  o.save(); o.translate(112, 170); o.scale(pulse, pulse); fillRR(o, -56, -10, 112, 20, 10, '#141414'); o.restore()
  // cart
  const cx = 226, cy = 150
  o.lineWidth = 4; o.strokeStyle = '#141414'; o.lineJoin = 'round'
  o.beginPath(); o.moveTo(cx - 34, cy - 30); o.lineTo(cx - 26, cy - 30); o.lineTo(cx - 18, cy + 4); o.lineTo(cx + 18, cy + 4); o.lineTo(cx + 24, cy - 20); o.lineTo(cx - 22, cy - 20); o.stroke()
  o.fillStyle = '#141414'; [cx - 12, cx + 12].forEach(x => { o.beginPath(); o.arc(x, cy + 14, 4.5, 0, 7); o.fill() })
  const cyc = (t % 2.6) / 1.4
  if (cyc < 1) {
    const a = smooth(cyc), px = sx + (cx - sx) * a, py = sy + (cy - 16 - sy) * a - Math.sin(a * Math.PI) * 60
    const r = 12 * (1 - a * 0.55)
    const gg = o.createRadialGradient(px - r * 0.35, py - r * 0.4, 1, px, py, r)
    gg.addColorStop(0, '#ffffff'); gg.addColorStop(1, '#1a1a1a'); o.fillStyle = gg; o.beginPath(); o.arc(px, py, r, 0, 7); o.fill()
  }
  const land = (t % 2.6) - 1.4, bump = land > 0 && land < 0.3 ? 1 + Math.sin((land / 0.3) * Math.PI) * 0.4 : 1
  o.beginPath(); o.arc(cx + 22, cy - 34, 8 * bump, 0, 7); o.fillStyle = '#141414'; o.fill()
}

export const SCENES = [web, mobile, uiux, shop]
