<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { saveShipmentPlan } from '@/api/customer/crm.js'
import { getProductListAPI } from '@/api/productManage/product.js'

const { message } = App.useApp()

const props = defineProps({ open: Boolean, companyId: String, editData: Object })
const emit = defineEmits(['update:open', 'success'])

const vis = ref(false)
watch(() => props.open, v => { vis.value = v; if (v) resetForm() })
watch(vis, v => emit('update:open', v))

const isEdit = ref(false)
const saving = ref(false)
const productList = ref([])
const productOptions = ref([])

const emptyForm = () => ({ targetMarket: '', productId: '', productName: '', quantity: 1, plannedShipTime: null, actualShipTime: null, status: 1, remark: '' })
const form = ref(emptyForm())

const statusOptions = [
  { label: '计划中', value: 1 },
  { label: '已出货', value: 2 },
  { label: '已完成', value: 3 },
  { label: '已取消', value: 4 },
]

async function loadProducts() {
  try {
    const res = await getProductListAPI(props.companyId)
    productList.value = Array.isArray(res.data) ? res.data : []
    productOptions.value = productList.value.map(i => ({
      value: i.productId,
      label: i.productName ? `${i.productName}（${i.productId}）` : i.productId,
    }))
  } catch { /* 产品加载失败不影响其他字段 */ }
}

function resetForm() {
  loadProducts()
  if (props.editData) {
    isEdit.value = true
    form.value = {
      targetMarket: props.editData.targetMarket || '',
      productId: props.editData.productId || '',
      productName: props.editData.productName || '',
      quantity: props.editData.quantity ?? 1,
      plannedShipTime: props.editData.plannedShipTime ? dayjs.unix(props.editData.plannedShipTime) : null,
      actualShipTime: props.editData.actualShipTime ? dayjs.unix(props.editData.actualShipTime) : null,
      status: props.editData.status ?? 1,
      remark: props.editData.remark || '',
    }
  } else {
    isEdit.value = false
    form.value = emptyForm()
  }
}

function onProductChange(v) {
  const raw = productList.value.find(i => i.productId === v)
  form.value.productName = raw ? (raw.productName || '') : ''
}

async function handleSave() {
  if (!form.value.targetMarket) { message.warning('请填写下游/目标市场'); return }
  if (!form.value.productId) { message.warning('请选择产品'); return }
  if (!form.value.quantity) { message.warning('请填写数量'); return }
  if (!form.value.plannedShipTime) { message.warning('请选择计划出货时间'); return }

  saving.value = true
  try {
    const res = await saveShipmentPlan({
      id: props.editData?.id,
      companyId: props.companyId,
      targetMarket: form.value.targetMarket,
      productId: form.value.productId,
      productName: form.value.productName,
      quantity: form.value.quantity,
      plannedShipTime: form.value.plannedShipTime ? form.value.plannedShipTime.startOf('day').unix() : 0,
      actualShipTime: form.value.actualShipTime ? form.value.actualShipTime.startOf('day').unix() : 0,
      status: form.value.status,
      remark: form.value.remark,
    })
    if (res.code === 0) { message.success('已保存'); vis.value = false; emit('success') }
  } finally { saving.value = false }
}
</script>

<template>
  <a-modal v-model:open="vis" :title="isEdit ? '编辑出货计划' : '新增出货计划'" :width="680" :mask="{ closable: false }">
    <a-form :label-col="{ flex: '110px' }" label-align="right">
      <a-form-item label="下游/目标市场" required>
        <a-input v-model:value="form.targetMarket" placeholder="请输入下游/目标市场" :maxlength="200" />
      </a-form-item>
      <a-form-item label="产品" required>
        <a-select v-model:value="form.productId" :options="productOptions" allow-clear show-search
          :filter-option="(input, option) => (option.label || '').toLowerCase().includes(input.toLowerCase())"
          placeholder="请选择本企业产品" style="width:100%" @change="onProductChange" />
      </a-form-item>
      <a-form-item label="数量" required>
        <a-input-number v-model:value="form.quantity" :min="1" :precision="0" style="width:100%" />
      </a-form-item>
      <a-form-item label="计划出货时间" required>
        <a-date-picker v-model:value="form.plannedShipTime" style="width:100%" />
      </a-form-item>
      <a-form-item label="实际出货时间">
        <a-date-picker v-model:value="form.actualShipTime" style="width:100%" allow-clear />
      </a-form-item>
      <a-form-item label="状态" required>
        <a-select v-model:value="form.status" :options="statusOptions" style="width:100%" />
      </a-form-item>
      <a-form-item label="备注">
        <a-textarea v-model:value="form.remark" :rows="3" :maxlength="500" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="vis = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="saving" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
    </template>
  </a-modal>
</template>
