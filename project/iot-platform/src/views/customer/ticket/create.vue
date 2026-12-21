<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined, CheckOutlined, CloseOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@antdv-next/icons'
import { createTicket, getTicketProjectList, addTicketProject } from '@/api/customer/ticket.js'
import BatchUpload from '@/components/BatchUpload.vue'
import TicketAppSelect from '@/components/select/ticketAppSelect.vue'

const { message } = App.useApp()

const router = useRouter()

const formRef = ref(null)
const submitting = ref(false)

const form = reactive({
  title: '',
  category: '',
  priority: 2,
  description: '',
  attachments: [],
  appId: undefined,   // 所属App（系统平台ID），未选择时为空
  projectId: undefined // 所属项目ID，未选择时为空
})

const categoryOptions = [
  { value: 1, label: '技术对接' },
  { value: 2, label: 'BUG' },
  { value: 3, label: '需求' },
  { value: 4, label: '其他' }
]

const priorityOptions = [
  { value: 1, label: '低' },
  { value: 2, label: '普通' },
  { value: 3, label: '高' },
  { value: 4, label: '紧急' }
]

const rules = {
  title: [{ required: true, message: '请填写工单标题' }],
  category: [{ required: true, message: '请选择工单分类' }],
  description: [
    { required: true, message: '请填写问题描述' },
    { min: 10, message: '问题描述不少于10字' }
  ]
}

// 所属项目
const projectOptions = ref([])
const addProjectVisible = ref(false)
const newProjectName = ref('')
const projectSaving = ref(false)

const projectSelectOptions = computed(() => projectOptions.value.map(p => ({ value: p.id, label: p.name })))

async function loadProjects() {
  const res = await getTicketProjectList({ page: 1, pageSize: 500 })
  if (res.code !== 0) return
  projectOptions.value = res.data.list || []
}

function openAddProject() {
  newProjectName.value = ''
  addProjectVisible.value = true
}

async function submitProject() {
  const name = newProjectName.value.trim()
  if (!name) { message.warning('请输入项目名称'); return }
  projectSaving.value = true
  try {
    const res = await addTicketProject({ name })
    if (res.code !== 0) return
    message.success('项目已添加')
    addProjectVisible.value = false
    await loadProjects()
    form.projectId = res.data?.id || form.projectId
  } finally {
    projectSaving.value = false
  }
}

async function onSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  submitting.value = true
  try {
    const res = await createTicket({ ...form })
    if (res.code !== 0) return
    message.success('工单提交成功')
    router.push('/customer/ticket/list')
  } catch {
    message.error('提交失败，请检查网络后重试')
  } finally {
    submitting.value = false
  }
}

function onReset() {
  formRef.value?.resetFields()
  form.attachments = []
  form.appId = undefined
  form.projectId = undefined
}

loadProjects()
</script>

<template>
  <hmContainer hide-title>
    <a-card>
      <template #title>
        <div class="flex items-center gap-8">
          <a-button type="text" @click="router.push('/customer/ticket/list')">
            <template #icon><ArrowLeftOutlined /></template>
          </a-button>
          <span class="text-16 font-600">提交工单</span>
        </div>
      </template>
      <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }" label-align="right" class="max-w-800">
        <a-form-item label="工单标题" name="title">
          <a-input v-model:value="form.title" :maxlength="100" show-count placeholder="请输入工单标题（最多100字）" />
        </a-form-item>
        <a-form-item label="工单分类" name="category">
          <a-radio-group v-model:value="form.category" :options="categoryOptions" />
        </a-form-item>
        <a-form-item label="所属App">
          <ticket-app-select v-model="form.appId" placeholder="请选择所属App" style="width: 360px" />
        </a-form-item>
        <a-form-item label="所属项目">
          <div class="flex items-center gap-8" style="width: 360px">
            <a-select v-model:value="form.projectId" placeholder="请选择所属项目" allow-clear show-search style="flex:1" :options="projectSelectOptions" :option-filter-prop="['label', 'value']" />
            <a-button @click="openAddProject"><template #icon><PlusOutlined /></template>添加项目</a-button>
          </div>
        </a-form-item>
        <a-form-item label="优先级">
          <a-radio-group v-model:value="form.priority" :options="priorityOptions" />
        </a-form-item>
        <a-form-item label="问题描述" name="description">
          <a-textarea v-model:value="form.description" :rows="6" :maxlength="5000" show-count placeholder="请详细描述您遇到的问题（不少于10字）" />
        </a-form-item>
        <a-form-item label="附件">
          <BatchUpload
            v-model="form.attachments"
            accept=".jpg,.jpeg,.png,.gif,.bmp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip,.rar,.7z,.gz,.tar"
            :max-count="5"
            :max-size="30"
          />
        </a-form-item>
        <a-form-item>
          <a-button type="primary" :loading="submitting" @click="onSubmit"><template #icon><CheckOutlined /></template>提交工单</a-button>
          <a-button class="ml-8" @click="onReset"><template #icon><ReloadOutlined /></template>重置</a-button>
        </a-form-item>
      </a-form>
    </a-card>
    <a-modal v-model:open="addProjectVisible" title="添加项目" :width="420" destroy-on-hidden>
      <a-input v-model:value="newProjectName" :maxlength="50" show-count placeholder="请输入项目名称（最多50字）" @press-enter="submitProject" />
      <template #footer>
        <a-button @click="addProjectVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="projectSaving" @click="submitProject"><template #icon><SaveOutlined /></template>保存</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>
