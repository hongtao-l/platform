<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import {
  ArrowLeftOutlined, WarningFilled, CheckOutlined, CloseOutlined, DeleteOutlined, EditOutlined,
  EyeOutlined, PlusOutlined, SaveOutlined, SendOutlined,
  FileZipOutlined, FilePdfOutlined, FileExcelOutlined, FileWordOutlined,
  FilePptOutlined, FileTextOutlined,
} from '@antdv-next/icons'
import { getTicketManageDetail, resolveTicket, closeTicket, releaseTicket, addTicketComment, updateTicketPriority, updateTicketCategory, editTicketManage, deleteTicketManage, claimTicket, assignTicket, updateTicketIssueType } from '@/api/customer/ticketManage.js'
import { TICKET_ISSUE_TYPE_OPTIONS } from '../ticket/constants.js'

import { getCsSelectOptions } from '@/api/customer/csAccount.js'
import { getTicketTapd } from '@/api/customer/tapd.js'
import { fmtUnix } from '@/utils/index.js'
import { sanitizeRichHtml, formatFileSize } from '@/utils/richText.js'
import TapdDrawer from '@/components/tapdDrawer/index.vue'
import BatchUpload from '@/components/BatchUpload.vue'
import TicketCommentAttachments from '@/components/ticketCommentAttachments/index.vue'

const { message, modal } = App.useApp()

const route = useRoute()
const router = useRouter()
const ticket = ref(null)
const loading = ref(true)
const commentInput = ref('')
const commentAttachments = ref([])
const submitting = ref(false)
const editing = ref(false)

const editForm = reactive({ title: '', category: 0, priority: 2, description: '', appId: 0, appName: '', projectId: 0 })

// 分配弹窗
const dialogVisible = ref(false)
const csOptions = ref([])
const selectedCsId = ref(null)

// TAPD 抽屉
const tapdDrawerVisible = ref(false)
const tapdInfo = ref(null)
const tapdInfoLoading = ref(false)

const statusMap = {
  1: { label: '待处理', color: 'default' },
  2: { label: '处理中', color: 'orange' },
  3: { label: '已解决', color: 'green' },
  4: { label: '已关闭', color: 'default' }
}
const categoryOptions = [
  { value: 1, label: '技术对接' }, { value: 2, label: 'BUG' },
  { value: 3, label: '需求' }, { value: 4, label: '其他' }
]
const priorityOptions = [
  { value: 1, label: '低' }, { value: 2, label: '普通' },
  { value: 3, label: '高' }, { value: 4, label: '紧急' }
]
const issueTypeOptions = TICKET_ISSUE_TYPE_OPTIONS
const authorTypeMap = {
  3: { label: '系统', color: 'default' },
  2: { label: '客服', color: 'green' },
  1: { label: '企业', color: 'blue' }
}

const ticketNo = route.params.ticketNo
// 来源：crm=客户详情页工单Tab进入；manage=工单管理页进入（默认）
const from = route.query.from === 'crm' ? 'crm' : 'manage'

// 分配弹窗选项
const csSelectOptions = computed(() => csOptions.value.map(cs => ({ value: cs.userId, label: `${cs.userName} (${cs.account})` })))

// 附件文件名
function fileName(url) {
  const raw = String(url).split('/').filter(Boolean).pop() || url
  try { return decodeURIComponent(raw) } catch { return raw }
}

// 附件大小（attachmentFiles 结构化数据中取）
function attSize(url) {
  const f = (ticket.value?.attachmentFiles || []).find(x => x.url === url)
  return f ? f.size : 0
}

// 附件文件图标（按类型分色）
function fileIcon(url) {
  const ext = (fileName(url).split('.').pop() || '').toLowerCase()
  const zip = ['zip', 'rar', '7z', 'tar', 'gz']
  const pdf = ['pdf']
  const excel = ['xls', 'xlsx', 'csv']
  const word = ['doc', 'docx']
  const ppt = ['ppt', 'pptx']
  if (zip.includes(ext)) return FileZipOutlined
  if (pdf.includes(ext)) return FilePdfOutlined
  if (excel.includes(ext)) return FileExcelOutlined
  if (word.includes(ext)) return FileWordOutlined
  if (ppt.includes(ext)) return FilePptOutlined
  return FileTextOutlined
}

