<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined, CheckOutlined, CloseOutlined, DeleteOutlined, EditOutlined, PlusOutlined, SaveOutlined, SendOutlined, UndoOutlined } from '@antdv-next/icons'
import { getTicketDetail, confirmResolvedTicket, reopenTicket, editTicket, deleteTicket, enterpriseCloseTicket, addEnterpriseComment, getTicketProjectList, addTicketProject } from '@/api/customer/ticket.js'
import { fmtUnix } from '@/utils/index.js'
import TicketAppSelect from '@/components/select/ticketAppSelect.vue'
import BatchUpload from '@/components/BatchUpload.vue'
import TicketCommentAttachments from '@/components/ticketCommentAttachments/index.vue'

const { message, modal } = App.useApp()

const route = useRoute()
const router = useRouter()
const ticket = ref(null)
const loading = ref(true)
const editing = ref(false)
const replyContent = ref('')
const replyAttachments = ref([])
const replySubmitting = ref(false)

const editForm = reactive({ title: '', category: 0, priority: 2, description: '', appId: undefined, projectId: undefined })

// 所属项目（编辑时可选择/新增，与提交工单页一致）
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
    editForm.projectId = res.data?.id || editForm.projectId
  } finally {
    projectSaving.value = false
  }
}

loadProjects()

const statusMap = {
  1: { label: '待处理', color: 'default' },
  2: { label: '处理中', color: 'orange' },
  3: { label: '已解决', color: 'green' },
  4: { label: '已关闭', color: 'default' }
}

const categoryMap = { 1: '技术对接', 2: 'BUG', 3: '需求', 4: '其他' }
const categoryOptions = [
  { value: 1, label: '技术对接' }, { value: 2, label: 'BUG' },
  { value: 3, label: '需求' }, { value: 4, label: '其他' }
]
const priorityOptions = [
  { value: 1, label: '低' }, { value: 2, label: '普通' },
  { value: 3, label: '高' }, { value: 4, label: '紧急' }
]
const priorityMap = {
  1: { label: '低', color: 'default' },
  2: { label: '普通', color: 'default' },
  3: { label: '高', color: 'orange' },
  4: { label: '紧急', color: 'red' }
}

const authorTypeMap = {
  3: { label: '系统', color: 'default' },
  2: { label: '客服', color: 'green' },
  1: { label: '企业', color: 'blue' }
}

const ticketNo = route.params.ticketNo
const timelineBodyRef = ref(null)

// 附件文件名
function fileName(url) {
  const raw = String(url).split('/').filter(Boolean).pop() || url
  try { return decodeURIComponent(raw) } catch { return raw }
}

// 时间线滚动到底部（最新一条在最下）
function scrollTimelineToBottom() {
  nextTick(() => {
    const el = timelineBodyRef.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function fetchDetail() {
  loading.value = true
  getTicketDetail(ticketNo).then(res => {
    ticket.value = res.data
    scrollTimelineToBottom()
  }).catch(() => {
    message.warning('工单不存在或已被删除')
    router.push('/customer/ticket/list')
  }).finally(() => { loading.value = false })
}

function enterEditMode() {
  Object.assign(editForm, {
    title: ticket.value.title,
    category: ticket.value.category,
    priority: ticket.value.priority || 2,
    description: ticket.value.description,
    appId: ticket.value.appId || undefined,
    projectId: ticket.value.projectId || undefined
  })
  editing.value = true
}

function cancelEdit() { editing.value = false }

function submitEdit() {
  editTicket({ ticketNo, ...editForm }).then(res => {
    if (res.code !== 0) return
    message.success('保存成功')
    editing.value = false
    fetchDetail()
  })
}

function handleDelete() {
  modal.confirm({
    title: '确认删除',
    content: '确认删除该工单？删除后不可恢复',
    okButtonProps: { danger: true },
    onOk: () => deleteTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已删除')
      router.push('/customer/ticket/list')
    }),
  })
}

function handleEnterpriseClose() {
  modal.confirm({
    title: '确认关闭',
    content: '确认关闭该工单？关闭后不可重新打开',
    okButtonProps: { danger: true },
    onOk: () => enterpriseCloseTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已关闭')
      fetchDetail()
    }),
  })
}

function handleConfirmResolved() {
  modal.confirm({
    title: '确认解决',
    content: '确认问题已解决？',
    onOk: () => confirmResolvedTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('已确认解决，工单已关闭')
      fetchDetail()
    }),
  })
}

