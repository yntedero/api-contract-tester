<script setup lang="ts">
import { useContractStore } from '@/stores/contractStore'
import PanelTabs from './PanelTabs.vue'
import DashboardView from './DashboardView.vue'
import DetailView from './DetailView.vue'

const store = useContractStore()
</script>

<template>
  <div class="h-full flex flex-col">
    <PanelTabs />
    <div class="flex-1 overflow-y-auto">
      <DashboardView v-if="store.rightPanelTab === 'dashboard'" />
      <DetailView v-else />
    </div>
  </div>
</template>