// 是否图片附件（URL 扩展名判断）
function isImg(url) {
  return /\.(jpe?g|png|gif|bmp|webp|svg|ico)(\?|$)/i.test(String(url))
}

// 返回：按来源跳转（客户详情进入则回客户详情，工单管理进入则回工单管理）
function goBack() {
  if (from === 'crm') {
    router.back()
  } else {
    router.push('/customer/ticket-manage')
  }
}

function fetchDetail() {
  loading.value = true
  getTicketManageDetail(ticketNo).then(res => {
    // 问题类型为 0（未设置）时映射为 undefined，下拉展示占位符而非数字 0
    if (res.data.issueType === 0) res.data.issueType = undefined
    ticket.value = res.data
    fetchTapdInfo()
  }).catch(() => {
    message.warning('工单不存在')
    goBack()
  }).finally(() => { loading.value = false })
}

// 拉取 TAPD 映射信息（已创建展示状态与跳转地址）
function fetchTapdInfo() {
  tapdInfoLoading.value = true
  getTicketTapd(ticketNo).then(res => {
    tapdInfo.value = res.data.hasCreated ? res.data.info : null
    // 详情字段补充（便于模板统一引用）
    if (ticket.value) {
      ticket.value.tapdType = res.data.info?.tapdType || ''
      ticket.value.tapdStatus = res.data.info?.tapdStatus || ''
      ticket.value.tapdTitle = res.data.info?.ticketTitle || ''
      ticket.value.tapdWorkspaceId = res.data.info?.workspaceId || ''
      ticket.value.tapdId = res.data.info?.tapdId || ''
      ticket.value.tapdDescription = res.data.info?.tapdDescription || ''
    }
  }).catch(() => {
    tapdInfo.value = null
  }).finally(() => { tapdInfoLoading.value = false })
}

// TAPD 创建成功后刷新详情
function onTapdCreated() {
  fetchDetail()
}

// 前端拼接 TAPD 对象跳转地址：https://www.tapd.cn/tapd_fe/{workspace_id}/{story|bug}/detail/{id}
function buildTapdUrl(workspaceId, tapdType, tapdId) {
  if (!workspaceId || !tapdId) return ''
  if (tapdType !== 'story' && tapdType !== 'bug') return ''
  return `https://www.tapd.cn/tapd_fe/${workspaceId}/${tapdType}/detail/${tapdId}`
}

function viewTapd() {
  const url = buildTapdUrl(ticket.value?.tapdWorkspaceId, ticket.value?.tapdType, ticket.value?.tapdId)
  if (url) window.open(url, '_blank')
}

function addComment() {
  if (!commentInput.value.trim()) { message.warning('请输入回复内容'); return }
  submitting.value = true
  addTicketComment({
    ticketNo,
    content: commentInput.value,
    attachments: commentAttachments.value,
  }).then(res => {
    if (res.code !== 0) return
    message.success('回复已添加')
    commentInput.value = ''
    commentAttachments.value = []
    fetchDetail()
  }).finally(() => { submitting.value = false })
}

function changePriority(newVal) {
  updateTicketPriority({ ticketNo, priority: newVal }).then(res => {
    if (res.code !== 0) return
    message.success('优先级已更新')
  })
}

function changeCategory(newVal) {
  updateTicketCategory({ ticketNo, category: newVal }).then(res => {
    if (res.code !== 0) return
    message.success('工单分类已更新')
  })
}

function changeIssueType(newVal) {
  updateTicketIssueType({ ticketNo, issueType: newVal || 0 }).then(res => {
    if (res.code !== 0) return
    message.success('问题类型已更新')
  })
}

function enterEditMode() {
  Object.assign(editForm, {
    title: ticket.value.title,
    category: ticket.value.category,
    priority: ticket.value.priority || 2,
    description: ticket.value.description,
    // 所属App/所属项目不在编辑表单中修改，回填原值避免保存时被零值覆盖清空
    appId: ticket.value.appId || 0,
    projectId: ticket.value.projectId || 0
  })
  editing.value = true
}

function cancelEdit() { editing.value = false }

function submitEdit() {
  editTicketManage({ ticketNo, ...editForm }).then(res => {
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
    onOk: () => deleteTicketManage(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已删除')
      goBack()
    }),
  })
}

