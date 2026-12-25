<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The contact form in a drawer: from the right on wide screens, up from the bottom on phones. A native
 * <dialog>, so the browser keeps focus inside, closes on Esc and gives focus back to the button. What is
 * typed is kept when it closes. `look` picks the light at its foot, which rises once a brief is sent:
 * `dither` for the main site, `dawn` for the night designs.
 */
const props = defineProps<{ look: 'dither' | 'dawn' }>()
const open = defineModel<boolean>('open', { required: true })
const c = site.contact

const dialog = ref<HTMLDialogElement | null>(null)
const scroller = ref<HTMLElement | null>(null)
const leaving = ref(false)
const sent = ref(false)
const round = ref(0) // a new number gives an empty form
const titleId = useId()

function enter() {
  const el = dialog.value!
  leaving.value = false
  if (!el.open) el.showModal()
  scroller.value!.scrollTop = 0
  // The height is only known once the dialog shows.
  if (props.look === 'dither') {
    const rows = Math.round(art.value!.offsetHeight / 4)
    dots.value = { maskImage: `url(${ditherFade(8, rows)})`, maskSize: `32px ${rows * 4}px` }
  }
  // With a touch keyboard, focusing a field would throw it over the drawer before anyone has looked.
  el.querySelector<HTMLElement>(isTouchPrimary() ? '.title' : '[name="name"]')?.focus({ preventScroll: true })
}
async function leave() {
  const el = dialog.value!
  if (!el.open) return
  leaving.value = true
  await nextTick()
  await Promise.allSettled(el.getAnimations({ subtree: true }).map(a => a.finished))
  if (!open.value) el.close()
}
watch(open, (is) => { if (is) enter(); else leave() })
/** Also runs when the browser closes the dialog by itself, as on a second Esc. */
function closed() {
  open.value = false
  leaving.value = false
  if (sent.value) { sent.value = false; round.value++ }
}

/** The page behind stays still: only what can scroll inside the drawer takes the wheel or the finger. */
function hold(e: Event) {
  for (let el = e.target as HTMLElement | null; el && el !== dialog.value; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return
  }
  if (e.cancelable) e.preventDefault()
}

const art = ref<HTMLElement | null>(null)
const dots = ref<Record<string, string>>()
onMounted(() => {
  const on = { passive: false }
  dialog.value!.addEventListener('wheel', hold, on)
  dialog.value!.addEventListener('touchmove', hold, on)
  if (open.value) enter()
})
</script>

<template>
  <dialog ref="dialog" class="drawer" :class="[look, { leaving, sent }]" :aria-labelledby="titleId" data-lenis-prevent @cancel.prevent="open = false" @close="closed">
    <div class="shade" @click="open = false" />
    <div class="panel">
      <div ref="scroller" class="scroller">
        <div class="content">
          <div ref="art" class="art" aria-hidden="true"><i :style="dots" /></div>
          <div class="top">
            <h2 :id="titleId" class="title" tabindex="-1">{{ c.cta.label }}</h2>
            <button type="button" class="x" :aria-label="c.form.close" @click="open = false">
              <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg>
            </button>
          </div>
          <div class="lead">{{ c.form.lead }}</div>
          <ContactForm :key="round" @sent="v => { sent = v }">
            <span class="or">{{ c.form.or }} <a :href="`mailto:${site.email}`">{{ site.email }}</a></span>
          </ContactForm>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.drawer { --ease: cubic-bezier(0.16, 1, 0.3, 1); position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: none; color: var(--ink); }
