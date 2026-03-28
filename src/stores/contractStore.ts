import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { useSchemaParser } from '@/composables/useSchemaParser'
import { useTestGenerator } from '@/composables/useTestGenerator'
import { useTestRunner } from '@/composables/useTestRunner'
import { useCoverage } from '@/composables/useCoverage'
import type {
  ParsedEndpoint,
  TestCase,
  TestResult,
  CoverageData,
  FilterStatus,
  FilterCategory,
  SortBy,
  EndpointStatus,
} from '@/types'

export const useContractStore = defineStore('contract', () => {
  // Schema state
  const rawSchema = ref('')
  const endpoints = ref<ParsedEndpoint[]>([])
  const parseError = ref<string | null>(null)
  const schemaLoaded = ref(false)

  // Test state
  const testCases = ref<Map<string, TestCase[]>>(new Map())
  const results = ref<Map<string, TestResult[]>>(new Map())

  // Runner state
  const isRunning = ref(false)
  const progress = ref({ current: 0, total: 0 })

  // UI state
  const selectedEndpointId = ref<string | null>(null)
  const selectedTestId = ref<string | null>(null)
  const filterStatus = ref<FilterStatus>('all')
  const filterCategory = ref<FilterCategory>('all')
  const searchQuery = ref('')
  const sortBy = ref<SortBy>('endpoint')
  const rightPanelTab = ref<'dashboard' | 'detail'>('dashboard')

  // Composables
  const parser = useSchemaParser()
  const generator = useTestGenerator()
  const runner = useTestRunner()
  const coverageCalc = useCoverage()

  // Computed
  const allTestCases = computed<TestCase[]>(() => {
    const all: TestCase[] = []
    for (const cases of testCases.value.values()) {
      all.push(...cases)
    }
    return all
  })

  const allResults = computed<TestResult[]>(() => {
    const all: TestResult[] = []
    for (const res of results.value.values()) {
      all.push(...res)
    }
    return all
  })

  const filteredResults = computed<TestResult[]>(() => {
    let filtered = allResults.value

    if (selectedEndpointId.value) {
      filtered = filtered.filter(
        (r) => r.endpointId === selectedEndpointId.value,
      )
    }

    if (filterStatus.value !== 'all') {
      filtered = filtered.filter((r) => r.status === filterStatus.value)
    }

    if (filterCategory.value !== 'all') {
      filtered = filtered.filter(
        (r) => r.category === filterCategory.value,
      )
    }

    if (searchQuery.value) {
      const q = searchQuery.value.toLowerCase()
      filtered = filtered.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.endpointId.toLowerCase().includes(q),
      )
    }

    return filtered
  })

  const coverage = computed<CoverageData | null>(() => {
    if (allResults.value.length === 0) return null
    return coverageCalc.compute(allResults.value, endpoints.value)
  })

  const endpointStatusMap = computed<Map<string, EndpointStatus>>(() => {
    const map = new Map<string, EndpointStatus>()
    for (const ep of endpoints.value) {
      const epResults = results.value.get(ep.id)
      if (!epResults || epResults.length === 0) {
        map.set(ep.id, 'untested')
        continue
      }
      const allPass = epResults.every((r) => r.status === 'pass')
      const allFail = epResults.every((r) => r.status === 'fail')
      if (allPass) map.set(ep.id, 'pass')
      else if (allFail) map.set(ep.id, 'fail')
      else map.set(ep.id, 'partial')
    }
    return map
  })

  const selectedResult = computed<TestResult | null>(() => {
    if (!selectedTestId.value) return null
    return (
      allResults.value.find((r) => r.id === selectedTestId.value) ?? null
    )
  })

  const endpointMap = computed<Map<string, ParsedEndpoint>>(() => {
    const map = new Map<string, ParsedEndpoint>()
    for (const ep of endpoints.value) {
      map.set(ep.id, ep)
    }
    return map
  })

  // Actions
  async function loadSchema(input: string) {
    rawSchema.value = input
    parseError.value = null
    testCases.value = new Map()
    results.value = new Map()

    const result = await parser.parse(input)
    if (!result.success) {
      parseError.value = result.error
      schemaLoaded.value = false
      endpoints.value = []
      return false
    }

    endpoints.value = result.endpoints
    schemaLoaded.value = true

    // Auto-generate test cases
    testCases.value = generator.generateAll(result.endpoints)
    return true
  }

  async function runAllTests() {
    if (isRunning.value) return
    isRunning.value = true
    results.value = new Map()
    progress.value = { current: 0, total: allTestCases.value.length }

    const allResultsList = await runner.runAll(
      allTestCases.value,
      endpointMap.value,
      (p) => {
        progress.value = { ...p }
      },
    )

    // Group results by endpoint
    const grouped = new Map<string, TestResult[]>()
    for (const result of allResultsList) {
      const existing = grouped.get(result.endpointId) ?? []
      existing.push(result)
      grouped.set(result.endpointId, existing)
    }
    results.value = grouped

    isRunning.value = false
  }

  function selectEndpoint(id: string | null) {
    selectedEndpointId.value = id
  }

  function selectTest(id: string | null) {
    selectedTestId.value = id
    if (id) {
      rightPanelTab.value = 'detail'
    }
  }

  function setFilterStatus(status: FilterStatus) {
    filterStatus.value = status
  }

  function setFilterCategory(category: FilterCategory) {
    filterCategory.value = category
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
  }

  function setSortBy(sort: SortBy) {
    sortBy.value = sort
  }

  function setRightPanelTab(tab: 'dashboard' | 'detail') {
    rightPanelTab.value = tab
  }

  function reset() {
    rawSchema.value = ''
    endpoints.value = []
    parseError.value = null
    schemaLoaded.value = false
    testCases.value = new Map()
    results.value = new Map()
    isRunning.value = false
    progress.value = { current: 0, total: 0 }
    selectedEndpointId.value = null
    selectedTestId.value = null
  }

  return {
    // State
    rawSchema,
    endpoints,
    parseError,
    schemaLoaded,
    testCases,
    results,
    isRunning,
    progress,
    selectedEndpointId,
    selectedTestId,
    filterStatus,
    filterCategory,
    searchQuery,
    sortBy,
    rightPanelTab,
    // Computed
    allTestCases,
    allResults,
    filteredResults,
    coverage,
    endpointStatusMap,
    selectedResult,
    endpointMap,
    // Actions
    loadSchema,
    runAllTests,
    selectEndpoint,
    selectTest,
    setFilterStatus,
    setFilterCategory,
    setSearchQuery,
    setSortBy,
    setRightPanelTab,
    reset,
  }
})
