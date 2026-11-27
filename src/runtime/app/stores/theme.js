
import { defineStore } from 'pinia'
import { computed } from 'vue'

export const THEME_OPTIONS = Object.freeze([
  { value: 'light', icon: 'ri-sun-line', labelKey: 'light' },
  { value: 'dark', icon: 'ri-moon-line', labelKey: 'dark' },
  { value: 'system', icon: 'ri-computer-line', labelKey: 'system' },
])

export const isThemeMode = (value) =>
  THEME_OPTIONS.some((o) => o.value === value)

export const useThemeStore = defineStore('rtyCmsTheme', () => {
  const colorMode = useColorMode()

  const mode = computed(() =>
    isThemeMode(colorMode.preference) ? colorMode.preference : 'system',
  )

  const isDark = computed(() => colorMode.value === 'dark')

  const active = computed(() =>
    THEME_OPTIONS.find((o) => o.value === mode.value) ?? THEME_OPTIONS[2],
  )

  const activeIndex = computed(() =>
    THEME_OPTIONS.findIndex((o) => o.value === mode.value),
  )

  function setMode(value) {
    if (isThemeMode(value)) colorMode.preference = value
  }

  function set(dark) {
    setMode(dark ? 'dark' : 'light')
  }

  function toggle() {
    setMode(isDark.value ? 'light' : 'dark')
  }

  function onOptionKeydown(event, index) {
    const last = THEME_OPTIONS.length - 1
    let next = index

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight': next = (index + 1) % THEME_OPTIONS.length; break
      case 'ArrowUp':
      case 'ArrowLeft': next = (index - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length; break
      case 'Home': next = 0; break
      case 'End': next = last; break
      default: return
    }

    event.preventDefault()

    const group = event.currentTarget?.closest('[role="radiogroup"]')
    group?.querySelectorAll('[role="radio"]')[next]?.focus()
    setMode(THEME_OPTIONS[next].value)
  }

  return {
    mode,
    isDark,
    active,
    activeIndex,
    options: THEME_OPTIONS,
    setMode,
    set,
    toggle,
    onOptionKeydown,
  }
})
