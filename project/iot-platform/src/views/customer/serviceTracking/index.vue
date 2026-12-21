<script setup>
import { ref } from 'vue'
import ShipmentPlanPanel from '@/views/customer/crm/detail/components/ShipmentPlanPanel.vue'
import ServiceSchedulePanel from '@/views/customer/crm/detail/components/ServiceSchedulePanel.vue'

const activeTab = ref('shipment')
const tabItems = [
  { key: 'shipment', label: '出货计划' },
  { key: 'schedule', label: '服务排期' },
]
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab" :items="tabItems">
        <template #contentRender="{ item }">
          <ShipmentPlanPanel v-if="item.key === 'shipment'" />
          <ServiceSchedulePanel v-else-if="item.key === 'schedule'" readonly />
        </template>
      </a-tabs>
    </a-card>
  </hmContainer>
</template>
