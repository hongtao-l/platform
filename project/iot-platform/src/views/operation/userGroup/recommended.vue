<script setup>
import { ref, reactive, computed, nextTick } from 'vue'
import { App } from 'antdv-next'
import { EyeOutlined, PlusOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
  getUserSegmentList,
  addUserSegment,
  updateUserSegment,
  deleteUserSegment,
} from '@/api/operation/userGroup.js'
import ViewRecBindStrategiesDrawer from './components/ViewRecBindStrategiesDrawer.vue'

const { message, modal } = App.useApp()

// 推荐位分群类型
const type = 2

// 规则类型选项（对应 user_segments.rule_type）
const RULE_TYPE_OPTIONS = [
  { value: 1, label: '按消费金额' },
  { value: 2, label: '按注册时间' },
  { value: 3, label: '按活跃度' },
  { value: 4, label: '按设备数量' },
  { value: 5, label: '自定义规则' },
]

// 表格数据
const tableData = ref([])
const loading = ref(false)

// 抽屉控制
const viewDrawerVisible = ref(false)
const currentSegmentId = ref(null)

// 新增/编辑弹窗
const formVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref(null)
const form = reactive({
  id: undefined,
  name: '',
  code: '',
  description: '',
  ruleType: undefined,
})

const formRules = computed(() => ({
  name: [{ required: true, message: '请输入分群名称', trigger: 'blur' }],
  code: isEdit.value
    ? []
    : [
        { required: true, message: '请输入分群编码', trigger: 'blur' },
        {
          pattern: /^[A-Za-z0-9_.-]{1,64}$/,
          message: '仅支持字母、数字、下划线、点和中划线，长度不超过 64 位',
          trigger: 'blur',
        },
      ],
  ruleType: [{ required: true, message: '请选择分群规则类型', trigger: 'change' }],
}))

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '分群名称', key: 'name', dataIndex: 'name', width: 180 },
  { title: '分群编码', key: 'code', dataIndex: 'code', width: 160 },
  { title: '规则类型', key: 'ruleType', dataIndex: 'ruleType', width: 120 },
  { title: '用户数量', key: 'userCount', dataIndex: 'userCount', width: 100, align: 'center' },
  { title: '绑定策略', key: 'bindStrategy', width: 170, align: 'center' },
  { title: '操作', key: 'action', width: 140, align: 'center' },
]

// 获取推荐位用户分群列表
async function getList() {
  loading.value = true
  try {
    const res = await getUserSegmentList(type)
    if (res.code === 0) {
      tableData.value = res?.data.list || []
    }
  } finally {
    loading.value = false
  }
}

// 查看分群绑定的策略
function handleView(row) {
  currentSegmentId.value = row.id
  viewDrawerVisible.value = true
}

// 新增分群
function handleAdd() {
  isEdit.value = false
  Object.assign(form, { id: undefined, name: '', code: '', description: '', ruleType: undefined })
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

// 编辑分群（编码与类型不可修改）
function handleEdit(row) {
  isEdit.value = true
  Object.assign(form, {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description || '',
    ruleType: row.ruleType || undefined,
  })
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

// 提交新增/编辑
async function handleSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    const payload = {
      name: form.name.trim(),
      description: (form.description || '').trim(),
      ruleType: form.ruleType,
    }
    const res = isEdit.value
      ? await updateUserSegment({ id: form.id, ...payload })
      : await addUserSegment({ type, code: form.code.trim(), ...payload })
    if (res.code !== 0) return
    message.success(isEdit.value ? '编辑成功' : '新增成功')
    formVisible.value = false
    getList()
  } finally {
    submitting.value = false
  }
}

// 删除分群
function handleDelete(row) {
  if (row.hasBindStrategy) return
  modal.confirm({
    title: '提示',
    content: `确认删除分群「${row.name}」？删除后不可在页面恢复。`,
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteUserSegment(row.id)
      if (res.code !== 0) return
      message.success('已删除')
      getList()
    },
  })
}

// 获取绑定策略标签类型
function getScheduleTagType(status) {
  if (status) return 'success'
  else return 'default'
}

// 规则类型文案
function getRuleTypeLabel(ruleType) {
  return RULE_TYPE_OPTIONS.find((item) => item.value === ruleType)?.label || '-'
}

getList()
</script>

<template>
  <div>
    <div class="mb-12 flex justify-end">
      <a-button type="primary" @click="handleAdd">
        <template #icon><PlusOutlined /></template>新增分群
      </a-button>
    </div>

    <!-- 推荐用户分群表格 -->
    <a-table :data-source="tableData" bordered :loading="loading" :columns="columns" row-key="id" :pagination="false">
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'index'">
          {{ index + 1 }}
        </template>
        <template v-else-if="column.key === 'name'">
          <div class="font-600">{{ record.name }}</div>
        </template>
        <template v-else-if="column.key === 'code'">
          <a-tag color="default">{{ record.code }}</a-tag>
        </template>
        <template v-else-if="column.key === 'ruleType'">
          {{ getRuleTypeLabel(record.ruleType) }}
        </template>
        <template v-else-if="column.key === 'bindStrategy'">
          <a-tag :color="getScheduleTagType(record.hasBindStrategy)">
            {{ record.hasBindStrategy ? '已绑定' : '未绑定' }}
          </a-tag>
          <a-button v-if="record.hasBindStrategy" type="link" size="small" class="p-0 ml-8" @click="handleView(record)">
            <template #icon><EyeOutlined /></template>查看
          </a-button>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" class="p-0" @click="handleEdit(record)">
            <template #icon><EditOutlined /></template>编辑
          </a-button>
          <a-tooltip :title="record.hasBindStrategy ? '该分群已被策略引用，请先解除绑定' : ''">
            <a-button
              type="link"
              size="small"
              danger
              class="p-0 ml-8"
              :disabled="record.hasBindStrategy"
              @click="handleDelete(record)"
            >
              <template #icon><DeleteOutlined /></template>删除
            </a-button>
          </a-tooltip>
        </template>
      </template>
    </a-table>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      v-model:open="formVisible"
      :title="isEdit ? '编辑分群' : '新增分群'"
      width="520px"
      destroy-on-close
      :confirm-loading="submitting"
      @ok="handleSubmit"
      @cancel="formVisible = false"
    >
      <a-form ref="formRef" :model="form" :rules="formRules" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="分群类型">
          <span>推荐位分群</span>
        </a-form-item>
        <a-form-item label="分群名称" name="name">
          <a-input v-model:value="form.name" placeholder="请输入分群名称" :maxlength="64" allow-clear />
        </a-form-item>
        <a-form-item label="分群编码" name="code" :extra="isEdit ? '编码创建后不可修改' : '需与数仓分群标签键保持一致'">
          <a-input v-model:value="form.code" placeholder="如 rec_high_active" :maxlength="64" :disabled="isEdit" allow-clear />
        </a-form-item>
        <a-form-item label="分群描述" name="description">
          <a-textarea v-model:value="form.description" placeholder="请输入分群描述" :maxlength="200" :rows="3" allow-clear />
        </a-form-item>
        <a-form-item label="规则类型" name="ruleType">
          <a-select v-model:value="form.ruleType" placeholder="请选择分群规则类型" :options="RULE_TYPE_OPTIONS" allow-clear />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 查看绑定策略抽屉 -->
    <ViewRecBindStrategiesDrawer
      v-model="viewDrawerVisible"
      :segment-id="currentSegmentId"
    />
  </div>
</template>
