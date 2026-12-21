<script setup>
import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, PlusOutlined } from '@antdv-next/icons'
import RichEditor from '@/components/richEditor/RichEditor.vue'
import { buildInitHtml, richTextEmpty } from '@/utils/richText.js'
import {
  getTapdWorkspaceList,
  getTapdCategoryList,
  getTapdStoryPriority,
  getTapdBugSource,
  getTapdBugPriority,
  getTapdBugSeverity,
  getTapdMemberList,
  createTapdStory,
  createTapdBug,
} from '@/api/customer/tapd.js'

const { message } = App.useApp()

// 创建TAPD抽屉：空间未选择时下方字段全部为空/禁用；选中空间后按类型加载依赖下拉
const props = defineProps({
  ticketNo: String,
  defaultTitle: String,
  defaultDescription: String,
  // 工单附件 URL 数组（用于"插入工单附件"按钮）
  ticketAttachments: { type: Array, default: () => [] },
})
const emit = defineEmits(['created'])

const open = defineModel('open', { type: Boolean, default: false })

const submitting = ref(false)
const workspaceOptions = ref([])
const categoryOptions = ref([])
const priorityOptions = ref([])
const sourceField = ref('')
const sourceOptions = ref([])
const bugPriorityOptions = ref([])
const severityOptions = ref([])
const memberOptions = ref([])

const form = reactive({
  workspaceId: '',
  type: 'story', // story=需求 bug=缺陷
  categoryId: '',
  priorityLabel: '',
  source: '',
  sourceField: '',
  bugPriority: '',
  severity: '',
  owner: '',
  creator: '',
  title: '',
  description: '', // 富文本 HTML
})

const isStory = () => form.type === 'story'

// 依赖下拉 placeholder：未选空间时提示先选空间；已选后提示各自语义（如"请选择需求分类"）
function ph(label) {
  return !form.workspaceId ? '请先选择空间' : `请选择${label}`
}

// 切换类型：清空依赖字段并重新加载
function onTypeChange() {
  resetDependFields()
  loadDependOptions()
}

// 选择空间：清空依赖字段并加载
function onWorkspaceChange() {
  resetDependFields()
  loadDependOptions()
}

// 清空类型相关的依赖字段
function resetDependFields() {
  categoryOptions.value = []
  priorityOptions.value = []
  sourceOptions.value = []
  bugPriorityOptions.value = []
  severityOptions.value = []
  memberOptions.value = []
  form.categoryId = ''
  form.priorityLabel = ''
  form.source = ''
  form.sourceField = ''
  form.bugPriority = ''
  form.severity = ''
  form.owner = ''
  form.creator = ''
}

async function loadDependOptions() {
  if (!form.workspaceId) return
  // 成员（处理人/创建人）
  getTapdMemberList({ workspaceId: form.workspaceId }).then(res => {
    memberOptions.value = res.data.list || []
  }).catch(() => { })
  if (isStory()) {
    getTapdCategoryList({ workspaceId: form.workspaceId }).then(res => {
      categoryOptions.value = res.data.list || []
    }).catch(() => { })
    getTapdStoryPriority({ workspaceId: form.workspaceId }).then(res => {
      priorityOptions.value = res.data.options || []
    }).catch(() => { })
  } else {
    getTapdBugSource({ workspaceId: form.workspaceId }).then(res => {
      sourceField.value = res.data.field || ''
      sourceOptions.value = res.data.options || []
    }).catch(() => { })
    getTapdBugPriority({ workspaceId: form.workspaceId }).then(res => {
      bugPriorityOptions.value = res.data.options || []
    }).catch(() => { })
    getTapdBugSeverity({ workspaceId: form.workspaceId }).then(res => {
      severityOptions.value = res.data.options || []
    }).catch(() => { })
  }
}

// 打开抽屉时初始化
watch(() => open.value, (val) => {
  if (!val) return
  form.workspaceId = ''
  form.type = 'story'
  form.title = props.defaultTitle || ''
  // R3/R4：工单描述 + 工单附件 → 富文本初始内容（图片嵌入/文件转链接）
  form.description = buildInitHtml(props.defaultDescription, props.ticketAttachments)
  resetDependFields()
  // 加载空间列表（过滤仅展示 project，可创建对象）
  getTapdWorkspaceList({ category: 'project' }).then(res => {
    workspaceOptions.value = (res.data.list || []).filter(item => item.category === 'project')
  }).catch(() => {
    workspaceOptions.value = []
  })
})

function validate() {
  if (!form.workspaceId) { message.warning('请选择空间'); return false }
  if (!form.title.trim()) { message.warning('请输入标题'); return false }
  // R7：富文本无实质内容不可提交
  if (richTextEmpty(form.description)) { message.warning('请填写内容'); return false }
  if (isStory()) {
    if (!form.categoryId) { message.warning('请选择需求分类'); return false }
    if (!form.priorityLabel) { message.warning('请选择需求优先级'); return false }
    if (!form.creator) { message.warning('请选择创建人'); return false }
  } else {
    if (!form.source) { message.warning('请选择问题来源'); return false }
    if (!form.bugPriority) { message.warning('请选择优先级'); return false }
    if (!form.severity) { message.warning('请选择严重程度'); return false }
  }
  return true
}