function handleReopen() {
  if (ticket.value?.companyStatus == 3) {
    message.warning('企业已注销，无法重新打开工单')
    return
  }
  modal.confirm({
    title: '重新打开',
    content: '确认重新打开此工单？',
    onOk: () => reopenTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已重新打开')
      fetchDetail()
    }),
  })
}

function submitReply() {
  const content = replyContent.value.trim()
  if (!content) {
    message.warning('请输入回复内容')
    return
  }
  replySubmitting.value = true
  addEnterpriseComment({
    ticketNo,
    content,
    attachments: replyAttachments.value,
  }).then(res => {
    if (res.code !== 0) return
    message.success('回复成功')
    replyContent.value = ''
    replyAttachments.value = []
    fetchDetail()
  }).finally(() => { replySubmitting.value = false })
}

// ==================== 展示模式描述项 ====================
const baseItems = computed(() => {
  if (!ticket.value) return []
  const t = ticket.value
  const items = [
    { key: 'ticketNo', label: '工单编号', content: t.ticketNo },
    { key: 'category', label: '工单分类', content: categoryMap[t.category] || t.category },
    { key: 'priority', label: '优先级' },
    { key: 'status', label: '状态' },
    { key: 'app', label: '所属App', content: t.appName || '-' },
    { key: 'project', label: '所属项目', content: t.projectName || '-' },
    { key: 'title', label: '标题', content: t.title, span: 2 },
    { key: 'description', label: '问题描述', content: t.description, span: 2 },
  ]
  if (t.attachments?.length) {
    items.push({ key: 'attachments', label: '附件', span: 2 })
  }
  items.push(
    { key: 'createdAt', label: '创建时间', content: fmtUnix(t.createdAt) },
    { key: 'updatedAt', label: '最近更新', content: fmtUnix(t.updatedAt) },
  )
  return items
})

// ==================== 时间线项 ====================
const timelineItems = computed(() =>
  (ticket.value?.comments || []).map(item => {
    const author = authorTypeMap[item.authorType] || { label: '-', color: 'default' }
    return {
      key: item.id,
      content: item.content,
      attachments: item.attachments || [],
      color: author.color,
      createdAt: item.createdAt,
      authorLabel: author.label,
      authorColor: author.color,
    }
  })
)

onMounted(() => { fetchDetail() })
</script>

