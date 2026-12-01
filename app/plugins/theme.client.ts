// Start theming before components mount so canvases draw with the right palette.
export default defineNuxtPlugin(() => { useTheme().start() })
