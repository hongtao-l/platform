<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-form :model="queryParams" layout="inline" class="search-form">
        <a-row :gutter="12">
          <a-col :span="6">
            <a-form-item>
              <a-input v-model:value="queryParams.orderId" placeholder="请输入订单编号" allow-clear class="w-full" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-input v-model:value="queryParams.packageName" placeholder="请输入套餐名称" allow-clear class="w-full" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-input v-model:value="queryParams.payAccount" placeholder="请输入用户ID" allow-clear class="w-full" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-input v-model:value="queryParams.licence" placeholder="请输入设备license" allow-clear class="w-full" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-select placeholder="请选择套餐类型" v-model:value="queryParams.packageType" allow-clear class="w-full" :options="typeOptions" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-select placeholder="请选择支付状态" v-model:value="queryParams.payState" allow-clear class="w-full" :options="stateOptions" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item>
              <a-space :size="8">
                <a-date-picker v-model:value="queryParams.payTime" placeholder="年/月/日" style="width: 160px" />
              </a-space>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item>
              <a-space :size="8">
                <a-button type="primary" @click="handleQuery"><template #icon><SearchOutlined /></template>搜索</a-button>
                <a-button @click="resetQuery"><template #icon><ReloadOutlined /></template>重置</a-button>
                <a-button v-hasPermi="'order:old:4g:export'" @click="handleExport"><template #icon><DownloadOutlined /></template>导出</a-button>
              </a-space>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>

      <a-table :data-source="tableData" :loading="loading" :columns="columns" bordered
        row-key="orderId" :scroll="{ x: 1400 }" :pagination="tablePagination" class="mt-16" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            <span>{{ (queryParams.pageNum - 1) * queryParams.pageSize + index + 1 }}</span>
          </template>
          <template v-else-if="column.key === 'packageName'">
            {{ record.packageName || '--' }}
          </template>
          <template v-else-if="column.key === 'licence'">
            {{ record.licence || '--' }}
          </template>
          <template v-else-if="column.key === 'did'">
            {{ record.did || '--' }}
          </template>
          <template v-else-if="column.key === 'refundTime'">
            {{ record.refundTime || '--' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="more(record)"><template #icon><InfoCircleOutlined /></template>更多信息</a-button>
          </template>
        </template>
      </a-table>

      <a-modal v-model:open="dialogVisible" title="更多信息" :width="420" :mask="{ closable: false }" destroy-on-hidden>
        <a-descriptions :column="1" bordered size="small" :items="detailItems" />
        <template #footer>
          <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
        </template>
      </a-modal>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined, CloseOutlined, InfoCircleOutlined } from '@antdv-next/icons'
import { getFlowList, getFlowMenu } from '../api/financialform'
import { exportForuGBenefitsData } from '../api/financialform'
import { saveAs } from '@/utils/download'
import dayjs from 'dayjs'

const { message } = App.useApp()

const total = ref(0)
const loading = ref(false)
const dialogVisible = ref(false)
const msg = ref({})
const stateList = ref([])
const typeList = ref([])
const tableData = ref([])

const defaultParams = () => ({
  pageNum: 1,
  pageSize: 10,
  orderId: '',
  packageName: '',
  payAccount: '',
  payTime: '',
  licence: '',
  packageType: '',
  payState: '',
})
const queryParams = reactive(defaultParams())

const typeOptions = computed(() => typeList.value.map((item) => ({ label: item.label, value: item.value })))
const stateOptions = computed(() => stateList.value.map((item) => ({ label: item.label, value: item.value })))

const detailItems = computed(() => [
  { key: 'platformDiscount', label: '企业分成比例', content: `${msg.value.platformDiscount}%` },
  { key: 'appName', label: '应用名称', content: msg.value.appName || '-' },
])

const tablePagination = computed(() => ({
  current: queryParams.pageNum,
  pageSize: queryParams.pageSize,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  queryParams.pageNum = pager.current
  queryParams.pageSize = pager.pageSize
  getList()
}

const columns = [
  { title: '序号', key: 'index', width: 80, align: 'center' },
  { title: '订单编号', dataIndex: 'orderId', key: 'orderId', width: 120, align: 'center', ellipsis: true },
  { title: '套餐名称', key: 'packageName', width: 140, align: 'center', ellipsis: true },
  { title: '套餐ID', dataIndex: 'packageId', key: 'packageId', width: 100, align: 'center', ellipsis: true },
  { title: '套餐类型', dataIndex: 'packageType', key: 'packageType', width: 100, align: 'center', ellipsis: true },
  { title: '卡商', dataIndex: 'corpName', key: 'corpName', width: 120, align: 'center', ellipsis: true },
  { title: '用户ID', dataIndex: 'payAccount', key: 'payAccount', width: 140, align: 'center', ellipsis: true },
  { title: '设备license', key: 'licence', width: 140, align: 'center', ellipsis: true },
  { title: '设备ID', key: 'did', width: 140, align: 'center', ellipsis: true },
  { title: 'ICCID', dataIndex: 'iccid', key: 'iccid', width: 140, align: 'center', ellipsis: true },
  { title: '支付金额', dataIndex: 'payAmount', key: 'payAmount', width: 100, align: 'center' },
  { title: '支付币种', dataIndex: 'currencyType', key: 'currencyType', width: 100, align: 'center' },
  { title: '支付平台', dataIndex: 'directIncomePlatform', key: 'directIncomePlatform', width: 100, align: 'center', ellipsis: true },
  { title: '支付状态', dataIndex: 'payState', key: 'payState', width: 100, align: 'center' },
  { title: '退款时间', key: 'refundTime', width: 160, align: 'center', ellipsis: true },
  { title: '支付时间', dataIndex: 'payTime', key: 'payTime', width: 160, align: 'center', ellipsis: true },
  { title: '操作', key: 'action', width: 120, align: 'center', fixed: 'right' },
]

async function getList() {
  loading.value = true
  try {
    const params = { ...queryParams }
    if (params.payTime) params.payTime = dayjs(params.payTime).format('YYYY-MM-DD')
    const res = await getFlowList(params)
    tableData.value = res.rows || []
    total.value = res.total
  } finally {
    loading.value = false
  }
}

async function getState() {
  const res = await getFlowMenu({ columnName: 'payState' })
  stateList.value = res.data
}

async function getPackageType() {
  const res = await getFlowMenu({ columnName: 'packageType' })
  typeList.value = res.data
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

function resetQuery() {
  Object.assign(queryParams, defaultParams())
  getList()
}

function more(row) {
  dialogVisible.value = true
  msg.value = row
}

async function handleExport() {
  try {
    const params = { ...queryParams }
    if (params.payTime) params.payTime = dayjs(params.payTime).format('YYYY-MM-DD')
    const blob = await exportForuGBenefitsData(params)
    saveAs(blob, `4G服务订单_${dayjs().format('YYYY-MM-DD')}.xlsx`)
  } catch (e) {
    message.error('导出失败，请稍后重试')
    console.error(e)
  }
}

onMounted(() => {
  getList()
  getState()
  getPackageType()
})
</script>

<style lang="scss" scoped>
.search-form {
  :deep(.ant-form-item) {
    margin-right: 0;
    margin-bottom: 10px;
    width: 100%;

    .ant-form-item-control {
      flex: 1;
      min-width: 0;
    }
  }
}
</style>
