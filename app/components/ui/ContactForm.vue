<script setup lang="ts">
import { site } from '~/data/site'

/**
 * The contact form, shared by all three designs. Colours come from each page's tokens; a page can also
 * set --field-radius, --button-radius and --error (night.css does). The slot sits beside the button.
 * Errors sit beside their labels and the thank-you takes the form's own space, so the page below stays put.
 */
const c = site.contact.form
type Field = 'name' | 'email' | 'message'
const fields: Field[] = ['name', 'email', 'message']

const uid = useId()
const form = ref<HTMLFormElement | null>(null)
const done = ref<HTMLElement | null>(null)
const values = reactive({ name: '', email: '', message: '' })
const wrong = reactive<Record<Field, boolean>>({ name: false, email: false, message: false })
const state = ref<'idle' | 'sending' | 'failed' | 'sent'>('idle')
// Until the script is running, the browser would submit the form itself and put the message in the URL.
const ready = ref(false)
onMounted(() => { ready.value = true })

const isWrong = (f: Field) => {
  const v = values[f].trim()
  return f === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(v) : !v
}
/** Once a field is marked wrong, clear it as soon as it's right. */
const recheck = (f: Field) => { if (wrong[f]) wrong[f] = isWrong(f) }

/** A long message scrolls inside its box, not the page behind it. */
function onMessage(e: Event) {
  const el = e.target as HTMLElement
  el.toggleAttribute('data-lenis-prevent', el.scrollHeight > el.clientHeight)
  recheck('message')
}

const mailto = computed(() => `mailto:${site.email}?subject=${encodeURIComponent(`Project brief from ${values.name.trim()}`)}&body=${encodeURIComponent(values.message.trim())}`)

async function submit() {
  if (state.value === 'sending') return
  for (const f of fields) wrong[f] = isWrong(f)
  const first = fields.find(f => wrong[f])
  if (first) { form.value?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return }
  state.value = 'sending'
  try {
    await sendBrief({ name: values.name.trim(), email: values.email.trim(), message: values.message.trim() })
    state.value = 'sent'
    await nextTick()
    done.value?.focus({ preventScroll: true })
  } catch {
    state.value = 'failed'
  }
}

async function again() {
  values.message = ''
  state.value = 'idle'
  await nextTick()
  form.value?.querySelector<HTMLElement>('[name="message"]')?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="brief">
    <form ref="form" novalidate :class="{ gone: state === 'sent' }" :aria-busy="state === 'sending'" @submit.prevent="submit">
      <div v-for="f in fields" :key="f" :class="{ wide: f === 'message' }">
        <div class="top">
          <label :for="`${uid}-${f}`">{{ c[f].label }}</label>
          <span v-if="wrong[f]" :id="`${uid}-${f}-error`" class="error">{{ c[f].error }}</span>
        </div>
        <textarea
          v-if="f === 'message'" :id="`${uid}-${f}`" v-model="values[f]" :name="f" rows="4" maxlength="5000" required data-cur="text"
          :aria-invalid="wrong[f]" :aria-describedby="wrong[f] ? `${uid}-${f}-error` : undefined" @input="onMessage"
        />
        <input
          v-else :id="`${uid}-${f}`" v-model="values[f]" :name="f" :type="f === 'email' ? 'email' : 'text'" :autocomplete="f" maxlength="200" required data-cur="text"
          :aria-invalid="wrong[f]" :aria-describedby="wrong[f] ? `${uid}-${f}-error` : undefined" @input="recheck(f)"
        >
      </div>
      <div class="acts">
        <button type="submit" class="send" :disabled="!ready" :aria-disabled="state === 'sending'">{{ state === 'sending' ? c.sending : c.send }}</button>
        <div class="beside" :class="{ failed: state === 'failed' }">
          <span role="alert"><template v-if="state === 'failed'">{{ c.failed }} <a :href="mailto">{{ c.failedLink }}</a>.</template></span>
          <slot v-if="state !== 'failed'" />
        </div>
      </div>
    </form>
    <div v-if="state === 'sent'" ref="done" class="done" tabindex="-1" role="status">
      <strong>{{ c.sentTitle }}</strong>
      <span>{{ c.sentBody }} {{ values.email.trim() }}.</span>
      <button type="button" class="more" @click="again">{{ c.again }}</button>
    </div>
  </div>
</template>

<style scoped>
.brief { display: grid; width: 100%; font-size: 1rem; line-height: 1.4; }
.brief > * { grid-area: 1 / 1; }
form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 16px; }
.gone { visibility: hidden; }
.wide, .acts { grid-column: 1 / -1; }
.top { display: flex; flex-wrap: wrap; column-gap: 10px; margin-bottom: 6px; font-size: 0.9375rem; }
label { font-weight: 500; }
.error { color: var(--error, var(--brand)); }
/* 16px text or larger: anything smaller makes an iPhone zoom in on focus. */
input, textarea { display: block; box-sizing: border-box; width: 100%; min-height: 50px; padding: 12px 14px; border: 1.5px solid color-mix(in srgb, var(--ink) 48%, var(--paper)); border-radius: var(--field-radius, 14px); background: var(--paper); color: var(--ink); font: inherit; transition: border-color 0.2s; }
textarea { resize: none; }
@media (hover: hover) { input:hover, textarea:hover { border-color: var(--ink); } }
:is(input, textarea)[aria-invalid="true"] { border-color: var(--error, var(--brand)); }
:is(input, textarea):focus-visible { outline-offset: 0; }
input:-webkit-autofill { -webkit-text-fill-color: var(--ink); box-shadow: inset 0 0 0 60px var(--paper); caret-color: var(--ink); }
.acts { display: flex; align-items: center; gap: 12px 24px; }
.beside { min-width: 0; font-size: 0.9375rem; }
.send, .more { display: inline-flex; flex: none; align-items: center; justify-content: center; min-height: 52px; padding: 0 26px; border: 1.5px solid transparent; border-radius: var(--button-radius, 999px); font: inherit; font-weight: 600; line-height: 1; cursor: pointer; transition: transform 0.2s; }
.send { min-width: 9.2em; background: var(--brand); color: var(--on-brand); }
.more { margin-top: 18px; border-color: currentColor; }
@media (hover: hover) { .send:hover, .more:hover { transform: translateY(-2px); } }
.send:active, .more:active, .send[aria-disabled="true"] { transform: none; }
.send[aria-disabled="true"] { cursor: progress; opacity: 0.7; }
.done { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 8px; outline: none; }
.done strong { font-size: 1.5rem; font-weight: 600; line-height: 1.2; letter-spacing: -0.02em; }
.done span { overflow-wrap: anywhere; }
@media (max-width: 30rem) {
  form { grid-template-columns: minmax(0, 1fr); }
  .acts { flex-direction: column; align-items: flex-start; }
  .beside:not(:has(a)) { display: none; }
  .failed { order: -1; }
}
@media (prefers-reduced-motion: reduce) { .send, .more { transition: none; } }
</style>
