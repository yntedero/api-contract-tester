<script setup lang="ts">
import StatsGrid from './StatsGrid.vue'
import CoverageBar from './CoverageBar.vue'
import EndpointCoverage from './EndpointCoverage.vue'
import SeverityChart from './SeverityChart.vue'
import FieldHeatmap from './FieldHeatmap.vue'
import { useContractStore } from '@/stores/contractStore'

const store = useContractStore()
</script>

<template>
  <div class="p-3">
    <template v-if="store.coverage">
      <StatsGrid />
      <CoverageBar />
      <SeverityChart />
      <EndpointCoverage />
      <FieldHeatmap />
    </template>
    <div
      v-else
      class="text-center py-8 text-xs"
      :style="{ color: 'var(--text-secondary)' }"
    >
      Run tests to see analytics
    </div>
  </div>
</template>
