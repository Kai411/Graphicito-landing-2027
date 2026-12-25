<script setup lang="ts">
import { site } from '~/data/site'
import { stories } from '~/data/stories'

/** One client's story, over the whole page in their colour. The engine flies the screen and name in and out. */
const props = defineProps<{ index: number }>()
const emit = defineEmits<{ close: []; next: [] }>()
const c = computed(() => stories[props.index]!)
const n = computed(() => stories[(props.index + 1) % stories.length]!)
const pic = (name: string) => asset(`/images/night-2/${name}.webp`)
</script>

<template>
  <div :style="{ '--tone': c.hue, '--next': n.hue, '--ratio': c.ratio }" @keydown.esc="emit('close')">
    <div class="flood" />
    <div class="case" role="dialog" aria-modal="true" :aria-label="`${c.name} story`" data-lenis-prevent>
      <div class="cbar late">
        <span>{{ site.name }}</span>
        <button type="button" class="btn line shut" @click="emit('close')">Close</button>
      </div>
      <div class="chero">
        <div class="shot" data-cur="back" @click="emit('close')"><img :src="pic(c.id)" alt=""></div>
        <h2 class="cname">{{ c.name }}</h2>
        <p class="csub late">{{ c.kind }}</p>
      </div>
      <div v-if="c.result" class="thirds result late">
        <b>{{ c.result.value }}</b>
        <p>{{ c.result.label }}</p>
      </div>
      <div class="thirds told late">
        <div class="parts">
          <div v-if="c.problem"><h3>The problem</h3><p>{{ c.problem }}</p></div>
          <div><h3>What we built</h3><p>{{ c.built }}</p></div>
          <div v-if="c.systems"><h3>The systems</h3><ul><li v-for="s in c.systems" :key="s">{{ s }}</li></ul></div>
          <div v-if="c.outcome"><h3>What changed</h3><p>{{ c.outcome }}</p></div>
        </div>
        <div class="page"><img :src="pic(`${c.id}-detail`)" :alt="`Another part of the ${c.name} project`"></div>
      </div>
      <button type="button" class="next" data-cur="next" @click="emit('next')">
        <span>Next story</span>
        <strong class="nextname">{{ n.name }}</strong>
      </button>
    </div>
    <div class="wipe" />
  </div>
</template>
