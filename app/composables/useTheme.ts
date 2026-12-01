export type ThemeMode = 'system' | 'light' | 'dark'
export interface Palette { paper: number[]; brand: number[]; steel: number[]; ink: number[]; dark: number }

const MODES: ThemeMode[] = ['system', 'light', 'dark']
const palette: Palette = { paper: [1, 1, 1], brand: [0.8, 0.1, 0.15], steel: [0.4, 0.44, 0.47], ink: [0, 0, 0], dark: 0 }

function hex3(v: string): number[] {
  v = v.trim()
  if (!v.startsWith('#')) return [0, 0, 0]
  if (v.length === 4) v = '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]
  return [1, 3, 5].map(i => parseInt(v.substr(i, 2), 16) / 255)
}

let started = false

/** Theme mode (persisted) plus the live palette, read back from the CSS tokens for canvas and WebGL use. */
export function useTheme() {
  const mode = useState<ThemeMode>('theme-mode', () => 'system')
  const paletteVersion = useState('palette-version', () => 0)

  function readPalette() {
    const cs = getComputedStyle(document.documentElement)
    palette.paper = hex3(cs.getPropertyValue('--paper'))
    palette.brand = hex3(cs.getPropertyValue('--brand'))
    palette.steel = hex3(cs.getPropertyValue('--steel'))
    palette.ink = hex3(cs.getPropertyValue('--ink'))
    const p = palette.paper
    palette.dark = 0.2126 * p[0]! + 0.7152 * p[1]! + 0.0722 * p[2]! < 0.3 ? 1 : 0
    paletteVersion.value++
  }

  function apply() {
    const root = document.documentElement
    if (mode.value === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', mode.value)
    readPalette()
  }

  function cycle() {
    mode.value = MODES[(MODES.indexOf(mode.value) + 1) % MODES.length]!
    try { localStorage.setItem('g-theme', mode.value) } catch {}
    apply()
  }

  function start() {
    if (started || !import.meta.client) return
    started = true
    try {
      const saved = localStorage.getItem('g-theme') as ThemeMode | null
      if (saved && MODES.includes(saved)) mode.value = saved
    } catch {}
    apply()
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readPalette)
  }

  /** True when the page is currently dark, whether chosen or inherited from the system. */
  const isDark = computed(() => { void paletteVersion.value; return palette.dark === 1 })

  /** Flip to the opposite of what is showing now, and remember it. */
  function toggle() {
    mode.value = isDark.value ? 'light' : 'dark'
    try { localStorage.setItem('g-theme', mode.value) } catch {}
    apply()
  }

  return { mode, palette, paletteVersion, isDark, cycle, toggle, start, readPalette }
}