.drawer::backdrop { background: none; }
.shade { position: absolute; inset: 0; background: rgb(10 8 9 / 55%); animation: fade 0.4s ease-out both; }
.panel { --off: 105% 0; position: absolute; inset: 12px 12px 12px auto; width: min(560px, calc(100% - 24px)); overflow: hidden; border-radius: 28px; background: var(--paper); box-shadow: inset 0 0 0 1px var(--fog); animation: slide 0.6s var(--ease) both; }
.scroller { height: 100%; overflow: hidden auto; overscroll-behavior: contain; }
.content { position: relative; isolation: isolate; display: flex; box-sizing: border-box; min-height: 100%; flex-direction: column; overflow: clip; padding: 36px 40px 150px; }
.top { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.title { margin: 0; font-size: 2.5rem; line-height: 1.05; outline: none; }
.x { display: grid; flex: none; place-items: center; width: 48px; height: 48px; margin: -4px -10px 0 0; border: 0; border-radius: var(--button-radius, 999px); background: none; color: inherit; cursor: pointer; }
@media (hover: hover) { .x:hover { background: color-mix(in srgb, var(--ink) 12%, transparent); } }
.lead { max-width: 24em; margin: 12px 0 32px; font-size: 1.0625rem; line-height: 1.5; text-wrap: balance; color: var(--ink-2); }
.or a { text-decoration: underline; white-space: nowrap; }

/* The light at the foot. It only ever moves, so it is drawn once. */
.art { position: absolute; z-index: -1; inset: auto 0 0; height: 320px; pointer-events: none; animation: rise 1.1s 0.1s var(--ease) both; }
.art i { position: absolute; inset: 0; transform: translateY(58%); transition: transform 1.2s var(--ease); }
.sent .art i { transform: none; }
.dither .art i { background: var(--brand); mask-repeat: repeat-x; }
.dawn { --paper: #070818; }
.dawn .panel { border-radius: 16px; background: #0A0C24; }
.dawn .shade { background: rgb(4 5 14 / 66%); }
.dawn .art { container-type: size; }
.dawn .art i { --r: 150cqw; --haze: 100cqh;
  background: radial-gradient(circle calc(var(--r) + var(--haze)) at 50% calc(100% + var(--r)), #E9FBF6 calc(var(--r)), #E7FBF5 calc(var(--r) + 0.024 * var(--haze)), #E2FAF4 calc(var(--r) + 0.048 * var(--haze)), #DCF8F2 calc(var(--r) + 0.072 * var(--haze)), #D4F7F1 calc(var(--r) + 0.096 * var(--haze)), #CDF5F0 calc(var(--r) + 0.120 * var(--haze)), #C2F2F0 calc(var(--r) + 0.156 * var(--haze)), #B6EEF1 calc(var(--r) + 0.192 * var(--haze)), #A9E9F1 calc(var(--r) + 0.228 * var(--haze)), #9BE4F2 calc(var(--r) + 0.264 * var(--haze)), #8FDDF2 calc(var(--r) + 0.300 * var(--haze)), #85D5F2 calc(var(--r) + 0.332 * var(--haze)), #7ACAF3 calc(var(--r) + 0.364 * var(--haze)), #70BCF3 calc(var(--r) + 0.396 * var(--haze)), #66AEF4 calc(var(--r) + 0.428 * var(--haze)), #5C9FF4 calc(var(--r) + 0.460 * var(--haze)), #528EF3 calc(var(--r) + 0.492 * var(--haze)), #4779F1 calc(var(--r) + 0.524 * var(--haze)), #3C64ED calc(var(--r) + 0.556 * var(--haze)), #3351E8 calc(var(--r) + 0.588 * var(--haze)), #2C44E2 calc(var(--r) + 0.620 * var(--haze)), #263AD5FC calc(var(--r) + 0.656 * var(--haze)), #2032BEF5 calc(var(--r) + 0.692 * var(--haze)), #1C2BA2E9 calc(var(--r) + 0.728 * var(--haze)), #172586DB calc(var(--r) + 0.764 * var(--haze)), #14206FCC calc(var(--r) + 0.800 * var(--haze)), #101A59AC calc(var(--r) + 0.840 * var(--haze)), #0D134178 calc(var(--r) + 0.880 * var(--haze)), #0A0E2D3F calc(var(--r) + 0.920 * var(--haze)), #080A1E12 calc(var(--r) + 0.960 * var(--haze)), #07081800 calc(var(--r) + 1.000 * var(--haze))); }

.leaving .shade { animation: unfade 0.3s ease-in both; }
.leaving .panel { animation: leave 0.3s cubic-bezier(0.5, 0, 0.75, 0) both; }
@keyframes fade { from { opacity: 0; } }
@keyframes unfade { to { opacity: 0; } }
@keyframes slide { from { translate: var(--off); } }
@keyframes leave { to { translate: var(--off); } }
@keyframes rise { from { translate: 0 60%; } }

/* Phones: a sheet from the bottom, with the page still showing above it. */
@media (max-width: 47.99rem) {
  .panel { --off: 0 102%; inset: auto 0 0; width: 100%; height: auto; max-height: calc(100dvh - 28px); display: flex; border-radius: 24px 24px 0 0; }
  .dawn .panel { border-radius: 16px 16px 0 0; }
  .scroller { height: auto; flex: 1; }
  .content { padding: 24px 20px calc(88px + env(safe-area-inset-bottom, 0px)); }
  .title { font-size: 2rem; }
  .lead { margin: 6px 0 22px; font-size: 1rem; }
  .art { height: 180px; }
}
</style>
