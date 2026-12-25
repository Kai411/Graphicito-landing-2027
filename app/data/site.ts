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
    lead: 'We design, build and maintain web and mobile products for startups and established brands.',
    primary: { label: 'Start a project', href: '#contact' },
    secondary: { label: 'View our work', href: '#work' },
    clientsLabel: 'Trusted by',
    clients: ['PIID', 'Honda', 'Prudential', 'Netflix', 'Maybank', 'McDonald’s Malaysia'],
  },
  work: {
    title: 'Work that runs at scale.',
    lead: 'Built for reliability, security and performance. Yours will be too.',
    projects: [
      { name: 'PIID Philippines', kind: 'web', image: '/images/work/piid.webp', focus: '50% 30%' },
      { name: 'McDonald’s Malaysia', kind: 'web', image: '/images/work/mcdonalds.webp', focus: '50% 0%' },
      { name: 'Boon Siew Honda', kind: 'web', image: '/images/work/honda.webp', focus: '50% 0%' },
      { name: 'Maybank', kind: 'web', image: '/images/work/maybank.webp', focus: '50% 0%' },
      { name: 'Netflix', kind: 'web', image: '/images/work/netflix.webp', focus: '50% 0%' },
      { name: 'Yes', kind: 'web', image: '/images/work/yes.webp', focus: '50% 15%' },
    ] as Project[],
  },
  services: {
    title: 'Websites, apps and the systems behind them.',
    lead: 'Custom software, designed around your users and built on a modern, well-supported stack.',
    items: [
      { title: 'Web development', description: 'Websites and web platforms built on Laravel and Nuxt.', motion: { rot: 0, ex: 0, seam: 0 } },
      { title: 'Mobile apps', description: 'iOS and Android apps, from first release to ongoing updates.', motion: { rot: -0.28, ex: 0.18, seam: -0.12 } },
      { title: 'UI/UX design', description: 'Interfaces shaped by how your users actually work.', motion: { rot: 0.12, ex: 0.85, seam: -0.3 } },
      { title: 'E-commerce', description: 'Storefronts and checkouts built to handle peak traffic.', motion: { rot: 0.26, ex: 0.3, seam: 0.05 } },
    ] as Service[],
  },
  infra: {
    title: 'Infrastructure, handled.',
    columns: [
      { title: 'DevOps', body: 'CI/CD, infrastructure as code and automated deployments across your cloud environments.' },
      { title: 'AI and data', body: 'Applied AI and data analysis for problems off-the-shelf tools can’t solve.' },
    ],
    terminalLabel: 'Example deployment log',
    /** An illustrative deploy run, shown as stacked stages. */
    pipeline: [
      { label: 'push', detail: 'git push origin main' },
      { label: 'ci', detail: 'lint · test · build' },
      { label: 'infra', detail: 'plan applied, no drift' },
      { label: 'deploy', detail: 'rolling 3/3' },
      { label: 'health', detail: 'all checks passing' },
    ],
  },
  builduo: {
    title: 'Build a complete API backend over a tea break.',
    lead: 'Builduo is our in-house product. Describe your data model and it generates a production-ready API backend, with AI built in.',
    cta: { label: 'Explore Builduo', href: 'https://builduo.com' },
    statsLabel: 'Track record',
    stats: [
      { value: 50, suffix: '+', label: 'Projects delivered' },
      { value: 30, suffix: '+', label: 'Clients worldwide' },
      { value: 99, suffix: '%', label: 'Uptime across all deployments' },
    ],
  },
  contact: {
    title: 'Tell us what you’re building.',
    lead: 'Send us a brief and we’ll reply within two business days with a free proposal.',
    cta: { label: 'Start a project' },
    form: {
      lead: 'We’ll reply within two business days with a free proposal.',
      close: 'Close',
      or: 'Or write to',
      name: { label: 'Name', error: 'Enter your name' },
      email: { label: 'Email', error: 'Enter a valid email' },
      message: { label: 'What are you building?', error: 'Tell us a little about it' },
      send: 'Send brief',
      sending: 'Sending…',
      failed: 'Your brief didn’t send. Nothing you wrote is lost:',
      failedLink: 'email it to us instead',
      sentTitle: 'Thanks, your brief is with us.',
      sentBody: 'We’ll reply within two business days, to',
      again: 'Send another',
    },
  },
  footer: {
    links: [
      { label: 'Work', href: '#work' },
      { label: 'Services', href: '#services' },
      { label: 'Builduo', href: '#builduo' },
      { label: 'Contact', href: '#contact' },
    ],
    legal: '©2026 Graphicito. All rights reserved.',
  },
}
