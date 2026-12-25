/** Small helpers shared by the First light scenes. Colours are [r, g, b] in 0..1. */
export type Vec3 = [number, number, number]

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b)
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix3 = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => mix(v, b[i]!, t)) as Vec3
export const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as Vec3
/** How far to move this frame towards a target at `rate` per second, whatever the frame rate. */
export const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate)

export interface Uniforms { [name: string]: WebGLUniformLocation | null }

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`

/** Compile a full-view fragment shader and look up its uniforms. */
export function program(g: WebGL2RenderingContext, frag: string): { p: WebGLProgram; u: Uniforms } {
  const p = g.createProgram()!
  for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, frag]] as const) {
    const s = g.createShader(type)!
    g.shaderSource(s, src)
    g.compileShader(s)
    if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) console.error(g.getShaderInfoLog(s))
    g.attachShader(p, s)
  }
  g.bindAttribLocation(p, 0, 'a')
  g.linkProgram(p)
  const u: Uniforms = {}
  for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) ?? 0; i < n; i++) {
    const { name } = g.getActiveUniform(p, i)!
    u[name.replace(/\[0\]$/, '')] = g.getUniformLocation(p, name)
  }
  return { p, u }
}

/** One triangle that covers the view, on attribute 0. */
export function fullView(g: WebGL2RenderingContext) {
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
  g.enableVertexAttribArray(0)
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
}
