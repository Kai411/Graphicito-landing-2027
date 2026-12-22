/**
 * Light/dark for the Night still design only. It has its own attribute (data-night) and storage key,
 * so switching here never changes the main site's theme. Dark unless the visitor chooses light.
 */
const KEY = 'g-night'

export const nightThemeBoot = `(function(){try{if(localStorage.getItem('${KEY}')==='light')document.documentElement.setAttribute('data-night','light')}catch(e){}})()`

export function useNightTheme() {
  const isLight = useState('night-light', () => false)
  const apply = () => {
    if (isLight.value) document.documentElement.setAttribute('data-night', 'light')
    else document.documentElement.removeAttribute('data-night')
  }
  function start() {
    try { isLight.value = localStorage.getItem(KEY) === 'light' } catch {}
    apply()
  }
  function toggle() {
    isLight.value = !isLight.value
    try { localStorage.setItem(KEY, isLight.value ? 'light' : 'dark') } catch {}
    apply()
  }
  return { isLight, start, toggle }
}
