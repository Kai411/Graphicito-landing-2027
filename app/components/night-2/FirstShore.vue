<script setup lang="ts">
import { site } from '~/data/site'
import { RISE, STEP, stories } from '~/data/stories'

/**
 * The opening, the hero and Work share one pinned view and one horizon: the headline sinks behind it and
 * the client screens rise from it. Where everything stands is up to the engine (utils/first-light).
 *
 * The light is a canvas on computers. On touch screens (`lite`) it is .back and .front, plain CSS: the arc,
 * each client's room, and the ground in front that the headline and screens go behind.
 */
defineProps<{ pictures: boolean; lite: boolean }>()
defineEmits<{ open: [i: number] }>()
const title = site.work.title.split(/(?=runs at scale)/)
// The scroll it takes, in screens: the rise, every client, and a last rest
const length = RISE + stories.length * STEP + 0.95
</script>

<template>
  <section id="hero" class="shore" :style="{ '--len': length }" aria-label="Introduction and work">
    <div id="work" class="work-at" :style="{ top: `${RISE * 100}svh` }" />
    <div class="pin">
      <canvas class="light" aria-hidden="true" />
      <div class="back" aria-hidden="true">
        <div class="arc" />
        <template v-if="lite"><div v-for="p in stories" :key="p.id" class="room-light" /></template>
      </div>
      <div class="above">
        <div class="head"><h1>{{ site.hero.title }}</h1></div>
        <div class="count" aria-hidden="true">0</div>
        <button v-for="(p, i) in stories" :key="p.id" type="button" class="screen" data-cur="open" :aria-label="`Open the ${p.name} story`" @click="$emit('open', i)">
          <img :src="pictures ? asset(`/images/night-2/${p.id}.webp`) : undefined" alt="" decoding="async">
        </button>
      </div>
      <div class="front" aria-hidden="true">
        <div class="ground" />
        <template v-if="lite">
          <div v-for="p in stories" :key="p.id" class="floor" />
          <div class="mirrors"><img v-for="p in stories" :key="p.id" class="mirror" :src="pictures ? asset(`/images/night-2/${p.id}-mirror.webp`) : undefined" alt="" decoding="async"></div>
        </template>
      </div>
      <div class="workhead">
        <h2>{{ title[0] }}<span class="tone">{{ title[1] }}</span></h2>
        <p>{{ site.work.lead }}</p>
      </div>
      <div class="herofoot">
        <p>{{ site.hero.lead }}</p>
        <div class="acts">
          <a class="btn solid" :href="site.hero.primary.href">{{ site.hero.primary.label }}</a>
          <a class="btn line" :href="site.hero.secondary.href">{{ site.hero.secondary.label }}</a>
        </div>
      </div>
      <div v-for="(p, i) in stories" :key="p.id" class="cap">
        <h3 class="name">{{ p.name }}</h3>
        <p v-if="p.result" class="fact"><b>{{ p.result.value }}</b><span>{{ p.result.label }}</span></p>
        <p v-else class="kind">{{ p.kind }}</p>
        <button type="button" class="btn line" @click="$emit('open', i)">Read the story</button>
      </div>
    </div>
  </section>
</template>
