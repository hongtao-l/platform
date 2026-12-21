<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { batchTransferCrmCustomer, getCsSelectOptions } from '@/api/customer/crm.js'

const { message } = App.useApp()

const props = defineProps({ modelValue: Boolean, companyIds: Array })
const emit = defineEmits(['update:modelValue', 'success'])

const visible = ref(false)
const subAccounts = ref([])
watch(() => props.modelValue, async v => {
  visible.value = v
  if (v) subAccounts.value = (await getCsSelectOptions()).data?.list || []
})
watch(visible, v => emit('update:modelValue', v))

const newUserId = ref(null)
const loading = ref(false)

async function handleTransfer() {
  if (!newUserId.value) { message.warning('请选择新责任人'); return }
  if (!props.companyIds?.length) { message.warning('请勾选客户'); return }
  loading.value = true
  try {
    await batchTransferCrmCustomer({ companyIds: props.companyIds, newResponsibleUserId: newUserId.value })
    visible.value = false; emit('success')
  } finally { loading.value = false }
}
</script>

<template>
  <a-modal v-model:open="visible" title="指定客服" :width="420" :mask="{ closable: false }">
    <p style="margin-bottom:12px">已选择 {{ companyIds?.length || 0 }} 个客户</p>
    <a-form :label-col="{ flex: '80px' }" label-align="right">
      <a-form-item label="新责任人">
        <a-select v-model:value="newUserId" show-search :options="subAccounts.map(u => ({ value: u.userId, label: u.userName + ' (' + u.account + ')' }))" placeholder="选择责任人" style="width:100%" />
      </a-form-item>
    </a-form>
    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="handleTransfer" :loading="loading"><template #icon><CheckOutlined /></template>确认指定</a-button>
      </div>
    </template>
  </a-modal>
</template>
