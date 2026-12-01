<script setup lang="ts">
/**
 * Liquid glass panel. The lensing is real: DitherStage refracts the 3D scene inside this element's
 * rectangle (magnified centre, rim bending outward, thinned dither, specular edge). This component
 * only adds the rim highlight and depth in CSS. No backdrop blur anywhere.
 *
 * `mobileOnly` keeps it plain on wide screens, where the text already sits clear of the 3D object.
 */
const props = withDefaults(defineProps<{ mobileOnly?: boolean; as?: string }>(), { mobileOnly: false, as: 'div' })
const el = ref<HTMLElement | null>(null)
const { registerGlass, unregisterGlass } = useStage()
onMounted(() => { if (el.value) registerGlass(el.value, props.mobileOnly) })
onBeforeUnmount(() => { if (el.value) unregisterGlass(el.value) })
</script>

<template>
  <component
    :is="as"
    ref="el"
    class="lg relative box-border [--gpad:clamp(22px,2.6vw,36px)] [--gr:28px] stacked:gap-[18px] stacked:[--gpad:20px] stacked:[--gr:22px]"
    :class="mobileOnly ? 'lg-m stacked:rounded-(--gr) stacked:p-(--gpad)' : 'lg-on rounded-(--gr) p-(--gpad)'"
  >
    <slot />
  </component>
</template>

<style>
/* Rim light: a 1.25px gradient ring cut out with a mask, brightest top-left like the shader's specular. */
.lg-on, .lg-m { --lg-ring: linear-gradient(135deg, var(--lg-edge-hi), var(--lg-edge-lo) 32%, transparent 52%, var(--lg-edge-lo) 78%, var(--lg-edge-mid)); }
.lg-on { box-shadow: inset 0 1px 0 var(--lg-inner), inset 0 -1px 0 color-mix(in srgb, var(--lg-inner) 40%, transparent), 0 30px 80px -30px var(--lg-shadow); }
.lg-on::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.25px; pointer-events: none;
  background: var(--lg-ring);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
}
@media (max-width: 47.99rem), (max-aspect-ratio: 19/20) {
  .lg-m { box-shadow: inset 0 1px 0 var(--lg-inner), 0 30px 80px -30px var(--lg-shadow); }
  .lg-m::before {
    content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1.25px; pointer-events: none;
    background: var(--lg-ring);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  }
  html.no-gl .lg-m { background: var(--lg-fallback); }
}
/* Without WebGL there is nothing to refract, so fall back to a quiet tint. */
html.no-gl .lg-on { background: var(--lg-fallback); }
@media (prefers-reduced-transparency: reduce) {
  .lg-on { background: var(--paper); }
  @media (max-width: 47.99rem), (max-aspect-ratio: 19/20) { .lg-m { background: var(--paper); } }
}
</style>
