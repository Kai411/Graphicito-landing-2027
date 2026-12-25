<script setup lang="ts">
import { site } from '~/data/site'
import { SERVERS } from '~/utils/first-light/servers'

/** A planet that a simulated deploy crosses. Once it is live, any server on it can be taken down. */
defineEmits<{ cut: [i: number]; again: [] }>()
const s = site.infra
</script>

<template>
  <section id="infrastructure" aria-labelledby="f-inf" class="infra">
    <div class="itop">
      <h2 id="f-inf">{{ s.title }}</h2>
      <div v-for="c in s.columns" :key="c.title">
        <h3>{{ c.title }}</h3>
        <p>{{ c.body }}</p>
      </div>
    </div>
    <canvas aria-hidden="true" />
    <canvas class="wires" aria-hidden="true" />
    <div class="spots">
      <button v-for="(v, i) in SERVERS" :key="v.name" type="button" class="spot" data-cur="cut" :aria-label="`Take ${v.name} down`" @click="$emit('cut', i)"><span>{{ v.name }}</span></button>
    </div>
    <div class="sky" aria-hidden="true" />
    <div class="run">
      <p id="f-log" class="ilabel">Example deployment, simulated</p>
      <ol class="log" aria-labelledby="f-log">
        <li v-for="p in s.pipeline" :key="p.label" class="step"><strong>{{ p.label }}</strong><span class="det">{{ p.detail }}</span><i aria-hidden="true" /></li>
      </ol>
      <p class="tell" role="status" />
      <button type="button" class="btn line again" @click="$emit('again')">Deploy again</button>
    </div>
  </section>
</template>