function handleClaimInDetail() {
  modal.confirm({
    title: '确认领取',
    content: '确认领取该工单？',
    onOk: () => claimTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('已领取')
      fetchDetail()
    }),
  })
}

function openAssignDialog() {
  getCsSelectOptions().then(res => {
    csOptions.value = res.data.list || []
    selectedCsId.value = null
    dialogVisible.value = true
  })
}

function confirmAssign() {
  if (!selectedCsId.value) { message.warning('请选择客服'); return }
  assignTicket(ticketNo, { handlerId: selectedCsId.value }).then(res => {
    if (res.code !== 0) return
    message.success('已分配')
    dialogVisible.value = false
    fetchDetail()
  })
}

function handleResolve() {
  modal.confirm({
    title: '确认解决',
    content: '确认标记为已解决？',
    onOk: () => resolveTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('已标记为已解决')
      fetchDetail()
    }),
  })
}

function handleClose() {
  modal.confirm({
    title: '确认关闭',
    content: '确认关闭该工单？关闭后不可重新打开',
    okButtonProps: { danger: true },
    onOk: () => closeTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已关闭')
      fetchDetail()
    }),
  })
}

function handleRelease() {
  modal.confirm({
    title: '确认释放',
    content: '确认释放该工单？释放后其他客服可重新领取',
    onOk: () => releaseTicket(ticketNo).then(res => {
      if (res.code !== 0) return
      message.success('工单已释放，退回待处理池')
      goBack()
    }),
  })
}

function viewCrmDetail(companyId) {
  window.open(`/customer/crm/detail/${companyId}`, '_blank')
}

// ==================== 展示模式描述项 ====================
const baseItems = computed(() => {
  if (!ticket.value) return []
  const t = ticket.value
  const items = [
    { key: 'ticketNo', label: '工单编号', content: t.ticketNo },
    { key: 'company', label: '企业', content: `${t.companyName} (${t.companyId})` },
    { key: 'submitter', label: '提交人', content: t.submitterName },
    { key: 'handler', label: '处理人', content: t.handlerName ? `${t.handlerName}(${t.handlerAccount})` : '-' },
    { key: 'category', label: '工单分类' },
    { key: 'issueType', label: '问题类型' },
    { key: 'app', label: '所属App', content: t.appName || '-' },
    { key: 'project', label: '所属项目', content: t.projectName || '-' },
    { key: 'priority', label: '优先级' },
    { key: 'title', label: '标题', content: t.title },
  ]
  items.push(
    { key: 'createdAt', label: '创建时间', content: fmtUnix(t.createdAt) },
    { key: 'updatedAt', label: '最近更新', content: fmtUnix(t.updatedAt) },
  )
  return items
})

// TAPD 信息描述项
const tapdItems = computed(() => {
  const items = [
    { key: 'tapdType', label: '类型' },
    { key: 'tapdStatus', label: '状态' },
    { key: 'tapdTitle', label: '标题', content: tapdInfo.value?.ticketTitle, span: 2 },
  ]
  // 仅回显富文本内容（附件以内嵌图片/链接随内容呈现，无独立附件项）
  items.push({ key: 'tapdContent', label: '内容', content: sanitizeRichHtml(tapdInfo.value?.tapdDescription || ''), span: 2 })
  return items
})

// TAPD 信息栏"内容"是否为空
const tapdContentEmpty = computed(() => {
  const html = sanitizeRichHtml(tapdInfo.value?.tapdDescription || '')
  if (!html) return true
  const text = html.replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim()
  return text === ''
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
      authorName: item.authorName,
      isSystem: item.authorType === 3,
    }
  })
)

onMounted(() => { fetchDetail() })
</script>

