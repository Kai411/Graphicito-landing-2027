<script setup lang="ts">
import { FRAGMENT, MAX_GLASS, VERTEX } from '~/utils/stageShader'

/**
 * The fixed WebGL layer behind every transparent screen: a raymarched device stack, half real shading,
 * half ordered dither, which glides between per-section poses as you scroll. It also renders the
 * liquid-glass lensing for every registered LiquidGlass panel.
 */
const canvas = ref<HTMLCanvasElement | null>(null)
const { palette } = useTheme()
const { $gsap } = useNuxtApp()
let stop = () => {}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

onMounted(() => {
  const cv = canvas.value!
  const still = prefersReducedMotion()
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  const noGl = () => { document.documentElement.classList.add('no-gl'); loader.done('stage') }
  if (!gl) return noGl()

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    return s
  }
  const pr = gl.createProgram()!
  gl.attachShader(pr, compile(gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(pr)
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return noGl() }
  gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(pr, 'p')
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const names = ['R', 'T', 'M', 'OFF', 'SC', 'ROT', 'SEAM', 'EX', 'CO', 'CELL', 'DARK', 'PAPER', 'RED', 'STEEL', 'GR', 'GRR', 'GN', 'BEV', 'PULSE', 'GP'] as const
  const u = Object.fromEntries(names.map(n => [n, gl.getUniformLocation(pr, n)])) as Record<typeof names[number], WebGLUniformLocation | null>

  // Render below device resolution on purpose: the dither reads as pixels, and it keeps phones cool.
  let res = Math.min(1.25, (window.devicePixelRatio || 1) * 0.75), cell = 2, stacked = isStackedLayout()
  const radii = new WeakMap<HTMLElement, number>()
  // Size from the canvas's own CSS box, not innerWidth: innerWidth includes a classic scrollbar,
  // which would stretch the image and push the glass lens off its panel.
  let box = cv.getBoundingClientRect()
  // Resizing a canvas wipes it, so only touch the backing store when the pixel size really changes,
  // and redraw in the same task so a blank frame never reaches the screen. The canvas is sized to the
  // large viewport (h-lvh), so a phone's address bar sliding in and out doesn't resize it at all.
  const size = (redraw = true) => {
    res = Math.max(0.5, res)
    box = cv.getBoundingClientRect()
    stacked = isStackedLayout()
    const w = Math.max(1, Math.round(box.width * res)), h = Math.max(1, Math.round(box.height * res))
    if (w === cv.width && h === cv.height) return
    cv.width = w; cv.height = h
    cell = Math.max(1, Math.round(2 * res)); gl.viewport(0, 0, w, h)
    stage.glass.forEach(g => radii.delete(g.el))
    if (redraw && ready) draw(performance.now())
  }
  let ready = false
  size(false)
  const ro = new ResizeObserver(() => size())
  ro.observe(cv)

  let mx = 0, my = 0, tx = 0, ty = 0
  const onPointer = (e: PointerEvent) => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5 }
  addEventListener('pointermove', onPointer, { passive: true })

  if (still) stage.intro.off = 0
  else pageReady.then(() => $gsap.to(stage.intro, { off: 0, duration: 2.4, ease: 'power3.inOut', delay: 0.15 }))

  const cur = { ...DESKTOP_POSES[0]! }, tgt = { ...DESKTOP_POSES[0]! }
  const computeTarget = () => {
    const S = stacked ? STACKED_POSES : DESKTOP_POSES
    STAGE_KEYS.forEach(k => { tgt[k] = S[0]![k] })
    for (let i = 1; i < S.length; i++) {
      const e = ease(stage.progress[i] ?? 0)
      if (e > 0) STAGE_KEYS.forEach(k => { tgt[k] += (S[i]![k] - tgt[k]) * e })
    }
    // Services hover nudges only apply while the services screen is in charge.
    const w = (stage.progress[2] ?? 0) * (1 - (stage.progress[3] ?? 0))
    tgt.rx += stage.svc.rot * w; tgt.ex += stage.svc.ex * w; tgt.seam += stage.svc.seam * w
    // Infrastructure's run opens the stack while that screen is in charge.
    const wi = (stage.progress[3] ?? 0) * (1 - (stage.progress[4] ?? 0))
    tgt.rx += stage.inf.rot * wi; tgt.ex += stage.inf.ex * wi
  }
  const covered = () => stage.opaque.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 1 && r.bottom >= innerHeight - 1 })

  const gr = new Float32Array(MAX_GLASS * 4), grr = new Float32Array(MAX_GLASS), gp = new Float32Array(MAX_GLASS * 2)
  const uploadGlass = () => {
    let n = 0
    const sx = cv.width / box.width, sy = cv.height / box.height
    for (const g of stage.glass) {
      if (n >= MAX_GLASS) break
      if (stacked) break // glass is wide-layout only; phones scroll natively and the lens would lag
      const r = g.el.getBoundingClientRect()
      if (r.width < 1 || r.bottom < box.top || r.top > box.bottom) continue
      let rad = radii.get(g.el)
      if (rad === undefined) { rad = parseFloat(getComputedStyle(g.el).borderTopLeftRadius) || 0; radii.set(g.el, rad) }
      // canvas pixels, origin bottom-left, measured against the canvas box so lens and CSS rim coincide
      gr.set([(r.left - box.left) * sx, (box.bottom - r.bottom) * sy, r.width * sx, r.height * sy], n * 4)
      grr[n] = rad * sx
      gp[n * 2] = g.zoom ?? 0.93
      gp[n * 2 + 1] = (g.tint ?? 1) * (palette.dark ? 0.5 : 0.58)
      n++
    }
    gl.uniform4fv(u.GR, gr); gl.uniform1fv(u.GRR, grr); gl.uniform2fv(u.GP, gp); gl.uniform1f(u.GN, n); gl.uniform1f(u.BEV, 34 * sx)
  }

  const t0 = performance.now()
  let last = t0, slow = 0, frames = 0, firstFrame = false, contactIdx = -1, pulse = 0
  // Draw on GSAP's ticker, after Lenis (which is queued first) has scrolled the page this frame,
  // so glass rectangles are read at the same position the browser paints the panels.
  const draw = (now: number) => {
    gl.uniform2f(u.R, cv.width, cv.height)
    gl.uniform1f(u.T, still ? 2 : (now - t0) / 1000)
    gl.uniform2f(u.M, mx, my)
    gl.uniform2f(u.OFF, cur.ox, cur.oy); gl.uniform1f(u.SC, cur.sc); gl.uniform2f(u.ROT, cur.rx, cur.ry)
    gl.uniform1f(u.SEAM, cur.seam + stage.intro.off + mx * 0.2)
    gl.uniform1f(u.EX, Math.max(0, cur.ex)); gl.uniform1f(u.CO, Math.min(1, Math.max(0, cur.co)))
    gl.uniform1f(u.CELL, cell); gl.uniform1f(u.DARK, palette.dark)
    gl.uniform3fv(u.PAPER, palette.paper); gl.uniform3fv(u.RED, palette.brand); gl.uniform3fv(u.STEEL, palette.steel)
    gl.uniform1f(u.PULSE, pulse)
    uploadGlass()
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const frame = () => {
    const now = performance.now()
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (document.hidden || stage.held || covered()) return
    // Adaptive resolution: step down when more than half of the last 90 frames ran slow. Resize
    // before drawing, never after, so the frame that's painted is never a freshly cleared canvas.
    frames++; if (dt > 0.026) slow++
    if (frames === 90) { if (slow > 45 && res > 0.5) { res *= 0.8; size(false) } frames = 0; slow = 0 }
    computeTarget()
    // Contact screen: how far the glyph ripple has taken over the dither.
    if (contactIdx < 0) contactIdx = stage.sections.findIndex(s => s.id === 'contact')
    pulse = contactIdx > 0 ? ease(stage.progress[contactIdx] ?? 0) : 0
    const a = still ? 1 : 1 - Math.exp(-dt * 7)
    STAGE_KEYS.forEach(k => { cur[k] += (tgt[k] - cur[k]) * a })
    mx += (tx - mx) * (still ? 1 : 0.05); my += (ty - my) * (still ? 1 : 0.05)
    draw(now)
    if (!firstFrame) { firstFrame = true; loader.done('stage') }
  }
  ready = true
  $gsap.ticker.add(frame)

  stop = () => {
    $gsap.ticker.remove(frame)
    ro.disconnect()
    removeEventListener('pointermove', onPointer)
  }
})
onBeforeUnmount(() => stop())
</script>

<template>
  <canvas ref="canvas" aria-hidden="true" class="pointer-events-none fixed inset-x-0 top-0 z-0 block h-lvh w-full [image-rendering:pixelated]" />
</template>
