# Graphicito site (Nuxt 4 + Tailwind v4)

```bash
npm install
npm run dev        # http://localhost:3000
npm run generate   # static, prerendered site in .output/public
```

## Deploy

Netlify builds from `netlify.toml`: `npm run generate`, publishing `dist` on Node 22 (Nuxt switches to its Netlify preset there; locally the output is `.output/public`). Every push to `main` deploys.

## Where things live

- `app/data/site.ts` holds all copy, the project list and service motions. Edit text here, not in components.
- `public/images/work/` holds portfolio screenshots. Set `image` and `focus` (CSS object-position) per project in `site.ts`. A project with no image shows a dithered stand-in marked "Stand-in image".
- `app/assets/css/tokens.css` has the colour tokens. Carmine Proof is light, Oxide Night is dark, and both follow the system setting with a toggle.
- `app/assets/css/main.css` maps the tokens into Tailwind (`bg-paper`, `text-brand`, `text-h2`, ...). It also defines the `stacked:` variant (narrow or portrait) and the `deck:` variant (pinned work deck active).

## Components

| Folder | Components |
| --- | --- |
| `layout/` | `LoadingScreen` (waits for fonts, portfolio images and the first 3D frame; real progress), `SiteHeader`, `ThemeToggle` (light/dark switch with dithered pixel icons from `utils/pixelIcons.ts`), `SiteFooter` |
| `ui/` | `LogoMark` (the mark, in the text colour), `ContactDrawer` and `ContactForm` (used by all three designs), `ScreenSection` (full-screen snap section, `ground` for solid red/dark screens), `LiquidGlass`, `BaseButton`, `CopyEmail`, `StatCounter`, `TerminalLog` |
| `stage/` | `DitherStage`, the fixed WebGL scene (raymarched device stack, real shading plus ordered dither) |
| `work/` | `ProjectCard`, `DitherImage` |
| `sections/` | `HeroSection`, `WorkSection` (pinned 3D deck), `ServicesSection`, `InfraSection`, `BuilduoSection`, `ContactSection` |

`pages/index.vue` wires scroll progress (which drives the 3D poses), reveals, eased snapping and in-page links. The poses per section are in `composables/useStage.ts`.

## Contact form

The "Start a project" button in the Contact section of `/`, `/night` and `/night-2` opens `components/ui/ContactDrawer.vue` (from the right, or from the bottom on phones) with `ContactForm.vue` inside. `useContactDrawer.ts` fetches both only when the button is about to be used. Until then, or if that fails, the button is an email link. The copy is `contact.form` in `data/site.ts`.

**It is not connected yet.** `utils/sendBrief.ts` is the one place to connect it: resolve when the message has been accepted, throw when it hasn't. Until then `npm run dev` pretends to send, so the sent state can be seen, and a built site always shows the failed state with a link that opens the visitor's own email with the message filled in. Nothing leaves the page.

## Night still (`/night`)

A separate design of the same page, kept beside the main one. It shares the copy in `data/site.ts` and nothing else visual:

- `pages/night.vue` and `components/night/` hold the page and its sections. `assets/css/night.css` holds its palette, type and grain, all scoped to `.night`.
- It is dark by default, with a light version on its own toggle (`useNightTheme.ts`, stored separately from the main theme).
- Pictures are in `public/images/night/`: the hero in dark and light, in layers (the room, then one cut-out per device, so the glow can move behind them), plus `hero-<theme>-tall.webp` for phones, the same room with more floor to run under the text, five stills of the infrastructure stack and `room-<name>.webp`, one still of the Work room per client, lit in that client's colour. Screenshots are shown untouched. A new project in `site.ts` needs a room still named after its screenshot.
- Ultramarine is the contrast colour. Add the `ultra` class to a section to make it a blue band; it re-points the colour tokens for everything inside.
- The page is `noindex` because its copy repeats the home page, and it skips the loading screen with `definePageMeta({ loader: false })`.

## First light (`/night-2`)

A bolder layout in the look of `/night`, kept beside it for comparison. Dark only, and `noindex` like `/night`.

- `pages/night-2.vue` and `components/night-2/` are plain HTML. Colours, dusk, wave, grain and the footer come from `night.css` and `NightFooter`; `assets/css/night-2.css` is the layout, scoped to `.n2`.
- `utils/first-light/` moves it, in its own chunks. `pose.ts` says where everything in the hero and Work stands at each point of the scroll. On computers `live.ts` draws that every frame, with the WebGL light (`horizon.ts`), its trails and the cursor. On touch screens and narrow windows `lite.ts` turns it into scroll-driven CSS animations of transforms and opacity, so scrolling runs no script; browsers without them get the same values from the scroll event. `engine.ts` has the rest: the bar, stories and the deploy, with `planet.ts` loaded when it comes near.
- Touch screens have no hover effects, and the light there is CSS gradients. The query that decides is `LITE` in `pose.ts` and again in `night-2.css`. `<id>-mirror.webp` is a client's reflection, blurred and faded, for touch screens only.
- `data/stories.ts` holds the six client stories. `result`, `problem` and `outcome` are empty until the client facts are known; each appears in the story once filled in. Pictures are `public/images/night-2/<id>.webp` and `<id>-detail.webp`.
- When frames come late the engine lowers the drawing resolution in steps. On the last step, and with reduced motion, the hero's light holds still.
- The servers and the deploy are an illustration (`servers.ts`).

## Liquid glass

The glass is real refraction, not `backdrop-filter`. Each `LiquidGlass` registers its element. `DitherStage` passes up to 8 glass rectangles to the shader (`utils/stageShader.ts`), each with its own zoom and tint (`<LiquidGlass :zoom :tint bare>`). Services and Infrastructure currently use flat colour instead, so no screen uses glass right now; the component stays for reuse. Inside a panel, the scene and its dither grid are sampled through a lens: the centre magnifies, the rim bends light outward, the view is lightened for legibility, and a specular rim is lit from the top-left. CSS adds only the edge highlight and the shadow. Without WebGL, or with reduced transparency, panels fall back to a solid tint.

Glass is used on wide layouts only. On phones and portrait screens the text sits below the 3D object, and native touch scrolling would make a WebGL lens lag behind its panel.

## Motion and accessibility

GSAP and ScrollTrigger are bundled and provided by `plugins/gsap.client.ts`. Wheel scrolling is lightly smoothed with Lenis (`composables/useSmoothScroll.ts`, tune `lerp`) and snaps in the direction of travel. With `prefers-reduced-motion`, the deck becomes a plain grid, snapping and reveals are off, and the 3D holds still.

## Preview build

`PREVIEW=1 npm run generate && node scripts/preview.mjs` makes a client-only build with relative asset paths. It is for hosting under an unknown sub-path, such as a shared preview link. Deploy the normal `npm run generate` output to production.