<template>
  <hmContainer>
    <div class="mb-12">
      <a-button type="link" @click="goBack">
        <template #icon><ArrowLeftOutlined /></template> 返回
      </a-button>
    </div>

    <a-spin :spinning="loading">
      <template v-if="ticket">
        <div class="flex gap-16">
          <!-- 左侧：工单信息 + 时间线 + 回复 -->
          <div class="flex-1 min-w-0">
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
                    <a-tag :color="statusMap[ticket.status]?.color">{{ statusMap[ticket.status]?.label }}</a-tag>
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
                <div class="flex gap-12">
                  <a-button type="primary" @click="submitEdit"><template #icon><SaveOutlined /></template>保存</a-button>
                  <a-button @click="cancelEdit"><template #icon><CloseOutlined /></template>取消</a-button>
                </div>
              </template>

              <!-- 展示模式 -->
              <a-descriptions v-else :column="2" bordered :items="baseItems">
                <template #contentRender="{ item }">
                  <template v-if="item.key === 'category'">
                    <a-select v-model:value="ticket.category" size="small" style="width: 120px"
                      :disabled="ticket.status === 3 || ticket.status === 4"
                      @change="changeCategory" :options="categoryOptions" />
                  </template>
                  <template v-else-if="item.key === 'issueType'">
                    <a-select v-model:value="ticket.issueType" size="small" style="width: 140px" allow-clear
                      placeholder="请选择问题类型" @change="changeIssueType" :options="issueTypeOptions" />
                  </template>
                  <template v-else-if="item.key === 'priority'">
                    <a-select v-model:value="ticket.priority" size="small" style="width: 100px"
                      :disabled="ticket.status === 4"
                      @change="changePriority" :options="priorityOptions" />
                  </template>
                  <template v-else>{{ item.content }}</template>
                </template>
              </a-descriptions>
            </a-card>

            <!-- 问题描述 + 附件（独立卡片） -->
            <a-card class="mb-12">
              <template #title><span class="text-16 font-600">问题描述与附件</span></template>
              <!-- 问题描述 -->
              <div v-if="ticket.description" class="mb-16 desc-block">{{ ticket.description }}</div>
              <a-empty v-else description="暂无问题描述" :image="false" class="mb-16" />

              <!-- 附件 -->
              <template v-if="ticket.attachments?.length">
                <a-divider orientation="left" class="att-divider">附件（{{ ticket.attachments.length }}）</a-divider>
                <div class="flex flex-wrap gap-8">
                  <template v-for="(url, idx) in ticket.attachments" :key="idx">
                    <!-- 图片：80x80 缩略图，点击放大预览 -->
                    <a-image
                      v-if="isImg(url)"
                      :src="url"
                      :width="80"
                      :height="80"
                      :preview="{ src: url }"
                      style="object-fit: cover; border-radius: 4px"
                    />
                    <!-- 非图片：类型图标 + 文件名 + 大小 -->
                    <div v-else class="att-file-item">
                      <component :is="fileIcon(url)" class="att-file-icon" />
                      <a class="att-file-link" :href="url" target="_blank">{{ fileName(url) }}</a>
                      <span v-if="formatFileSize(attSize(url))" class="c-secondary text-12">（{{ formatFileSize(attSize(url)) }}）</span>
                    </div>
                  </template>
                </div>
              </template>
              <template v-else>
                <a-divider orientation="left" class="att-divider">附件</a-divider>
                <a-empty description="暂无附件" :image="false" />
              </template>
            </a-card>

            <!-- TAPD信息（处理中/已解决/已关闭均展示，已创建的记录可随时查看） -->
            <a-card v-if="ticket.status >= 2" class="mb-12" :loading="tapdInfoLoading">
              <template #title><span class="text-16 font-600">TAPD信息</span></template>
              <!-- 已创建 -->
              <template v-if="tapdInfo">
                <a-descriptions :column="2" bordered :items="tapdItems"
                  :styles="{ label: { width: '130px', whiteSpace: 'nowrap' } }">
                  <template #contentRender="{ item }">
                    <template v-if="item.key === 'tapdType'">
                      <a-tag color="blue">{{ tapdInfo.tapdType === 'story' ? '需求' : '缺陷' }}</a-tag>
                    </template>
                    <template v-else-if="item.key === 'tapdStatus'">
                      <a-tag color="default">{{ tapdInfo.tapdStatus || '-' }}</a-tag>
                    </template>
                    <template v-else-if="item.key === 'tapdContent'">
                      <div v-if="!tapdContentEmpty" class="tapd-rich-content" v-html="sanitizeRichHtml(tapdInfo.tapdDescription)"></div>
                      <span v-else class="c-secondary">-</span>
                    </template>
                    <template v-else>{{ item.content }}</template>
                  </template>
                </a-descriptions>
                <div class="mt-12">
                  <a-button type="link" @click="viewTapd">
                    <template #icon><EyeOutlined /></template>{{ tapdInfo.tapdType === 'story' ? '查看需求' : '查看缺陷' }}
                  </a-button>
                </div>
              </template>
              <!-- 未创建（仅处理中可创建） -->
              <template v-else-if="ticket.status === 2">
                <div class="flex items-center justify-between">
                  <span class="c-secondary">尚未创建 TAPD 需求/缺陷</span>
                  <a-button type="primary" @click="tapdDrawerVisible = true"><template #icon><PlusOutlined /></template>创建TAPD</a-button>
                </div>
              </template>
              <!-- 未创建且非处理中：仅提示 -->
              <template v-else>
                <span class="c-secondary">尚未创建 TAPD 需求/缺陷</span>
              </template>
            </a-card>

            <!-- 处理进展 -->
            <a-card class="mb-12">
              <template #title><span class="text-16 font-600">处理进展</span></template>
              <a-timeline v-if="ticket.comments?.length" :items="timelineItems">
                <template #contentRender="{ item }">
                  <div class="flex items-center gap-8 mb-4 text-12 c-secondary">
                    <span>{{ fmtUnix(item.createdAt) }}</span>
                    <a-tag :color="item.authorColor">{{ item.authorLabel }}</a-tag>
                    <span v-if="item.authorName && !item.isSystem">{{ item.authorName }}</span>
                  </div>
                  <span>{{ item.content }}</span>
                  <TicketCommentAttachments :attachments="item.attachments" />
                </template>
              </a-timeline>
              <a-empty v-else description="暂无处理进展" />

              <!-- status=1：禁止回复 + Alert + 领取/分配 -->
              <div v-if="ticket.status === 1" class="mt-16">
                <a-alert
                  title="待处理工单，需先领取或分配才能添加回复"
                  type="info"
                  :closable="false"
                  show-icon
                />
                <div class="flex gap-12 mt-12">
                  <a-button type="primary" @click="handleClaimInDetail"><template #icon><SendOutlined /></template>领取工单</a-button>
                  <a-button @click="openAssignDialog"><template #icon><SendOutlined /></template>分配工单</a-button>
                </div>
              </div>

              <!-- 非 status=1 且非 status=4 时显示回复框 -->
              <div v-else-if="ticket.status !== 4" class="mt-16 pt-16" style="border-top: 1px solid #e5e6eb">
                <a-textarea v-model:value="commentInput" :rows="3" :maxlength="2000" show-count placeholder="请输入回复内容..." />
                <BatchUpload
                  v-model="commentAttachments"
                  class="mt-8"
                  compact
                  :max-count="5"
                  :max-size="30"
                />
                <a-button type="primary" :loading="submitting" @click="addComment" class="mt-8"><template #icon><PlusOutlined /></template>添加回复</a-button>
              </div>
            </a-card>
          </div>

          <!-- 右侧：CRM 信息 -->
          <div v-if="ticket.crmSummary" style="width: 300px; flex-shrink: 0">
            <a-card v-if="ticket.crmSummary.hasRecord" class="sticky top-16">
              <template #title><span>CRM 客户信息</span></template>
              <div class="mb-4"><span class="font-600">{{ ticket.crmSummary.companyName }}</span></div>
              <div class="c-secondary text-12 mb-4">ID: {{ ticket.crmSummary.companyId }}</div>
              <div class="mb-4 text-13">联系人：{{ ticket.crmSummary.contactPerson || '-' }}</div>
              <div class="mb-4 text-13">责任人：{{ ticket.crmSummary.responsibleUserName || '-' }}</div>
              <div class="mb-8">
                <a-tag v-for="tag in ticket.crmSummary.tags" :key="tag.id"
                  :style="{ backgroundColor: tag.color || '#409EFF', color: '#fff' }" class="mr-4">
                  {{ tag.name }}
                </a-tag>
              </div>
              <div v-if="ticket.crmSummary.hasRisk" class="mb-8" style="color: #E6A23C">
                <WarningFilled /> 有风险
              </div>
              <div v-if="ticket.crmSummary.riskNotes" class="text-12 c-secondary mb-12">{{ ticket.crmSummary.riskNotes }}</div>
              <a-divider />
              <a-button type="link" @click="viewCrmDetail(ticket.companyId)"><template #icon><EyeOutlined /></template>查看完整 CRM 信息 →</a-button>
            </a-card>
            <a-card v-else>
              <template #title><span>CRM 客户信息</span></template>
              <a-empty description="该企业暂无 CRM 记录" />
            </a-card>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="flex gap-12 justify-center p-16 mt-12 bg-white rd-4">
          <template v-if="ticket.status === 1">
            <!-- 按钮已在 Alert 区，此处不重复显示 -->
          </template>
          <template v-else-if="ticket.status === 2">
            <a-button danger variant="outlined" @click="handleRelease"><template #icon><SendOutlined /></template>释放工单</a-button>
            <a-button type="primary" @click="handleResolve"><template #icon><CheckOutlined /></template>标记已解决</a-button>
          </template>
          <template v-else-if="ticket.status === 3">
            <a-button type="primary" @click="handleClose"><template #icon><CloseOutlined /></template>关闭工单</a-button>
          </template>
        </div>
      </template>
    </a-spin>

    <!-- 分配弹窗 -->
    <a-modal v-model:open="dialogVisible" title="分配工单" :width="400">
      <a-form :label-col="{ flex: '90px' }" label-align="right">
        <a-form-item label="选择处理人">
          <a-select v-model:value="selectedCsId" placeholder="请选择客服" show-search allow-clear style="width: 100%" :options="csSelectOptions" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="confirmAssign" :disabled="!selectedCsId"><template #icon><CheckOutlined /></template>确认分配</a-button>
      </template>
    </a-modal>

    <!-- 创建TAPD抽屉 -->
    <TapdDrawer
      v-model:open="tapdDrawerVisible"
      :ticket-no="ticketNo"
      :default-title="ticket?.title"
      :default-description="ticket?.description"
      :ticket-attachments="ticket?.attachments || []"
      @created="onTapdCreated"
    />

    <a-result v-if="!ticket && !loading" status="error" title="工单不存在" sub-title="工单不存在或已被删除">
      <template #extra>
        <a-button type="primary" @click="goBack"><template #icon><ArrowLeftOutlined /></template>返回列表</a-button>
      </template>
    </a-result>
  </hmContainer>
