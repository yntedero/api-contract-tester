<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div class="px-3 py-2 border-b" :style="{ borderColor: 'var(--border)' }">
    <input
      class="w-full rounded-md px-3 py-1.5 text-xs outline-none"
      :style="{
        backgroundColor: 'var(--bg-surface)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border)',
      }"
      placeholder="Search endpoints..."
      :value="store.searchQuery"
      @input="store.setSearchQuery(($event.target as HTMLInputElement).value)"
    />
  </div>
</template>
