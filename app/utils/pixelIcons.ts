// Tiny dithered pixel icons for the theme toggle, generated once as lists of 1px cells
// so they render as crisp SVG rects in currentColor (works server-side and in both themes).
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const th = (x: number, y: number) => (BAYER4[(y & 3) * 4 + (x & 3)]! + 0.5) / 16
export const ICON_SIZE = 16

function build(shade: (x: number, y: number) => number): Array<[number, number]> {
  const cells: Array<[number, number]> = []
  for (let y = 0; y < ICON_SIZE; y++)
    for (let x = 0; x < ICON_SIZE; x++)
      if (shade(x + 0.5, y + 0.5) > th(x, y)) cells.push([x, y])
  return cells
}

/** Sun: dithered disc lit from the top left, with eight short rays. */
export const SUN = build((x, y) => {
  const dx = x - 8, dy = y - 8, r = Math.hypot(dx, dy)
  if (r <= 4.2) return 1.05 - ((dx + dy) / 8.4 + 0.5) * 0.55 // solid toward the light, dotted away from it
  const a = Math.atan2(dy, dx), k = Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5)
  return r >= 5.8 && r <= 7.6 && k > 0.38 ? 1 : 0
})

/** Moon: a crescent that dithers out toward its inner edge. */
export const MOON = build((x, y) => {
  const inOuter = Math.hypot(x - 8, y - 8) <= 6.4
  const dIn = Math.hypot(x - 11.2, y - 5.2)
  if (!inOuter || dIn <= 5.2) return 0
  return Math.min(1, 0.25 + (dIn - 5.2) / 3.2)
})
