<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { saveCrmCustomer, getCrmTagCategoryList, getCrmTagList, getCsSelectOptions } from '@/api/customer/crm.js'

const { message } = App.useApp()

const props = defineProps({ companyId: String, detail: Object })
const emit = defineEmits(['success', 'cancel'])

const saving = ref(false)
const form = reactive({ companyName: '', aliasName: '', contactPerson: '', contactPhone: '', contactEmail: '', description: '', responsibleUserId: null, weight: 0, currentIssues: '', currentRequirements: '', pendingTasks: '', servicePlan: '', riskNotes: '' })

const categories = ref([])
const allTags = ref([])
const subAccounts = ref([])
const tagMap = reactive({}) // { categoryId: [tagId, ...] }

function initForm() {
  Object.assign(form, {
    companyName: props.detail?.companyName || '', aliasName: props.detail?.aliasName || '', contactPerson: props.detail?.contactPerson || '', contactPhone: props.detail?.contactPhone || '', contactEmail: props.detail?.contactEmail || '',
    description: props.detail?.description || '', responsibleUserId: props.detail?.responsibleUserId || 0, weight: props.detail?.weight || 0,
    currentIssues: props.detail?.currentIssues || '', currentRequirements: props.detail?.currentRequirements || '', pendingTasks: props.detail?.pendingTasks || '',
    servicePlan: props.detail?.servicePlan || '', riskNotes: props.detail?.riskNotes || ''
  })
  // 初始化标签映射
  props.detail?.tags?.forEach(g => {
    tagMap[g.categoryId] = (g.tags || []).map(t => t.id)
  })
}

function getTagOptions(catId) { return allTags.value.filter(t => t.categoryId === catId) }

// 责任人多字段搜索：姓名 / 账号 均支持（option 为原始 options 对象）
function filterResponsible(input, option) {
  const kw = input?.toLowerCase() || ''
  return [option?.userName, option?.account, option?.label].some(v => String(v ?? '').toLowerCase().includes(kw))
}

async function handleSave() {
  saving.value = true
  try {
    const allTagIds = Object.values(tagMap).flat()
    const sc = await saveCrmCustomer({ companyId: props.companyId, ...form, tagIds: allTagIds })
    if (sc.code === 0) { message.success('保存成功'); emit('success') }
  } finally { saving.value = false }
}

onMounted(async () => {
  initForm()
  const [cats, tags, accounts] = await Promise.all([
    getCrmTagCategoryList(), getCrmTagList({}), getCsSelectOptions()
  ])
  categories.value = cats.data?.list || []
  allTags.value = tags.data?.list || []
  subAccounts.value = accounts.data?.list || []
})
</script>

<template>
  <a-form :model="form" :label-col="{ flex: '120px' }" label-align="right">
    <!-- 企业基础信息 -->
    <h3 class="section-title">企业基础信息</h3>
    <div class="section-bg">
      <a-row :gutter="20">
        <a-col :span="12"><a-form-item label="企业名称"><a-input v-model:value="form.companyName" /></a-form-item></a-col>
        <a-col :span="12"><a-form-item label="企业ID"><span class="readonly-text">{{ companyId }}</span></a-form-item></a-col>
      </a-row>
      <a-row :gutter="20">
        <a-col :span="12"><a-form-item label="企业别名"><a-input v-model:value="form.aliasName" placeholder="请输入企业别名" allow-clear /></a-form-item></a-col>
      </a-row>
      <a-row :gutter="20">
        <a-col :span="8"><a-form-item label="联系人"><a-input v-model:value="form.contactPerson" /></a-form-item></a-col>
        <a-col :span="8"><a-form-item label="联系电话"><a-input v-model:value="form.contactPhone" /></a-form-item></a-col>
        <a-col :span="8"><a-form-item label="邮箱"><a-input v-model:value="form.contactEmail" /></a-form-item></a-col>
      </a-row>
      <a-form-item label="背景介绍"><a-textarea v-model:value="form.description" :rows="3" /></a-form-item>
    </div>

    <!-- 标签 -->
    <h3 class="section-title">标签</h3>
    <div class="section-bg">
      <div v-for="cat in categories" :key="cat.id" class="tag-row">
        <span class="tag-cat-label">{{ cat.name }}</span>
        <a-select v-model:value="tagMap[cat.id]" mode="multiple" style="flex:1" placeholder="选择标签"
          :options="getTagOptions(cat.id).map(t => ({ value: t.id, label: t.name }))" />
      </div>
    </div>

    <!-- 服务跟踪 -->
    <h3 class="section-title">服务跟踪</h3>
    <div class="section-bg">
      <a-row :gutter="20">
        <a-col :span="16">
          <a-form-item label="责任人">
            <a-select v-model:value="form.responsibleUserId" show-search placeholder="选择责任人" style="width:100%"
              :options="subAccounts.map(u => ({ ...u, label: u.userName + ' (' + u.account + ')' }))"
              :field-names="{ value: 'userId' }" :filter-option="filterResponsible" />
          </a-form-item>
        </a-col>
        <a-col :span="8"><a-form-item label="权重"><sa-input-number v-model:value="form.weight" :min="0" :max="100" style="width:100%" /></a-form-item></a-col>
      </a-row>
      <a-form-item label="当前重要问题"><a-textarea v-model:value="form.currentIssues" :rows="3" /></a-form-item>
      <a-form-item label="当前重要需求"><a-textarea v-model:value="form.currentRequirements" :rows="3" /></a-form-item>
      <a-form-item label="待交付任务"><a-textarea v-model:value="form.pendingTasks" :rows="3" /></a-form-item>
      <a-form-item label="服务计划"><a-textarea v-model:value="form.servicePlan" :rows="3" placeholder="盯盘内容" /></a-form-item>
      <a-form-item label="风险备注">
        <a-textarea v-model:value="form.riskNotes" :rows="3" placeholder="如有风险请记录" />
      </a-form-item>
    </div>

    <div class="form-actions">
      <a-button type="primary" @click="handleSave" :loading="saving"><template #icon><SaveOutlined /></template>保存</a-button>
      <a-button @click="$emit('cancel')"><template #icon><CloseOutlined /></template>取消</a-button>
    </div>
  </a-form>
</template>

<style scoped>
.section-title { font-size: 15px; font-weight: 600; margin: 20px 0 12px; color: #303133 }
.section-title:first-child { margin-top: 0 }
.section-bg { background: #fafafa; padding: 16px; border-radius: 4px }
.readonly-text { color: #909399 }
.tag-row { display: flex; align-items: center; margin-bottom: 10px }
.tag-cat-label { width: 80px; flex-shrink: 0; font-size: 13px; color: #606266 }
.form-actions { margin-top: 20px; display: flex; gap: 8px; justify-content: center }
</style>
