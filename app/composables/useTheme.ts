import { useLocalStorage } from '@vueuse/core'
import type { ThemeTemplate, ColorMode } from '~/types'

// ─────────────────────────────────────────────────────────────
//  useTheme composable
//  Manages color mode (light/dark) and template (ocean/sunset/forest).
//  Persists to localStorage, applies CSS class + data-theme attribute.
// ─────────────────────────────────────────────────────────────

const template = useLocalStorage<ThemeTemplate>(
  'prono:theme-template',
  'ocean',
)
const colorMode = useLocalStorage<ColorMode>('prono:color-mode', 'light')

// Apply theme to <html> element
function applyTheme() {
  if (typeof document === 'undefined') return
  const html = document.documentElement
  // Color mode
  if (colorMode.value === 'dark') {
    html.classList.add('dark')
  } else {
    html.classList.remove('dark')
  }
  // Template
  html.setAttribute('data-theme', template.value)
}

export function useTheme() {
  // Reactively sync
  watch([template, colorMode], () => {
    applyTheme()
  })

  // Apply on first call (client-side init)
  if (import.meta.client) {
    applyTheme()
  }

  function setTemplate(t: ThemeTemplate) {
    template.value = t
  }

  function setColorMode(mode: ColorMode) {
    colorMode.value = mode
  }

  function toggleColorMode() {
    colorMode.value = colorMode.value === 'light' ? 'dark' : 'light'
  }

  return {
    template: readonly(template),
    colorMode: readonly(colorMode),
    setTemplate,
    setColorMode,
    toggleColorMode,
  }
}
