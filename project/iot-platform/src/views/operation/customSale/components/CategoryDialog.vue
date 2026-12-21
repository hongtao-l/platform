<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { GlobalOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import MultilingualDialog from '@/components/multilingual/multilingualDialog.vue'
import { addCustomSaleCategory, updateCustomSaleCategory } from '@/api/operation/customSale.js'

const props = defineProps({
  entryId: { type: [String, Number], required: true },
  // 编辑时传入分类节点；新增时为空
  editData: { type: Object, default: null },
  // 新增子分类时的父分类ID（0=一级）
  parentId: { type: [Number, String], default: 0 },
})

const emit = defineEmits(['refresh'])

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })

const formRef = ref(null)
const submitting = ref(false)
const langVisible = ref(false)

const form = ref({
  name: '',
  code: '',
  nameMultilingual: { '1': '' },
})

const isEdit = computed(() => !!props.editData?.id)

const rules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入分类编码', trigger: 'blur' }],
}

function safeParseJson(value, fallback = {}) {
  if (!value) return fallback
  if (typeof value === 'object') return value
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

watch(visible, (val) => {
  if (!val) return
  if (props.editData) {
    const multi = safeParseJson(props.editData.nameMultilingual, { '1': props.editData.name || '' })
    if (!multi['1']) multi['1'] = props.editData.name || ''
    form.value = {
      name: props.editData.name || '',
      code: props.editData.code || '',
      nameMultilingual: multi,
    }
  } else {
    form.value = { name: '', code: '', nameMultilingual: { '1': '' } }
  }
})

// 多语言弹窗里改了「中文」名称时回填主输入框，避免两处不一致导致保存的仍是旧名
watch(
  () => form.value.nameMultilingual?.['1'],
  (v) => {
    if (v !== undefined && v !== form.value.name) form.value.name = v
  },
)

async function handleSave() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  const multi = { ...(form.value.nameMultilingual || {}) }
  // 以主输入框为准（用户可直接在主输入框改名）；主输入框为空时才回退到多语言的「中文」项
  const name = (form.value.name || multi['1'] || '').trim()
  if (!name) {
    message.warning('请输入分类名称')
    return
  }
  multi['1'] = name

  const payload = {
    name,
    code: (form.value.code || '').trim(),
    nameMultilingual: JSON.stringify(multi),
  }

  submitting.value = true
  try {
    const res = isEdit.value
      ? await updateCustomSaleCategory({ ...payload, id: props.editData.id })
      : await addCustomSaleCategory({ ...payload, entryId: props.entryId, parentId: Number(props.parentId) || 0 })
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
    :title="isEdit ? '编辑分类' : '新增分类'"
    :width="520"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '90px' }">
      <a-form-item label="分类名称" name="name">
        <div class="name-row">
          <a-input v-model:value="form.name" placeholder="请输入分类名称" :maxlength="20" show-count />
          <a-button type="link" class="p-0" @click="langVisible = true">
            <template #icon><GlobalOutlined /></template>多语言
          </a-button>
        </div>
      </a-form-item>
      <a-form-item label="分类编码" name="code">
        <a-input
          v-model:value="form.code"
          placeholder="请输入分类编码（如 cloud_storage）"
          :maxlength="64"
          show-count
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSave">
        <template #icon><CheckOutlined /></template>确定
      </a-button>
    </template>

    <!-- 多语言弹窗必须嵌套在本弹窗内部：antdv 据此递增 z-index，否则会被外层遮罩盖住无法操作 -->
    <MultilingualDialog
      v-model="langVisible"
      v-model:data="form.nameMultilingual"
      :show-word-limit="true"
      :maxlength="20"
      dialog-title="分类名称—多语言翻译"
    />
  </a-modal>
</template>

<style scoped>
.name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.name-row :deep(.ant-input-affix-wrapper),
.name-row :deep(input) {
  flex: 1;
  min-width: 0;
}
</style>
