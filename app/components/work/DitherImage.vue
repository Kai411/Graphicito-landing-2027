<script setup lang="ts">
/**
 * Two-ink dithered rendering (brand red on paper) of a project screenshot, or of a grey wireframe
 * stand-in when there is no screenshot. Redraws when the theme changes.
 */
const props = withDefaults(defineProps<{
  src?: string
  focus?: string
  kind?: 'web' | 'app' | 'chip'
  seed?: number
  cell?: number
  width?: number
  height?: number
}>(), { kind: 'web', seed: 1, cell: 1, width: 200, height: 150 })

const el = ref<HTMLCanvasElement | null>(null)
const { palette, paletteVersion } = useTheme()
const url = props.src ? asset(props.src) : ''
let img: HTMLImageElement | null = null

function draw() {
  const target = el.value
  if (!target) return
  const off = document.createElement('canvas'); off.width = props.width; off.height = props.height
  const standIn = () => drawStandIn(off, props.kind, props.seed)
  if (img?.complete && img.naturalWidth) drawCover(off, img, props.focus); else standIn()
  try { ditherInto(off, target, props.cell, palette.brand, palette.paper) }
  catch { standIn(); ditherInto(off, target, props.cell, palette.brand, palette.paper) } // cross-origin image
}

onMounted(() => {
  if (url) {
    img = new Image()
    img.decoding = 'async'
    img.onload = draw
    img.onerror = () => { img = null; draw() }
    img.src = url
  }
  draw()
})
watch(paletteVersion, draw)
</script>

<template>
  <canvas ref="el" :width="width" :height="height" aria-hidden="true" class="block [image-rendering:pixelated]" />
</template>
