<script setup lang="ts">
import { site } from '~/data/site'

/**
 * One photograph: client work on three screens, which are the only light in the room. Wide layouts
 * set the text over the dark left side; phones put the picture above the text.
 */
const h = site.hero
const { isLight } = useNightTheme()
const pic = ref<HTMLElement | null>(null)
const { $gsap } = useNuxtApp()
let stop = () => {}
onMounted(() => {
  if (prefersReducedMotion() || isStackedLayout()) return
  const t = $gsap.to(pic.value, { yPercent: 9, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } })
  stop = () => { t.scrollTrigger?.kill(); t.kill() }
})
onBeforeUnmount(() => stop())
const clients = h.clients
</script>

<template>
  <section id="hero" aria-labelledby="n-hero" class="relative overflow-clip">
    <div class="relative flex min-h-[min(100svh,1100px)] items-end overflow-clip pt-[calc(var(--head)+32px)] pb-[clamp(36px,6vh,64px)] stacked:min-h-0 stacked:flex-col stacked:items-stretch stacked:pt-(--head) stacked:pb-10">
      <div ref="pic" class="absolute inset-0 stacked:relative stacked:inset-auto stacked:aspect-square stacked:max-h-[52svh] stacked:w-full">
        <picture v-for="mode in ['dark', 'light']" :key="mode" class="night-pic" :class="mode">
          <source media="(max-width: 47.99rem)" :srcset="asset(`/images/night/hero-${mode}-m.webp`)">
          <img
            :src="asset(`/images/night/hero-${mode}.webp`)"
            :alt="(mode === 'light') === isLight ? 'A laptop, a phone and a tall screen showing Maybank, Honda and Netflix sites built by Graphicito' : ''"
            :loading="mode === 'light' ? 'lazy' : undefined"
            :fetchpriority="mode === 'dark' ? 'high' : undefined"
            width="1920"
            height="1200"
            class="lights absolute inset-0 size-full object-cover object-[72%_50%]"
          >
        </picture>
      </div>
      <div class="wrap relative">
        <div class="flex flex-col items-start gap-6 stacked:gap-5 stacked:pt-7">
          <h1 id="n-hero" class="max-w-[7.6em]">{{ h.title }}</h1>
          <p class="t-lead max-w-[25rem]">{{ h.lead }}</p>
          <div class="flex flex-wrap gap-3">
            <NightButton :href="h.primary.href">{{ h.primary.label }}</NightButton>
            <NightButton :href="h.secondary.href" variant="ghost">{{ h.secondary.label }}</NightButton>
          </div>
        </div>
      </div>
    </div>
    <div class="relative border-b border-fog bg-paper">
      <p class="wrap py-[22px] text-[0.9375rem] leading-normal text-ink-2">
        {{ h.clientsLabel }} <span class="text-ink">{{ clients.slice(0, -1).join(', ') }} and {{ clients.at(-1) }}</span>
      </p>
    </div>
  </section>
</template>

<style scoped>
/* Only the current theme's picture is displayed, so the other one is never fetched. */
.night-pic.light { display: none; }
:root[data-night="light"] .night-pic.light { display: contents; }
:root[data-night="light"] .night-pic.dark { display: none; }
</style>
