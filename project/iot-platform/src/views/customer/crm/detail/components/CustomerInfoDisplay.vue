<script setup>
import { EditOutlined } from '@antdv-next/icons'
import { computed } from 'vue'
import dayjs from 'dayjs'

const props = defineProps({ detail: Object, companyId: String, canEdit: Boolean })
defineEmits(['edit'])

const baseItems = computed(() => [
  { key: 'companyName', label: '企业名称', content: props.detail.companyName || '-' },
  { key: 'aliasName', label: '企业别名', content: props.detail.aliasName || '-' },
  { key: 'companyId', label: '企业ID', content: props.companyId },
  { key: 'contactPerson', label: '联系人', content: props.detail.contactPerson || '-' },
  { key: 'contactPhone', label: '联系电话', content: props.detail.contactPhone || '-' },
  { key: 'contactEmail', label: '邮箱', content: props.detail.contactEmail || '-' },
  { key: 'description', label: '背景介绍', content: props.detail.description || '-' },
])

const serviceItems = computed(() => [
  {
    key: 'responsible',
    label: '责任人',
    content: props.detail.responsibleUserName || '-',
  },
  { key: 'weight', label: '权重', content: props.detail.weight || 0 },
])

const serviceDetailItems = computed(() => [
  { key: 'currentIssues', label: '当前重要问题', content: props.detail.currentIssues || '-' },
  { key: 'currentRequirements', label: '当前重要需求', content: props.detail.currentRequirements || '-' },
  { key: 'pendingTasks', label: '待交付任务', content: props.detail.pendingTasks || '-' },
  { key: 'servicePlan', label: '服务计划(盯盘)', content: props.detail.servicePlan || '-' },
])

const metaItems = computed(() => [
  { key: 'createdBy', label: '创建人', content: props.detail.createdBy || '-' },
  { key: 'createdAt', label: '创建时间', content: props.detail.createdAt ? dayjs.unix(props.detail.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-' },
  { key: 'updatedBy', label: '更新人', content: props.detail.updatedBy || '-' },
  { key: 'updatedAt', label: '更新时间', content: props.detail.updatedAt ? dayjs.unix(props.detail.updatedAt).format('YYYY-MM-DD HH:mm:ss') : '-' },
])
</script>

<template>
  <div>
    <!-- 企业基础信息 -->
    <div class="section-header">
      <h3 class="section-title">企业基础信息</h3>
      <a-button v-if="canEdit" type="primary" size="small" @click="$emit('edit')"><template #icon><EditOutlined /></template>编辑</a-button>
    </div>
    <div class="section-bg">
      <a-descriptions :column="2" bordered :items="baseItems" />
    </div>

    <!-- 标签 -->
    <h3 class="section-title">标签</h3>
    <div class="section-bg">
      <div v-for="group in (detail.tags || [])" :key="group.categoryId" class="tag-group">
        <span class="tag-group-label">{{ group.categoryName }}</span>
        <div class="tag-group-items">
          <a-tag v-for="tag in group.tags" :key="tag.id" :color="tag.color" class="tag-item">{{ tag.name }}</a-tag>
          <span v-if="!group.tags?.length" style="color:#909399">暂无</span>
        </div>
      </div>
      <span v-if="!detail.tags?.length" style="color:#909399">暂无标签</span>
    </div>

    <!-- 服务跟踪 -->
    <h3 class="section-title">服务跟踪</h3>
    <div class="section-bg">
      <a-descriptions :column="2" bordered :items="serviceItems">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'responsible'">
            {{ detail.responsibleUserName || '-' }}
            <span v-if="detail.responsibleAccount" style="color:#909399;font-size:12px;display:block">{{ detail.responsibleAccount }}</span>
          </template>
          <template v-else>{{ item.content }}</template>
        </template>
      </a-descriptions>
      <a-descriptions :column="1" bordered class="mt-12" :items="serviceDetailItems" />
      <a-alert v-if="detail.riskNotes" type="warning" show-icon class="mt-12" title="风险备注" :description="detail.riskNotes" />
    </div>

    <!-- 元信息 -->
    <h3 class="section-title">操作记录</h3>
    <div class="section-bg">
      <a-descriptions :column="2" bordered :items="metaItems" />
    </div>
  </div>
</template>

<style scoped>
.section-header { display: flex; align-items: center; justify-content: space-between; margin: 24px 0 12px }
.section-header:first-child { margin-top: 0 }
.section-header .section-title { margin: 0 }
.section-title { font-size: 15px; font-weight: 600; margin: 24px 0 12px; color: #303133 }
.section-title:first-child { margin-top: 0 }
.section-bg { padding: 0 }
.tag-group { margin-bottom: 10px }
.tag-group-label { display: inline-block; width: 80px; font-size: 14px; font-weight: 500; color: #303133; vertical-align: top; padding-top: 2px }
.tag-group-items { display: inline-flex; flex-wrap: wrap; gap: 6px }
.tag-item { cursor: default }
</style>
