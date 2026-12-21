<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { getCustomSaleCategoryTree, updateCustomSalePackage } from '@/api/operation/customSale.js'
import { buildCategorySelectOptions } from '../helper.js'
import appPlatformCascader from '@/components/select/appPlatformCascader.vue'

const props = defineProps({
  entryId: { type: [String, Number], required: true },
  // 所属企业ID（供上架App树按企业加载）
  companyId: { type: String, default: '' },
  // 编辑对象：套餐清单项
  editData: { type: Object, default: null },
})

const emit = defineEmits(['refresh'])

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })

const submitting = ref(false)
const categoryOptions = ref([])

const form = ref({
  categoryId: 0,
  releaseArea: [],
  appIds: [],
})

const releaseAreaOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 },
]

async function fetchCategoryOptions() {
  const res = await getCustomSaleCategoryTree({ entryId: props.entryId })
  if (res.code === 0) {
    categoryOptions.value = buildCategorySelectOptions(res.data?.list || [])
  }
}

watch(visible, (val) => {
  if (!val) return
  fetchCategoryOptions()
  form.value = {
    categoryId: props.editData?.categoryId || 0,
    releaseArea: [...(props.editData?.releaseArea || [])],
    appIds: [...(props.editData?.appIds || [])],
  }
})

async function handleSave() {
  if (!form.value.appIds.length) {
    message.warning('请设置上架App')
    return
  }
  if (!form.value.releaseArea.length) {
    message.warning('请至少选择一个售卖区域')
    return
  }
  submitting.value = true
  try {
    const res = await updateCustomSalePackage({
      id: props.editData.id,
      categoryId: form.value.categoryId || 0,
      releaseArea: form.value.releaseArea,
      appIds: form.value.appIds,
    })
    if (res.code === 0) {
      message.success('保存成功')
      visible.value = false
      emit('refresh')
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-modal
    v-model:open="visible"
    title="编辑套餐"
    :width="720"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <p class="pkg-title">{{ editData?.packageName }}（{{ editData?.packageId }}）</p>
    <a-form :model="form" :label-col="{ flex: '90px' }">
      <a-form-item label="上架App" required>
        <appPlatformCascader
          v-model:identifier="form.appIds"
          :multiple="true"
          :company-id="companyId"
          placeholder="请选择上架App"
          style="width: 100%"
        />
      </a-form-item>
      <a-form-item label="售卖区域" required>
        <a-checkbox-group v-model:value="form.releaseArea" :options="releaseAreaOptions" />
      </a-form-item>
      <a-form-item label="归属分类">
        <a-tree-select
          v-model:value="form.categoryId"
          :tree-data="categoryOptions"
          :field-names="{ label: 'title', value: 'value', children: 'children' }"
          placeholder="请选择归属分类"
          allow-clear
          tree-default-expand-all
          :dropdown-style="{ maxHeight: '280px', overflow: 'auto' }"
          style="width: 100%"
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSave">
        <template #icon><CheckOutlined /></template>保存
      </a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.pkg-title {
  margin: 0 0 16px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
}
</style>
