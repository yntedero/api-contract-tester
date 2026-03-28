import { ref, watchEffect } from 'vue'

type Theme = 'dark' | 'light'

export function useTheme() {
  const theme = ref<Theme>(
    (localStorage.getItem('theme') as Theme) ?? 'dark',
  )

  watchEffect(() => {
    document.documentElement.setAttribute('data-theme', theme.value)
    localStorage.setItem('theme', theme.value)
  })

  function toggle() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  return { theme, toggle }
}
