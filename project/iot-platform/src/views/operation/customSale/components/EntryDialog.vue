<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import companyAllSelect from '@/components/searchSelect/companyAllSelect.vue'
import { addCustomSaleEntry, updateCustomSaleEntry } from '@/api/operation/customSale.js'

const props = defineProps({
  // 平台视角才展示「所属企业」
  isPlatform: { type: Boolean, default: false },
  editData: { type: Object, default: null },
})

const emit = defineEmits(['refresh'])

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })

const formRef = ref(null)
const submitting = ref(false)

const form = ref({
  companyId: '',
  name: '',
  code: '',
  sortOrder: 0,
})

const isEdit = computed(() => !!props.editData?.id)

const rules = computed(() => ({
  name: [{ required: true, message: '请输入功能入口名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入功能入口编码', trigger: 'blur' }],
  ...(props.isPlatform && !isEdit.value
    ? { companyId: [{ required: true, message: '请选择所属企业', trigger: 'change' }] }
    : {}),
}))

watch(visible, (val) => {
  if (!val) return
  form.value = {
    companyId: props.editData?.companyId || '',
    name: props.editData?.name || '',
    code: props.editData?.code || '',
    sortOrder: props.editData?.sortOrder ?? 0,
  }
})

async function handleSave() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  const payload = {
    name: form.value.name.trim(),
    code: form.value.code.trim(),
    sortOrder: Number(form.value.sortOrder) || 0,
  }

  submitting.value = true
  try {
    const res = isEdit.value
      ? await updateCustomSaleEntry({ ...payload, id: props.editData.id })
      : await addCustomSaleEntry({ ...payload, companyId: form.value.companyId })
    if (res.code === 0) {
      message.success(isEdit.value ? '编辑成功' : '新增成功')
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
    :title="isEdit ? '编辑功能入口' : '新增功能入口'"
    :width="520"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }">
      <a-form-item v-if="isPlatform && !isEdit" label="所属企业" name="companyId">
        <companyAllSelect v-model="form.companyId" placeholder="请选择所属企业" />
      </a-form-item>
      <a-form-item label="功能入口名称" name="name">
        <a-input v-model:value="form.name" placeholder="请输入功能入口名称" :maxlength="64" show-count />
      </a-form-item>
      <a-form-item label="功能入口编码" name="code">
        <a-input
          v-model:value="form.code"
          placeholder="请输入功能入口编码（企业内唯一）"
          :maxlength="64"
          show-count
        />
      </a-form-item>
      <a-form-item label="排序" name="sortOrder">
        <a-input-number v-model:value="form.sortOrder" :min="0" :precision="0" style="width: 100%" />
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
