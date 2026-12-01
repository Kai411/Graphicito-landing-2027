// All page copy lives here so it can be edited without touching components.

export type ProjectKind = 'web' | 'app'

export interface Project {
  name: string
  kind: ProjectKind
  /** Path under /public, e.g. '/images/work/piid.png'. Leave empty to show a dithered stand-in. */
  image?: string
  /** CSS object-position for cropping the screenshot into the 4:3 card. */
  focus?: string
}

export interface Service {
  title: string
  description: string
  /** How the 3D stack reacts when this service is hovered: small, front-facing nudges only. */
  motion: { rot: number; ex: number; seam: number }
}

export interface TerminalSegment { text: string; tone?: 'dim' | 'ok' }

export const site = {
  name: 'Graphicito',
  email: 'hello@graphicito.com',
  nav: [
    { label: 'Work', href: '#work' },
    { label: 'Services', href: '#services' },
    { label: 'Builduo', href: '#builduo' },
    { label: 'Contact', href: '#contact' },
  ],
  hero: {
    title: 'We build web and mobile apps used by millions.',
    lead: 'From startups to global platforms, we design, build and scale digital products.',
    primary: { label: 'Talk to someone', href: '#contact' },
    secondary: { label: 'See our work', href: '#work' },
    clientsLabel: 'Trusted by',
    clients: ['PIID', 'Honda', 'Prudential', 'Netflix', 'Maybank', 'McDonald’s Malaysia'],
  },
  work: {
    title: 'Built for millions.',
    lead: 'Developed with reliability, security and performance in mind. We’ll build yours the same way.',
    projects: [
      { name: 'PIID PH', kind: 'web', image: '/images/work/piid.webp', focus: '50% 30%' },
      { name: 'McDonald’s Malaysia', kind: 'web', image: '/images/work/mcdonalds.webp', focus: '50% 0%' },
      { name: 'Boon Siew Honda', kind: 'web', image: '/images/work/honda.webp', focus: '50% 0%' },
      { name: 'Maybank', kind: 'web', image: '/images/work/maybank.webp', focus: '50% 0%' },
      { name: 'Netflix', kind: 'web', image: '/images/work/netflix.webp', focus: '50% 0%' },
      { name: 'Yes Malaysia', kind: 'app', image: '/images/work/yes.webp', focus: '50% 15%' },
    ] as Project[],
  },
  services: {
    title: 'Websites, apps and everything in between.',
    lead: 'Custom software for your wildest dreams, built with frontier technology that keeps you ahead of the competition.',
    items: [
      { title: 'Web dev', description: 'Sites and platforms on Laravel and Nuxt.', motion: { rot: 0, ex: 0, seam: 0 } },
      { title: 'Mobile app', description: 'Apps for iOS and Android.', motion: { rot: -0.28, ex: 0.18, seam: -0.12 } },
      { title: 'UI/UX', description: 'Interfaces designed around the people using them.', motion: { rot: 0.12, ex: 0.85, seam: -0.3 } },
      { title: 'E-commerce', description: 'Storefronts and checkouts that hold up at peak.', motion: { rot: 0.26, ex: 0.3, seam: 0.05 } },
    ] as Service[],
  },
  infra: {
    title: 'The stuff you don’t have to worry about.',
    columns: [
      { title: 'DevOps', body: 'CI/CD, infrastructure as code and automation across deployment, cloud and configuration.' },
      { title: 'Advanced solutions', body: 'AI, cloud and next-gen tech for complex problems, from artificial intelligence to data analysis.' },
    ],
    terminalLabel: 'Example deployment log',
    terminal: [
      [{ text: '$', tone: 'dim' }, { text: ' git push origin main' }],
      [{ text: '  ci       lint ' }, { text: 'ok', tone: 'ok' }, { text: '   test ' }, { text: 'ok', tone: 'ok' }, { text: '   build ' }, { text: 'ok', tone: 'ok' }],
      [{ text: '  infra    plan applied, no drift' }],
      [{ text: '  deploy   rolling 3/3 ' }, { text: 'ok', tone: 'ok' }],
      [{ text: '  health   all checks passing ' }],
    ] as TerminalSegment[][],
  },
  builduo: {
    title: 'Build a complete API backend over a tea break.',
    lead: 'Builduo is our own product, from the studio that built this site. We’re in it with AI too.',
    cta: { label: 'Check out Builduo', href: 'https://builduo.com' },
    statsLabel: 'Proven impact',
    stats: [
      { value: 50, suffix: '+', label: 'Projects delivered' },
      { value: 30, suffix: '+', label: 'Clients worldwide' },
      { value: 99, suffix: '%', label: 'Uptime across all deployments' },
    ],
  },
  contact: {
    title: 'Get yourself a team that builds for millions.',
    lead: 'Tell us your vision. Get your free proposal.',
    cta: { label: 'Talk to someone' },
  },
  footer: {
    links: [
      { label: 'Contact', href: '#contact' },
      { label: 'Email us', href: 'mailto:hello@graphicito.com' },
      { label: 'Get started', href: '#contact' },
    ],
    legal: '©2026 Graphicito. All rights reserved.',
  },
}