</template>

<style scoped>
.att-file-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  margin-bottom: 4px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}
.att-file-icon {
  color: #1677ff;
  flex-shrink: 0;
}
.att-file-link {
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 问题描述与附件独立卡片 */
.desc-block {
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.7;
  color: rgba(0, 0, 0, 0.88);
}
.att-divider {
  margin: 8px 0 16px;
}
.att-divider :deep(.ant-divider-inner-text) {
  font-size: 13px;
  color: rgba(0, 0, 0, 0.65);
}
/* TAPD 富文本内容回显（限制最大宽度与图片尺寸，防止回显过大/撑爆布局） */
.tapd-rich-content {
  max-width: 860px;
  word-break: break-word;
  overflow-wrap: break-word;
  line-height: 1.7;
}
.tapd-rich-content :deep(img) {
  max-width: 100%;
  height: auto;
  cursor: zoom-in;
  /* 大图不要超过内容区域宽度的一半，避免过宽影响阅读 */
  max-height: 420px;
  object-fit: contain;
}
.tapd-rich-content :deep(a) {
  color: #1677ff;
  word-break: break-all;
}
.tapd-rich-content :deep(p) {
  margin: 4px 0;
}
.tapd-rich-content :deep(blockquote) {
  margin: 8px 0;
  padding: 4px 12px;
  border-left: 3px solid #d9d9d9;
  color: #666;
}
.tapd-rich-content :deep(pre) {
  max-width: 100%;
  overflow-x: auto;
  background: #f6f8fa;
  padding: 8px 12px;
  border-radius: 4px;
}
.tapd-rich-content :deep(code) {
  font-size: 12px;
}
.tapd-rich-content :deep(table) {
  max-width: 100%;
  border-collapse: collapse;
}
.tapd-rich-content :deep(td),
.tapd-rich-content :deep(th) {
  border: 1px solid #e5e6eb;
  padding: 4px 8px;
}
</style>
