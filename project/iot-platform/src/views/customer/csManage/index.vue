<script setup>
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { getCsAccountList, addCsAccount, removeCsAccount, getInternalAccountOptions } from '@/api/customer/csAccount.js'

const { message, modal } = App.useApp()

const tableData = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)

const dialogVisible = ref(false)
const accountOptions = ref([])
const selectedUserId = ref(null)
const remark = ref('')

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  fetchList()
}

function fetchList() {
  loading.value = true
  getCsAccountList({
    page: page.value,
    pageSize: pageSize.value,
  }).then(res => {
    tableData.value = res.data.list || []
    total.value = res.data.page?.totalCount || 0
  }).finally(() => { loading.value = false })
}

function openAddDialog() {
  getInternalAccountOptions().then(res => {
    accountOptions.value = res.data.list || []
    selectedUserId.value = null
    remark.value = ''
    dialogVisible.value = true
  })
}

function confirmAdd() {
  if (!selectedUserId.value) { message.warning('请选择账号'); return }
  addCsAccount({ userId: selectedUserId.value, remark: remark.value }).then(res => {
    if (res.code !== 0) return
    message.success('已添加')
    dialogVisible.value = false
    fetchList()
  }).catch(err => {
    message.warning(err?.message || '添加失败')
  })
}

function handleRemove(row) {
  modal.confirm({
    title: '确认移除？',
    okText: '移除',
    cancelText: '取消',
    onOk: async () => {
      const res = await removeCsAccount({ id: row.id })
      if (res.code !== 0) return
      message.success('已移除')
      fetchList()
    },
  })
}

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '姓名', key: 'userName', width: 150 },
  { title: '账号', key: 'account', width: 200 },
  { title: '备注', key: 'remark', dataIndex: 'remark', width: 200, ellipsis: true },
  { title: '操作', key: 'action', fixed: 'right', width: 100, align: 'center' },
]

onMounted(() => { fetchList() })
</script>

<template>
  <hmContainer>
    <div class="flex items-center justify-end mb-12">
      <a-button v-hasPermi="'customer:cs:add'" type="primary" @click="openAddDialog"><template #icon><PlusOutlined /></template>＋ 添加客服</a-button>
    </div>

    <a-card variant="borderless" :loading="loading">
      <a-table :data-source="tableData" :columns="columns" :scroll="{ x: 710 }" row-key="id" bordered size="middle"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + tableData.indexOf(record) + 1 }}</template>
          <template v-else-if="column.key === 'userName'"><span class="font-600">{{ record.userName }}</span></template>
          <template v-else-if="column.key === 'account'"><span class="c-secondary" style="font-family: monospace">{{ record.account }}</span></template>
          <template v-else-if="column.key === 'action'">
            <a-button color="danger" variant="link" size="small" class="p-0" @click="handleRemove(record)"><template #icon><DeleteOutlined /></template>移除</a-button>
          </template>
        </template>
        <template #emptyText><a-empty v-if="!loading" description="暂无客服账号，点击添加客服" /></template>
      </a-table>
    </a-card>

    <!-- 添加弹窗 -->
    <a-modal v-model:open="dialogVisible" title="添加客服" :width="450" :mask="{ closable: false }">
      <a-form :label-col="{ flex: '80px' }" label-align="right">
        <a-form-item label="选择账号" required>
          <a-select v-model:value="selectedUserId" placeholder="请选择内部账号" show-search style="width: 100%"
            :options="accountOptions.map(opt => ({ value: opt.id, label: `${opt.name} (${opt.username})` }))" />
        </a-form-item>
        <a-form-item label="备注">
          <a-input v-model:value="remark" :maxlength="200" show-count placeholder="选填，最多200字" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="confirmAdd" :disabled="!selectedUserId"><template #icon><CheckOutlined /></template>确认添加</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>
