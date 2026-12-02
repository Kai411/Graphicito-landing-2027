<script setup lang="ts">
/**
 * Liquid glass panel, wide layouts only. The lensing is real: DitherStage refracts the 3D scene
 * inside this element's rectangle (magnified centre, rim bending outward, thinned dither, specular
 * edge). This component adds only the rim highlight and depth in CSS. No backdrop blur anywhere.
 *
 * On phones and portrait screens the panel is a plain block: text sits below the 3D object instead
 * of over it, and native touch scrolling would make a WebGL lens trail behind the panel.
 */
const props = withDefaults(defineProps<{
  as?: string
  /** Below 1 magnifies the scene behind it (a loupe). Panels use 0.93. */
  zoom?: number
  /** Legibility tint: 1 for panels that hold text, near 0 for a clear lens. */
  tint?: number
  /** No built-in padding or radius: the caller styles the shape (capsules, lenses). */
  bare?: boolean
}>(), { as: 'div', zoom: 0.93, tint: 1, bare: false })
const el = ref<HTMLElement | null>(null)
const { registerGlass, unregisterGlass } = useStage()
onMounted(() => { if (el.value) registerGlass(el.value, { zoom: props.zoom, tint: props.tint }) })
onBeforeUnmount(() => { if (el.value) unregisterGlass(el.value) })
</script>

<template>
  <component
    :is="as"
    ref="el"
    :class="bare ? 'lg relative box-border' : 'lg relative box-border rounded-(--gr) p-(--gpad) [--gpad:clamp(32px,3.6vw,56px)] [--gr:32px] stacked:[--gpad:0px] stacked:[--gr:0px]'"
  >
    <slot />
  </component>
</template>

<style>
/* Rim light: a 1.25px gradient ring cut out with a mask, brightest top-left like the shader's specular. */
@media (min-width: 48rem) and (min-aspect-ratio: 19/20) {
  .lg {
    box-shadow: inset 0 1px 0 var(--lg-inner), inset 0 -1px 0 color-mix(in srgb, var(--lg-inner) 40%, transparent), 0 30px 80px -30px var(--lg-shadow);
  }
  .lg::before {
    content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.25px; pointer-events: none;
    background: linear-gradient(135deg, var(--lg-edge-hi), var(--lg-edge-lo) 32%, transparent 52%, var(--lg-edge-lo) 78%, var(--lg-edge-mid));
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  }
  /* Without WebGL there is nothing to refract, so fall back to a quiet tint. */
  html.no-gl .lg { background: var(--lg-fallback); }
}
@media (min-width: 48rem) and (min-aspect-ratio: 19/20) and (prefers-reduced-transparency: reduce) {
  .lg { background: var(--paper); }
}
</style>
