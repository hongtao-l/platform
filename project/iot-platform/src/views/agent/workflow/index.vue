<template>
  <HmContainer>
    <a-card>
      <div class="flex items-center justify-between mb-12">
        <div class="flex items-center gap-8">
          <span class="text-16 font-600">Agent 工厂</span>
          <a-tag color="blue">工作流应用</a-tag>
        </div>
        <a-button type="primary" @click="openCreate">
          <template #icon><PlusOutlined /></template>
          创建工作流
        </a-button>
      </div>
      <div class="text-12 text-gray-500 mb-12">
        以可视化画布的方式编排节点（大模型、知识库、API、条件判断等），发布后可像智能体一样被调用。
      </div>
      <a-table
        :data-source="workflowList"
        :columns="columns"
        bordered
        row-key="id"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div class="flex items-center gap-8">
              <span class="font-500">{{ record.name }}</span>
              <a-tag v-if="record.draft" color="default">草稿</a-tag>
            </div>
            <div class="text-12 text-gray-400 mt-2">{{ record.descr || '—' }}</div>
          </template>
          <template v-else-if="column.key === 'appId'">
            <span class="font-mono text-12">{{ record.appId }}</span>
            <a-button type="link" size="small" class="p-0 ml-6" @click="copyText(record.appId)">
              <template #icon><CopyOutlined /></template>
            </a-button>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="record.enabled ? 'success' : 'default'">
              {{ record.enabled ? '已发布' : '草稿' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ record.updatedAt }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="goEditor(record)">
                <template #icon><EditOutlined /></template>
                配置
              </a-button>
              <a-button v-if="!record.enabled" type="link" size="small" class="p-0" @click="togglePublish(record)">
                <template #icon><SendOutlined /></template>
                发布
              </a-button>
              <a-button v-else type="link" size="small" class="p-0" @click="togglePublish(record)">
                下线
              </a-button>
              <a-popconfirm title="确定删除该工作流吗？此操作不可撤销。" @confirm="onDelete(record)">
                <a-button type="link" size="small" class="p-0" danger>
                  <template #icon><DeleteOutlined /></template>
                  删除
                </a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 创建工作流弹窗 -->
    <a-modal v-model:open="createVisible" title="创建工作流" :width="520" :mask-closable="false" @ok="handleCreate" @cancel="handleCancel">
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="mt-16">
        <a-form-item label="工作流名称" name="name">
          <a-input v-model:value="form.name" placeholder="请输入工作流名称" :maxlength="40" show-count allow-clear />
        </a-form-item>
        <a-form-item label="描述" name="descr">
          <a-textarea v-model:value="form.descr" placeholder="工作流用途说明（选填）" :rows="3" :maxlength="200" show-count />
        </a-form-item>
      </a-form>
    </a-modal>
  </HmContainer>
</template>

<script setup>
import { ref, reactive, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import {
  PlusOutlined, CopyOutlined, EditOutlined, DeleteOutlined, SendOutlined,
} from '@antdv-next/icons'
import HmContainer from '@/layouts/hmContainer.vue'
import { workflowList, createWorkflow, deleteWorkflow } from './data.js'

const router = useRouter()
const { message, modal } = App.useApp()

const columns = [
  { title: '工作流名称', key: 'name', width: 260 },
  { title: '智能体 ID', key: 'appId', width: 240 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '更新时间', key: 'updatedAt', width: 180 },
  { title: '操作', key: 'action', width: 240, align: 'center', fixed: 'right' },
]

const createVisible = ref(false)
const formRef = ref(null)
const form = reactive({ name: '', descr: '' })
const rules = {
  name: [{ required: true, message: '请输入工作流名称', trigger: 'blur' }],
}

const openCreate = () => {
  form.name = ''
  form.descr = ''
  createVisible.value = true
  nextTick(() => formRef.value?.clearValidate?.())
}

const handleCancel = () => {
  createVisible.value = false
}

const handleCreate = async () => {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  const workflow = createWorkflow({ name: form.name, descr: form.descr })
  message.success('工作流已创建')
  createVisible.value = false
  router.push(`/agent/workflow/${workflow.id}`)
}

const goEditor = (record) => {
  router.push(`/agent/workflow/${record.id}`)
}

const togglePublish = (record) => {
  if (!record.enabled) {
    modal.confirm({
      title: '提示',
      content: `发布后工作流【${record.name}】将对用户可用，确定发布？`,
      okText: '确定',
      cancelText: '取消',
      onOk: () => {
        record.enabled = true
        record.draft = false
        message.success('工作流已发布')
      },
    })
  } else {
    modal.confirm({
      title: '提示',
      content: `确定下线工作流【${record.name}】吗？下线后将不可被调用。`,
      okText: '确定',
      cancelText: '取消',
      onOk: () => {
        record.enabled = false
        record.draft = true
        message.success('工作流已下线')
      },
    })
  }
}

const onDelete = (record) => {
  deleteWorkflow(record.id)
  message.success('删除成功')
}

const copyText = (text) => {
  navigator.clipboard?.writeText(text).then(() => message.success('智能体ID已复制')).catch(() => {})
}
</script>