<template>
  <hmContainer>
    <div class="mb-12">
      <a-button type="link" @click="router.push('/customer/ticket/list')">
        <template #icon><ArrowLeftOutlined /></template> 返回工单列表
      </a-button>
    </div>

    <a-spin :spinning="loading">
      <template v-if="ticket">
        <!-- 工单信息 -->
        <a-card class="mb-12">
          <template #title>
            <div class="flex items-center justify-between">
              <span class="text-16 font-600">工单信息</span>
              <div class="flex items-center gap-8">
                <template v-if="ticket.status == 1">
                  <a-button type="primary" @click="enterEditMode"><template #icon><EditOutlined /></template>编辑</a-button>
                  <a-button danger @click="handleDelete"><template #icon><DeleteOutlined /></template>删除</a-button>
                </template>
                <!-- 待处理已通过编辑/删除按钮体现，右上角不重复展示 -->
                <a-tag v-if="ticket.status != 1" :color="statusMap[ticket.status]?.color">{{ statusMap[ticket.status]?.label }}</a-tag>
              </div>
            </div>
          </template>

          <!-- 编辑模式 -->
          <template v-if="editing">
            <a-form :label-col="{ flex: '100px' }" label-align="right" class="max-w-800">
              <a-form-item label="标题"><a-input v-model:value="editForm.title" :maxlength="100" /></a-form-item>
              <a-form-item label="工单分类">
                <a-select v-model:value="editForm.category" :options="categoryOptions" style="width: 200px" />
              </a-form-item>
              <a-form-item label="优先级">
                <a-select v-model:value="editForm.priority" :options="priorityOptions" style="width: 200px" />
              </a-form-item>
              <a-form-item label="所属App">
                <ticket-app-select v-model="editForm.appId" placeholder="请选择所属App" style="width: 360px" />
              </a-form-item>
              <a-form-item label="所属项目">
                <div class="flex items-center gap-8" style="width: 360px">
                  <a-select v-model:value="editForm.projectId" placeholder="请选择所属项目" allow-clear show-search style="flex:1" :options="projectSelectOptions" />
                  <a-button @click="openAddProject"><template #icon><PlusOutlined /></template>添加项目</a-button>
                </div>
              </a-form-item>
              <a-form-item label="问题描述"><a-textarea v-model:value="editForm.description" :rows="6" :maxlength="5000" /></a-form-item>
              <a-form-item label="附件">
                <div v-if="ticket.attachments?.length">
                  <a-tag v-for="(url, idx) in ticket.attachments" :key="idx" class="mr-4 mb-4">
                    {{ fileName(url) }}
                  </a-tag>
                </div>
                <span class="c-secondary text-12">附件不可修改</span>
              </a-form-item>
            </a-form>
            <div class="flex gap-12 mt-8">
              <a-button type="primary" @click="submitEdit"><template #icon><SaveOutlined /></template>保存</a-button>
              <a-button @click="cancelEdit"><template #icon><CloseOutlined /></template>取消</a-button>
            </div>
          </template>

          <!-- 展示模式 -->
          <a-descriptions v-else :column="2" bordered :items="baseItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'priority'">
                <a-tag :color="priorityMap[ticket.priority]?.color">{{ priorityMap[ticket.priority]?.label }}</a-tag>
              </template>
              <template v-else-if="item.key === 'status'">
                <a-tag :color="statusMap[ticket.status]?.color">{{ statusMap[ticket.status]?.label }}</a-tag>
              </template>
              <template v-else-if="item.key === 'attachments'">
                <div v-for="(url, idx) in ticket.attachments" :key="idx" class="text-13">
                  <a :href="url" target="_blank">{{ fileName(url) }}</a>
                </div>
              </template>
              <template v-else>{{ item.content }}</template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 处理进展时间线 -->
        <a-card class="mb-12">
          <template #title><span class="text-16 font-600">处理进展</span></template>
          <div ref="timelineBodyRef" class="timeline-body">
            <a-timeline v-if="ticket.comments?.length" :items="timelineItems">
              <template #contentRender="{ item }">
                <div class="flex items-center gap-8 mb-4 text-12 c-secondary">
                  <span>{{ fmtUnix(item.createdAt) }}</span>
                  <a-tag :color="item.authorColor">{{ item.authorLabel }}</a-tag>
                </div>
                <span>{{ item.content }}</span>
                <TicketCommentAttachments :attachments="item.attachments" />
              </template>
            </a-timeline>
            <a-empty v-else description="暂无处理进展" />
          </div>
        </a-card>

        <!-- 企业回复（仅处理中 status=2 可回复） -->
        <a-card v-if="ticket.status === 2" class="mb-12">
          <template #title><span class="text-16 font-600">回复工单</span></template>
          <a-textarea
            v-model:value="replyContent"
            :rows="4"
            :maxlength="2000"
            show-count
            placeholder="请输入回复内容，客服将收到你的最新说明"
          />
          <BatchUpload
            v-model="replyAttachments"
            class="mt-8"
            compact
            :max-count="5"
            :max-size="30"
          />
          <div class="flex justify-end mt-8">
            <a-button type="primary" :loading="replySubmitting" @click="submitReply"><template #icon><SendOutlined /></template>发送回复</a-button>
          </div>
        </a-card>

        <!-- 操作按钮 -->
        <div class="flex gap-12 justify-center">
          <template v-if="ticket.status === 3">
            <a-button type="primary" @click="handleConfirmResolved"><template #icon><CheckOutlined /></template>确认解决</a-button>
            <a-button color="orange" variant="outlined" @click="handleReopen"><template #icon><UndoOutlined /></template>重新打开</a-button>
          </template>
          <template v-if="ticket.status === 2 || ticket.status === 3">
            <a-button danger @click="handleEnterpriseClose"><template #icon><CloseOutlined /></template>关闭工单</a-button>
          </template>
        </div>
      </template>
    </a-spin>

    <!-- 添加项目 -->
    <a-modal v-model:open="addProjectVisible" title="添加项目" :width="420" destroy-on-hidden>
      <a-input v-model:value="newProjectName" :maxlength="50" show-count placeholder="请输入项目名称（最多50字）" @press-enter="submitProject" />
      <template #footer>
        <a-button @click="addProjectVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="projectSaving" @click="submitProject"><template #icon><SaveOutlined /></template>保存</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
/* 时间线限高，超出滚动 */
.timeline-body {
  max-height: 420px;
  overflow-y: auto;
  padding-right: 8px;
}
</style>
