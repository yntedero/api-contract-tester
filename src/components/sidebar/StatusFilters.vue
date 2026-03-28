<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import type { FilterStatus, FilterCategory } from '@/types'

const store = useContractStore()

const statusOptions: FilterStatus[] = ['all', 'pass', 'fail']
const categoryOptions: FilterCategory[] = ['all', 'happy', 'negative', 'composition']
</script>

<template>
  <div class="px-3 py-2">
    <div class="text-[9px] tracking-widest uppercase mb-2" :style="{ color: 'var(--text-secondary)' }">
      Status
    </div>
    <div class="flex gap-1 flex-wrap mb-3">
      <button
        v-for="opt in statusOptions"
        :key="opt"
        class="px-2.5 py-0.5 rounded-full text-[10px] capitalize transition-colors"
        :style="{
          backgroundColor: store.filterStatus === opt ? 'var(--accent)' : 'var(--bg-surface)',
          color: store.filterStatus === opt ? 'white' : 'var(--text-secondary)',
        }"
        @click="store.setFilterStatus(opt)"
      >
        {{ opt }}
      </button>
    </div>
    <div class="text-[9px] tracking-widest uppercase mb-2" :style="{ color: 'var(--text-secondary)' }">
      Category
    </div>
    <div class="flex gap-1 flex-wrap">
      <button
        v-for="opt in categoryOptions"
        :key="opt"
        class="px-2.5 py-0.5 rounded-full text-[10px] capitalize transition-colors"
        :style="{
          backgroundColor: store.filterCategory === opt ? 'var(--accent)' : 'var(--bg-surface)',
          color: store.filterCategory === opt ? 'white' : 'var(--text-secondary)',
        }"
        @click="store.setFilterCategory(opt)"
      >
        {{ opt }}
      </button>
    </div>
  </div>
</template>
