import tailwindcss from '@tailwindcss/vite'

// PREVIEW=1 builds a client-only bundle with relative asset paths so it can be
// hosted inside a static preview. Normal builds are server-rendered / prerendered.
const preview = process.env.PREVIEW === '1'

const themeBoot = `(function(){try{var m=localStorage.getItem('g-theme');if(m==='light'||m==='dark')document.documentElement.setAttribute('data-theme',m)}catch(e){}})()`

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  ssr: !preview,
  // The preview is hosted under an unknown path, so route by hash and never 404 on the page URL.
  router: preview ? { options: { hashMode: true } } : {},
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },
  components: [{ path: '~/components', pathPrefix: false }],
  app: {
    baseURL: '/',
    // Preview: assets resolve relative to the page (see scripts/preview.mjs).
    cdnURL: preview ? './' : '',
    // Preview hosts reserve names starting with "_".
    buildAssetsDir: preview ? '/assets/' : '/_nuxt/',
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Graphicito | Web and mobile app development in Malaysia',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Graphicito designs and builds web and mobile apps for brands in Malaysia and beyond: web development, mobile apps, UI/UX, e-commerce, DevOps and AI.' },
        { name: 'theme-color', content: '#EBEAE7', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#110D0E', media: '(prefers-color-scheme: dark)' },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
      script: [{ innerHTML: themeBoot, tagPosition: 'head' }],
    },
  },
  nitro: { prerender: { routes: ['/', '/night', '/night-2'] } },
})
