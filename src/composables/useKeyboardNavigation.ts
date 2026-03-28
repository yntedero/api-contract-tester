import { onMounted, onUnmounted } from 'vue'
import { useContractStore } from '@/stores/contractStore'

export function useKeyboardNavigation() {
  const store = useContractStore()

  function handleKeydown(e: KeyboardEvent) {
    // Ctrl+Enter → Run All Tests
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      store.runAllTests()
      return
    }

    // Ctrl+E → toggle schema editor (handled by component via event bus)
    if (e.ctrlKey && e.key === 'e') {
      e.preventDefault()
      window.dispatchEvent(new CustomEvent('toggle-schema-editor'))
      return
    }

    // Escape → close detail view
    if (e.key === 'Escape') {
      store.selectTest(null)
      store.setRightPanelTab('dashboard')
      return
    }

    // Arrow keys → navigate test list
    const results = store.filteredResults
    if (results.length === 0) return
    const currentIndex = results.findIndex(
      (r) => r.id === store.selectedTestId,
    )

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = Math.min(currentIndex + 1, results.length - 1)
      const result = results[next]
      if (result) store.selectTest(result.id)
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const prev = Math.max(currentIndex - 1, 0)
      const result = results[prev]
      if (result) store.selectTest(result.id)
    }

    // Enter → expand detail
    if (e.key === 'Enter' && store.selectedTestId) {
      e.preventDefault()
      store.setRightPanelTab('detail')
    }
  }

  onMounted(() => document.addEventListener('keydown', handleKeydown))
  onUnmounted(() => document.removeEventListener('keydown', handleKeydown))
}
