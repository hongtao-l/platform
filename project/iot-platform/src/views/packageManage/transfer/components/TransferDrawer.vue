<template>
  <a-drawer v-model:open="show" title="发起转移" :size="900" placement="right"
    :mask="{ closable: false }" destroy-on-hidden>
    <div class="transfer-drawer-body">
      <!-- 查询区 -->
      <a-card :styles="{ body: { padding: '16px' } }" class="mb-16">
        <a-space wrap>
          <a-space-compact>
            <a-select v-model:value="queryIdentifierType"
              :options="[{ label: 'License', value: 1 }, { label: '设备DID', value: 2 }]" />
            <a-input v-model:value="queryIdentifier"
              :placeholder="queryIdentifierType === 1 ? '请输入License' : '请输入设备DID'" allow-clear
              style="width: 260px" @keyup.enter="handleQuery" />
            <a-button type="primary" :loading="queryLoading" @click="handleQuery">
              <template #icon><SearchOutlined /></template>查询
            </a-button>
          </a-space-compact>
        </a-space>
      </a-card>

      <!-- 设备信息 -->
      <a-card v-if="deviceInfo" :styles="{ body: { padding: '16px' } }" class="mb-16">
        <div class="device-info-row">
          <span>DID：<strong :class="{ 'text-primary': deviceInfo.queryIdentifierType === 2 }">{{ deviceInfo.did }}</strong><a-tag v-if="deviceInfo.queryIdentifierType === 2" color="default" class="ml-8">当前查询</a-tag></span>
          <span class="ml-32">License：<strong :class="{ 'text-primary': deviceInfo.queryIdentifierType === 1 }">{{ deviceInfo.license }}</strong><a-tag v-if="deviceInfo.queryIdentifierType === 1" color="default" class="ml-8">当前查询</a-tag></span>
        </div>
      </a-card>

      <!-- 套餐服务列表 -->
      <a-card v-if="packageList.length > 0" :styles="{ body: { padding: '16px' } }" class="mb-16">
        <template #title>套餐服务列表</template>
        <a-table
          :data-source="packageList"
          :columns="packageColumns"
          size="small"
          :pagination="false"
          row-key="orderId"
          :row-selection="{ type: 'radio', selectedRowKeys: selectedKeys, onChange: onSelectChange }"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'package'">
              <div class="font-500">{{ record.packageName }}</div>
              <div class="text-gray-400 text-12">ID: {{ record.packageId }}</div>
            </template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="record.status === '2' ? 'success' : 'warning'">{{ statusLabel(record.status) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'used'">
              {{ usedDays(record) }}天
            </template>
            <template v-else-if="column.key === 'remaining'">
              {{ record.remainingDays }}天
            </template>
            <template v-else-if="column.key === 'expireTime'">
              <div v-if="record.expireTime">
                <div class="text-12">UTC {{ record.expireTime }}</div>
                <div class="text-12 text-gray-500">{{ toLocalTime(record.expireTime) }}</div>
              </div>
              <span v-else>-</span>
            </template>
          </template>
        </a-table>
      </a-card>

      <a-empty v-if="hasQueried && !queryLoading && packageList.length === 0 && deviceInfo"
        description="未查询到相关套餐服务" />

      <!-- 目标设备 -->
      <a-card v-if="packageList.length > 0" :styles="{ body: { padding: '16px' } }" class="mb-16">
        <template #title>目标设备</template>
        <a-space wrap>
          <a-radio-group v-model:value="targetIdentifierType" option-type="button"
            :options="[{ label: 'License', value: 1 }, { label: '设备DID', value: 2 }]" />
          <a-input v-model:value="targetIdentifier"
            :placeholder="targetIdentifierType === 1 ? '请输入目标License' : '请输入目标设备DID'" allow-clear
            style="width: 300px" />
        </a-space>
      </a-card>
    </div>
    <template #footer>
      <a-space>
        <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :disabled="!canSubmit" :loading="transferring" @click="handleSubmit">
          <template #icon><SwapOutlined /></template>确认转移
        </a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { SearchOutlined, SwapOutlined, CloseOutlined } from '@antdv-next/icons'
import { getTransferablePackages, executeTransfer } from '@/api/packages/packageTransfer.js'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['success'])

const queryIdentifierType = ref(1)
const queryIdentifier = ref('')
const queryLoading = ref(false)
const hasQueried = ref(false)
const deviceInfo = ref(null)
const packageList = ref([])
const selectedKeys = ref([])
const targetIdentifierType = ref(1)
const targetIdentifier = ref('')
const transferring = ref(false)

const selectedItem = computed(() => {
  if (selectedKeys.value.length === 0) return null
  return packageList.value.find(p => String(p.orderId) === String(selectedKeys.value[0])) || null
})
const canSubmit = computed(() => selectedKeys.value.length > 0 && targetIdentifier.value.trim() !== '')

watch(show, (val) => { if (!val) { hasQueried.value = false; deviceInfo.value = null; packageList.value = []; selectedKeys.value = []; targetIdentifier.value = ''; queryIdentifier.value = '' } })

function onSelectChange(keys) {
  selectedKeys.value = keys
}

const packageColumns = [
  { title: '订单号', key: 'orderId', dataIndex: 'orderId', width: 160 },
  { title: '套餐服务', key: 'package', width: 160 },
  { title: '状态', key: 'status', width: 80 },
  { title: '已使用时长', key: 'used', width: 90 },
  { title: '剩余天数', key: 'remaining', width: 80, align: 'center' },
  { title: '到期时间', key: 'expireTime', width: 160 },
]

async function handleQuery() {
  if (!queryIdentifier.value.trim()) { message.warning('请输入 License 或 设备DID'); return }
  queryLoading.value = true; hasQueried.value = true
  try {
    const res = await getTransferablePackages({ identifierType: queryIdentifierType.value, identifier: queryIdentifier.value.trim() })
    if (res.code === 0) { deviceInfo.value = res.data?.deviceInfo || null; packageList.value = (res.data?.transferPackages || []).filter(p => p.status === '1' || p.status === '2'); selectedKeys.value = []; targetIdentifier.value = '' }
  } catch { /* ignore */ } finally { queryLoading.value = false }
}

async function handleSubmit() {
  if (!canSubmit.value) return
  const tid = targetIdentifier.value.trim()
  if (targetIdentifierType.value === 1 && tid === deviceInfo.value.license) return message.warning('目标License不能与源设备相同')
  if (targetIdentifierType.value === 2 && tid === deviceInfo.value.did) return message.warning('目标DID不能与源设备相同')

  try {
    await modal.confirm({
      title: '确认转移',
      content: `确认将套餐「${selectedItem.value.packageName}」转移到设备 [${tid}]？转移后源设备套餐将关闭。此操作不可撤销。`,
      okText: '确认转移',
      cancelText: '取消',
      onOk: async () => {
        transferring.value = true
        try {
          const res = await executeTransfer({
            orderId: selectedItem.value.orderId,
            targetIdentifierType: targetIdentifierType.value,
            targetIdentifier: targetIdentifier.value.trim(),
            sourceDid: deviceInfo.value.did,
          })
          if (res.code === 0) { message.success('套餐转移成功'); emit('success') }
        } finally {
          transferring.value = false
        }
      },
    })
  } catch { /* 用户取消 */ }
}

function handleCancel() { show.value = false }
const STATUS_MAP = { '1': '待生效', '2': '使用中', '3': '暂停使用', '4': '已过期' }
function statusLabel(s) { return STATUS_MAP[s] || s }
function usedDays(row) {
  const useSec = row.useTime || 0
  if (row.status !== '2') return Math.floor(useSec / 86400)
  const activeAt = row.activeTime ? dayjs.utc(row.activeTime).valueOf() : 0
  const now = Date.now()
  return Math.floor((Math.max(0, now - activeAt) / 1000 + useSec) / 86400)
}
function toLocalTime(utcStr) {
  return dayjs.utc(utcStr).local().format('YYYY-MM-DD HH:mm:ss')
}
</script>

<style scoped>
.transfer-drawer-body {
  display: flex;
  flex-direction: column;
}
</style>
