/**
 * The client stories on /night-2, in the order they appear. The rest of the page's copy is in site.ts.
 *
 * `systems`, `result`, `problem` and `outcome` are optional and come from the client: the story shows each one as
 * soon as it is filled in, and leaves its place out until then.
 */
export interface Story {
  /** Also the name of its pictures: /images/night-2/<id>.webp and <id>-detail.webp. */
  id: string
  name: string
  short: string
  kind: string
  /** What we made, in a sentence. */
  built: string
  /** The parts it is made of, listed under what we built. */
  systems?: string[]
  /** The one figure the client would quote, e.g. { value: '40%', label: 'faster checkout' }. */
  result?: { value: string; label: string }
  problem?: string
  outcome?: string
  /** The light behind their screen, from bright to deep. */
  hue: string
  mid: string
  deep: string
  /** The screen's shape (width / height) and its height next to the tallest one. */
  ratio: number
  height: number
}

export const stories: Story[] = [
  { id: 'honda', name: 'Boon Siew Honda', short: 'Honda', kind: 'Landing page', built: 'The landing page for Boon Siew Honda Malaysia, with its featured bikes and a way to find the nearest dealer.', hue: '#FFBE45', mid: '#F0782A', deep: '#6A1E8C', ratio: 0.8, height: 0.96 },
  { id: 'maybank', name: 'Maybank', short: 'Maybank', kind: 'Website', built: 'A landing page and microsites for Maybank, including the brokerage page shown here, with market insights and trading ideas up front.', hue: '#7CC0FA', mid: '#2F80F0', deep: '#2A1FC2', ratio: 1.5, height: 0.84 },
  { id: 'netflix', name: 'Netflix', short: 'Netflix', kind: 'Microsite', built: 'A microsite for the final part of Money Heist, with a countdown and a showcase for the trailer.', hue: '#FF7A78', mid: '#E0304A', deep: '#5A1690', ratio: 0.8, height: 0.96 },
  { id: 'yes', name: 'Yes', short: 'Yes', kind: 'Campaign site', built: 'A campaign site for the iPhone 15 Pro Max sales launch, with a countdown to the day. In its contest, visitors collected virtual stamps and competed for access to the RM1 iPhone.', systems: ['Landing page', 'Event page', 'User event dashboard', 'User event submissions', 'Event admin dashboard'], hue: '#FF86C6', mid: '#D63CC0', deep: '#4A1CC0', ratio: 0.4916, height: 1 },
  { id: 'piid', name: 'PIID Philippines', short: 'PIID', kind: 'Event web app', built: 'A web app for the Manila Interior Design Summit, PIID’s own event, with information and interactions for the day. It opens on a 3D intro page made for the summit’s theme.', hue: '#A897FF', mid: '#6A4CF0', deep: '#2A1FC2', ratio: 1.545, height: 0.8 },
  { id: 'mcdonalds', name: 'McDonald’s Malaysia', short: 'McDonald’s', kind: 'Web platform', built: 'A landing page, campaign microsites and a booking system for McDonald’s Malaysia. Our work also covers server maintenance and upgrades.', systems: ['Landing page', 'Campaign microsites', 'Booking system', 'Admin dashboard', 'CMS'], hue: '#FF8E5E', mid: '#F04A2A', deep: '#6A1A80', ratio: 1.3, height: 0.88 },
]

/** Screens of scroll in which the headline sinks and the work rises, and then per client. */
export const RISE = 1.05
export const STEP = 0.8
