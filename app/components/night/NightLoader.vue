<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The opening: first light on a night horizon under the company name. When the hero picture is ready
 * the horizon rises and takes the night with it, and the page is below. Night closes the page the same
 * way (NightFooter). It is plain CSS until then, so it plays from the first paint and waits for no
 * script. Once per visit; never for reduced motion or without JavaScript.
 */
const KEY = 'g-night-seen'
const MAX = 2500 // never hold anyone behind a slow picture
useHead({
  script: [{ innerHTML: `(function(){try{if(sessionStorage.getItem('${KEY}'))document.documentElement.setAttribute('data-night-seen','')}catch(e){}})()`, tagPosition: 'head' }],
  noscript: [{ innerHTML: '<style>.night .opening{display:none}</style>' }],
})

const visible = ref(true)
const lifting = ref(false)
const el = ref<HTMLElement | null>(null)

/** The hero pictures on show in this theme and layout. The hidden ones may never load. */
const heroPictures = () => [...document.querySelectorAll<HTMLImageElement>('#hero .hero-pic img')].filter(i => i.getClientRects().length)

onMounted(async () => {
  if (!el.value || getComputedStyle(el.value).display === 'none') { visible.value = false; return }
  const rise = el.value.getAnimations({ subtree: true }).map(a => a.finished)
  const ready = Promise.all([...rise, ...heroPictures().map(i => i.decode())]).catch(() => {})
  await Promise.race([ready, new Promise(r => setTimeout(r, MAX))])
  lifting.value = true
  try { sessionStorage.setItem(KEY, '1') } catch {}
})
const onEnd = (e: AnimationEvent) => { if (e.animationName === 'night-lift') visible.value = false }
</script>

<template>
  <div v-if="visible" ref="el" class="opening" :class="{ lifting }" role="status" aria-label="Loading" @animationend="onEnd">
    <div class="sky" aria-hidden="true">
      <div class="wrap"><div class="name-fit"><span class="name">{{ site.name }}</span></div></div>
    </div>
  </div>
</template>
