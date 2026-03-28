<script setup lang="ts">
import { computed, ref } from 'vue'
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()

const methodColors: Record<string, string> = {
  GET: '#4ade80',
  POST: '#60a5fa',
  PUT: '#f59e0b',
  DELETE: '#ef4444',
  PATCH: '#a78bfa',
}

interface TagGroup {
  tag: string
  endpoints: Array<{
    id: string
    method: string
    path: string
    passed: number
    total: number
  }>
}

const expandedTags = ref<Set<string>>(new Set())

const grouped = computed<TagGroup[]>(() => {
  const map = new Map<string, TagGroup>()
  for (const ep of store.endpoints) {
    if (!map.has(ep.tag)) {
      map.set(ep.tag, { tag: ep.tag, endpoints: [] })
    }
    const epResults = store.results.get(ep.id) ?? []
    const passed = epResults.filter((r) => r.status === 'pass').length
    map.get(ep.tag)!.endpoints.push({
      id: ep.id,
      method: ep.method,
      path: ep.path,
      passed,
      total: epResults.length,
    })
  }
  // Auto-expand all tags
  for (const tag of map.keys()) {
    expandedTags.value.add(tag)
  }
  return [...map.values()]
})

function toggleTag(tag: string) {
  if (expandedTags.value.has(tag)) {
    expandedTags.value.delete(tag)
  } else {
    expandedTags.value.add(tag)
  }
}
</script>

<template>
  <div class="px-3 py-2">
    <div class="text-[9px] tracking-widest uppercase mb-2" :style="{ color: 'var(--text-secondary)' }">
      Endpoint Tree
    </div>
    <div v-for="group in grouped" :key="group.tag" class="mb-2">
      <button
        class="flex items-center gap-1 w-full text-left text-xs mb-1"
        :style="{ color: 'var(--text-secondary)' }"
        @click="toggleTag(group.tag)"
      >
        <span>{{ expandedTags.has(group.tag) ? '▾' : '▸' }}</span>
        <span :style="{ color: 'var(--text-primary)' }">{{ group.tag }}</span>
        <span class="text-[9px] ml-1">{{ group.endpoints.length }} endpoints</span>
      </button>
      <div v-if="expandedTags.has(group.tag)" class="pl-3.5">
        <button
          v-for="ep in group.endpoints"
          :key="ep.id"
          class="flex items-center gap-1.5 w-full text-left px-1.5 py-1 rounded text-[11px] mb-0.5 transition-colors"
          :style="{
            backgroundColor:
              store.selectedEndpointId === ep.id
                ? 'var(--accent-muted)'
                : 'transparent',
          }"
          @click="store.selectEndpoint(store.selectedEndpointId === ep.id ? null : ep.id)"
        >
          <span class="text-[9px] font-bold" :style="{ color: methodColors[ep.method] ?? 'var(--text-secondary)' }">
            {{ ep.method }}
          </span>
          <span
            class="flex-1 truncate"
            :style="{
              color: store.selectedEndpointId === ep.id
                ? 'var(--text-primary)'
                : 'var(--text-secondary)',
            }"
          >
            {{ ep.path }}
          </span>
          <span
            v-if="ep.total > 0"
            class="text-[8px] px-1.5 py-0.5 rounded"
            :style="{
              backgroundColor: ep.passed === ep.total
                ? 'var(--status-pass)'
                : ep.passed === 0
                  ? 'var(--status-fail)'
                  : 'var(--status-warn)',
              color: ep.passed === ep.total ? 'var(--bg-primary)' : 'white',
            }"
          >
            {{ ep.passed }}/{{ ep.total }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
