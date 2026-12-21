<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, CloseOutlined, CheckOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
  addAlgorithm,
  updateAlgorithm,
  getAlgorithmDetail
} from '@/api/algorithm'
import { useAppStore } from '@/stores/app'

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
  mode: { type: String, default: 'add' },
  data: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['success'])

const { message } = App.useApp()
const appStore = useAppStore()

const formRef = ref(null)
const submitLoading = ref(false)
const detailLoading = ref(false)

const form = reactive({
  AIIoTType: '',
  AIIoTName: '',
  algorithmType: 1,
  descr: '',
  icon: ''
})

const rules = {
  AIIoTType: [{ required: true, message: '请输入 AlgorithmID', trigger: 'blur' }],
  AIIoTName: [{ required: true, message: '请输入算法名称', trigger: 'blur' }]
}

const title = computed(() => props.mode === 'add' ? '添加算法' : '编辑算法')

const algorithmTypeOptions = [
  { value: 1, label: '设备端' },
  { value: 2, label: '平台' }
]

const uploadAction = computed(() => `${import.meta.env.VITE_APP_BASE_API}/common/uploadCos`)
const uploadHeaders = computed(() => ({ Authorization: appStore.requestToken }))

function resetForm() {
  form.AIIoTType = ''
  form.AIIoTName = ''
  form.algorithmType = 1
  form.descr = ''
  form.icon = ''
  formRef.value?.resetFields()
}

async function loadDetail() {
  if (!props.data?.id && !props.data?.AIIoTType) return
  detailLoading.value = true
  try {
    const res = await getAlgorithmDetail({ id: props.data.id })
    if (res.code === 0 && res.data) {
      const d = res.data
      form.AIIoTType = String(d.AIIoTType ?? '')
      form.AIIoTName = d.AIIoTName || ''
      form.algorithmType = d.algorithmType || 1
      form.descr = d.descr || ''
      form.icon = d.icon || ''
    }
  } finally {
    detailLoading.value = false
  }
}

function handleIconSuccess(res) {
  if (res.code === 0 && res.data?.fileUrl) {
    form.icon = res.data.fileUrl.trim()
  } else {
    message.error('图标上传失败')
  }
}

function handleUploadChange(info) {
  if (info.file.status === 'done') {
    handleIconSuccess(info.file.response || {})
  }
}

function handleIconRemove() {
  form.icon = ''
}

function beforeIconUpload(file) {
  const isImage = file.type.startsWith('image/')
  if (!isImage) {
    message.error('请上传图片文件')
    return false
  }
  const isLt2M = file.size / 1024 / 1024 < 2
  if (!isLt2M) {
    message.error('图片大小不能超过 2MB')
    return false
  }
  return true
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitLoading.value = true
  try {
    const payload = {
      AIIoTType: Number(form.AIIoTType),
      AIIoTName: form.AIIoTName,
      algorithmType: form.algorithmType,
      descr: form.descr,
      icon: form.icon
    }

    let res
    if (props.mode === 'add') {
      res = await addAlgorithm(payload)
    } else {
      res = await updateAlgorithm({ id: props.data.id, ...payload })
    }

    if (res.code === 0) {
      message.success(props.mode === 'add' ? '创建成功' : '保存成功')
      visible.value = false
      emit('success')
    }
  } finally {
    submitLoading.value = false
  }
}

watch(visible, (val) => {
  if (val) {
    if (props.mode === 'edit' && props.data) {
      loadDetail()
    } else {
      resetForm()
    }
  }
})
</script>

<template>
  <a-modal v-model:open="visible" :title="title" :width="520" :style="{ top: '5vh' }" :mask="{ closable: false }" destroy-on-hidden>
    <a-spin :spinning="detailLoading">
      <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '110px' }">
        <a-form-item label="算法ID" name="AIIoTType">
          <a-input v-model:value="form.AIIoTType" placeholder="如 4001" :disabled="mode === 'edit'" />
        </a-form-item>
        <a-form-item label="算法名称" name="AIIoTName">
          <a-input v-model:value="form.AIIoTName" placeholder="请输入算法名称" />
        </a-form-item>
        <a-form-item label="算法类型" name="algorithmType">
          <a-radio-group v-model:value="form.algorithmType" :options="algorithmTypeOptions" option-type="button" />
        </a-form-item>
        <a-form-item label="描述" name="descr">
          <a-textarea v-model:value="form.descr" :rows="3" :maxlength="512" show-count placeholder="请输入描述" />
        </a-form-item>
        <a-form-item label="图标" name="icon">
          <a-upload
            :action="uploadAction"
            :headers="uploadHeaders"
            :show-upload-list="false"
            accept="image/*"
            :before-upload="beforeIconUpload"
            @change="handleUploadChange"
          >
            <img v-if="form.icon" :src="form.icon" class="icon-preview" />
            <a-button v-else>
              <template #icon><PlusOutlined /></template>
              上传图标
            </a-button>
          </a-upload>
          <a-button v-if="form.icon" type="link" danger size="small" class="ml-8" @click="handleIconRemove"><template #icon><DeleteOutlined /></template>移除</a-button>
        </a-form-item>
      </a-form>
    </a-spin>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitLoading" @click="handleSubmit"><template #icon><CheckOutlined /></template>{{ mode === 'add' ? '确认创建' : '确认保存' }}</a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.icon-preview {
  width: 48px;
  height: 48px;
  object-fit: contain;
  border-radius: 6px;
  border: 1px solid #ebeef5;
  cursor: pointer;
}
</style>