function submit() {
  if (!validate()) return
  submitting.value = true
  const base = {
    ticketNo: props.ticketNo,
    workspaceId: form.workspaceId,
    title: form.title.trim(),
    description: form.description, // 富文本 HTML 原样提交（不再 trim）
    owner: form.owner,
  }
  const call = isStory()
    ? createTapdStory({ ...base, name: base.title, categoryId: form.categoryId, priorityLabel: form.priorityLabel, creator: form.creator })
    : createTapdBug({ ...base, source: form.source, sourceField: sourceField.value, priority: form.bugPriority, severity: form.severity, reporter: form.creator })
  call.then(res => {
    if (res.code !== 0) return
    message.success('TAPD创建成功')
    open.value = false
    emit('created')
  }).catch(err => {
    // 后端返回创建失败原因（含 TAPD 侧错误），抽屉保持打开可重试
    message.error(err?.msg || err?.message || 'TAPD创建失败')
  }).finally(() => { submitting.value = false })
}
</script>

<template>
  <a-drawer v-model:open="open" title="创建TAPD" :size="760" destroy-on-hidden
    :styles="{ footer: { display: 'flex', justifyContent: 'flex-end', gap: '8px' } }">
    <a-form :label-col="{ flex: '110px' }" label-align="right">
      <!-- 公共字段 -->
      <a-form-item label="选择空间" required>
        <a-select v-model:value="form.workspaceId" placeholder="请选择空间" show-search option-filter-prop="label"
          allow-clear style="width: 100%" @change="onWorkspaceChange"
          :options="workspaceOptions.map(ws => ({ value: ws.id, label: ws.name }))" />
      </a-form-item>
      <a-form-item label="选择类型" required>
        <a-radio-group v-model:value="form.type" @change="onTypeChange"
          :options="[{ value: 'story', label: '需求' }, { value: 'bug', label: '缺陷' }]" />
      </a-form-item>

      <!-- 需求 -->
      <template v-if="isStory()">
        <a-form-item label="需求分类" required>
          <a-select v-model:value="form.categoryId" :disabled="!form.workspaceId" :placeholder="ph('需求分类')" show-search
            option-filter-prop="label" allow-clear style="width: 100%"
            :options="categoryOptions.map(opt => ({ value: opt.id, label: opt.name }))" />
        </a-form-item>
        <a-form-item label="需求优先级" required>
          <a-select v-model:value="form.priorityLabel" :disabled="!form.workspaceId" :placeholder="ph('需求优先级')"
            show-search option-filter-prop="label" allow-clear style="width: 100%"
            :options="priorityOptions.map(opt => ({ value: opt.value, label: opt.label }))" />
        </a-form-item>
        <a-form-item label="处理人">
          <a-select v-model:value="form.owner" :disabled="!form.workspaceId" :placeholder="ph('处理人')" show-search
            :option-filter-prop="['label', 'value']" allow-clear style="width: 100%"
            :options="memberOptions.map(m => ({ value: m.user, label: m.name || m.user }))" />
        </a-form-item>
        <a-form-item label="创建人" required>
          <a-select v-model:value="form.creator" :disabled="!form.workspaceId" :placeholder="ph('创建人')" show-search
            :option-filter-prop="['label', 'value']" allow-clear style="width: 100%"
            :options="memberOptions.map(m => ({ value: m.user, label: m.name || m.user }))" />
        </a-form-item>
        <a-form-item label="需求标题" required>
          <a-input v-model:value="form.title" :maxlength="100" />
        </a-form-item>
        <a-form-item label="需求内容">
          <RichEditor v-model="form.description" :insert-ticket-files="props.ticketAttachments" />
        </a-form-item>
      </template>

      <!-- 缺陷 -->
      <template v-else>
        <a-form-item label="问题来源" required>
          <a-select v-model:value="form.source" :disabled="!form.workspaceId" :placeholder="ph('问题来源')" show-search
            :option-filter-prop="['label', 'value']" allow-clear style="width: 100%"
            :options="sourceOptions.map(opt => ({ value: opt.value, label: opt.label }))" />
        </a-form-item>
        <a-form-item label="优先级" required>
          <a-select v-model:value="form.bugPriority" :disabled="!form.workspaceId" :placeholder="ph('优先级')" show-search
            :option-filter-prop="['label', 'value']" allow-clear style="width: 100%"
            :options="bugPriorityOptions.map(opt => ({ value: opt.value, label: opt.label }))" />
        </a-form-item>
        <a-form-item label="严重程度" required>
          <a-select v-model:value="form.severity" :disabled="!form.workspaceId" :placeholder="ph('严重程度')" show-search
            :option-filter-prop="['label', 'value']" allow-clear style="width: 100%"
            :options="severityOptions.map(opt => ({ value: opt.value, label: opt.label }))" />
        </a-form-item>
        <a-form-item label="处理人">
          <a-select v-model:value="form.owner" :disabled="!form.workspaceId" :placeholder="ph('处理人')" show-search
            :option-filter-prop="['label', 'value']" allow-clear style="width: 100%"
            :options="memberOptions.map(m => ({ value: m.user, label: m.name || m.user }))" />
        </a-form-item>
        <a-form-item label="创建人">
          <a-select v-model:value="form.creator" :disabled="!form.workspaceId" :placeholder="ph('创建人')" show-search
            :option-filter-prop="['label', 'value']" allow-clear style="width: 100%"
            :options="memberOptions.map(m => ({ value: m.user, label: m.name || m.user }))" />
        </a-form-item>
        <a-form-item label="缺陷标题" required>
          <a-input v-model:value="form.title" :maxlength="100" />
        </a-form-item>
        <a-form-item label="缺陷内容">
          <RichEditor v-model="form.description" :insert-ticket-files="props.ticketAttachments" />
        </a-form-item>
      </template>
    </a-form>

    <template #footer>
      <a-button @click="open = false">
        <template #icon>
          <CloseOutlined />
        </template>取消
      </a-button>
      <a-button type="primary" :loading="submitting" @click="submit">
        <template #icon>
          <PlusOutlined />
        </template>{{ isStory() ? '创建需求' : '创建缺陷' }}
      </a-button>
    </template>
  </a-drawer>
</template>
