<script setup>
import TicketTable from '@/components/ticketTable/index.vue'

const props = defineProps({
  companyId: String,
})
</script>

<template>
  <div class="ticket-panel">
    <!-- 客户详情工单Tab：筛选表单 + 表格（含全部操作）+ 分页 -->
    <TicketTable :company-id="companyId" filter-type="crm" />
  </div>
</template>

<style scoped>
.ticket-panel {
  width: 100%;
}
</style>
