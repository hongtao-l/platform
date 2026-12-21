<script setup>
import { onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { KeyOutlined, ReloadOutlined } from '@antdv-next/icons'
import { listSubCompanyAccounts, updateSubCompanyAccountStatus } from '@/api/company.js'
import { formatDate } from '@/utils'
import ResetSubAccountPasswordModal from './resetSubAccountPasswordModal.vue'

const { message, modal } = App.useApp()

const props = defineProps({
  companyId: { type: String, default: '' },
})

const loading = ref(false)
const tableData = ref([])
const resetOpen = ref(false)
const currentAccount = ref(null)
const statusLoadingIds = ref(new Set())

const ACCOUNT_LEVEL_MAP = {
  1: '超级管理员',
  2: '企业主账号',
  3: '子账号',
}

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '登录账号', dataIndex: 'username', key: 'username', width: 160 },
  { title: '姓名', dataIndex: 'name', key: 'name', width: 120 },
  { title: '账号层级', key: 'accountLevel', width: 120 },
  { title: '状态', key: 'status', width: 110 },
  { title: '手机号', dataIndex: 'phone', key: 'phone', width: 140 },
  { title: '创建时间', key: 'createdAt', width: 170 },
  { title: '操作', key: 'action', width: 110, align: 'center', fixed: 'right' },
]

async function getList() {
  if (!props.companyId) return
  loading.value = true
  try {
    const res = await listSubCompanyAccounts({ companyId: props.companyId })
    if (res?.code === 0) {
      tableData.value = res.data?.list || []
    } else {
      message.error(res?.msg || '获取登录账号失败')
    }
  } catch (err) {
    message.error(err?.msg || '获取登录账号失败')
  } finally {
    loading.value = false
  }
}

function handleResetPassword(record) {
  currentAccount.value = record
  resetOpen.value = true
}

async function handleStatusChange(record, checked) {
  const next = checked ? 1 : 0
  if (next === 0) {
    try {
      await modal.confirm({
        title: '禁用账号',
        content: `确定要禁用账号「${record.name || record.username}」吗？禁用后该账号将无法登录。`,
        okText: '确定',
        cancelText: '取消',
      })
    } catch {
      return
    }
  }
  statusLoadingIds.value.add(record.id)
  try {
    const res = await updateSubCompanyAccountStatus({
      companyId: props.companyId,
      userId: record.id,
      status: next,
    })
    if (res?.code === 0) {
      message.success(next === 1 ? '账号已启用' : '账号已禁用')
      await getList()
    } else {
      message.error(res?.msg || '操作失败')
    }
  } catch (err) {
    message.error(err?.msg || '操作失败')
  } finally {
    statusLoadingIds.value.delete(record.id)
  }
}

onMounted(getList)
</script>

<template>
  <div>
    <div class="list-header">
      <span class="tip">共 {{ tableData.length }} 个登录账号</span>
      <a-button size="small" :loading="loading" @click="getList">
        <template #icon><ReloadOutlined /></template>刷新
      </a-button>
    </div>
    <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered :pagination="false"
      :scroll="{ x: 900 }" row-key="id" size="middle">
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'index'">{{ index + 1 }}</template>
        <template v-else-if="column.key === 'accountLevel'">
          {{ ACCOUNT_LEVEL_MAP[record.accountLevel] || '-' }}
        </template>
        <template v-else-if="column.key === 'status'">
          <a-switch :checked="Number(record.status) === 1" :loading="statusLoadingIds.has(record.id)"
            checked-children="启用" un-checked-children="禁用"
            @change="(checked) => handleStatusChange(record, checked)" />
        </template>
        <template v-else-if="column.key === 'phone'">{{ record.phone || '-' }}</template>
        <template v-else-if="column.key === 'createdAt'">
          {{ record.createdAt ? formatDate(record.createdAt * 1000) : '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" class="p-0" @click="handleResetPassword(record)">
            <template #icon><KeyOutlined /></template>重置密码
          </a-button>
        </template>
      </template>
    </a-table>

    <ResetSubAccountPasswordModal v-model:open="resetOpen" :company-id="companyId" :account="currentAccount"
      @success="getList" />
  </div>
</template>

<style scoped>
.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.tip {
  color: #909399;
  font-size: 13px;
}
</style>
