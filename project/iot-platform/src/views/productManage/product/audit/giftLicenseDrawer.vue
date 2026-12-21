<template>
  <a-drawer v-model:open="visible" title="赠送授权记录" :size="700">
    <template #title>
      <div class="flex items-center justify-between w-full pr-24">
        <span>赠送授权记录</span>
        <a-button type="primary" @click="showGiftDialog = true">
          <template #icon><GiftOutlined /></template>
          赠送授权
        </a-button>
      </div>
    </template>

    <div class="product-info-card">
      <div class="flex gap-24">
        <div><span style="color: #909399;">产品名称：</span><strong>{{ product.productName }}</strong></div>
        <div><span style="color: #909399;">产品ID：</span>{{ product.productId }}</div>
      </div>
    </div>

    <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" row-key="id"
        class="mt-16" :pagination="tablePagination" @change="handlePageChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'grantTime'">
          {{ record.grantTime ? dayjs.unix(record.grantTime).format('YYYY-MM-DD HH:mm:ss') : '-' }}
        </template>
        <template v-else-if="column.key === 'grantLicenseType'">
          <a-tag :color="record.grantLicenseType === 1 ? 'default' : 'blue'">
            {{ record.grantLicenseType === 1 ? '测试授权' : '生产授权' }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'grantType'">
          {{ record.grantType === 1 ? '系统赠送' : '手动赠送' }}
        </template>
        <template v-else-if="column.key === 'grantQuantity'">
          {{ record.grantQuantity }} 个
        </template>
        <template v-else-if="column.key === 'grantAccount'">
          {{ record.grantAccount || '-' }}
        </template>
        <template v-else-if="column.key === 'grantReason'">
          {{ record.grantReason || '-' }}
        </template>
      </template>
    </a-table>

    <!-- 赠送授权 dialog -->
    <a-modal v-model:open="showGiftDialog" title="赠送授权" :width="480" :mask="{ closable: false }">
      <a-form ref="giftFormRef" :model="giftForm" :rules="giftRules" layout="vertical">
        <div class="product-info-box">
          <div><span style="color: #909399;">产品名称：</span><strong>{{ product.productName }}</strong></div>
          <div><span style="color: #909399;">产品ID：</span>{{ product.productId }}</div>
        </div>
        <a-form-item label="授权类型" name="grantLicenseType">
          <div class="license-type-cards">
            <div
              class="type-card"
              :class="{ active: giftForm.grantLicenseType === 1 }"
              @click="selectLicenseType(1)"
            >
              <div class="type-card-title">测试授权</div>
              <div class="type-card-desc">仅用于固件测试，不计入正式生产统计</div>
            </div>
            <div
              class="type-card"
              :class="{ active: giftForm.grantLicenseType === 2 }"
              @click="selectLicenseType(2)"
            >
              <div class="type-card-title">生产授权</div>
              <div class="type-card-desc">用于正式生产，消耗授权余额</div>
            </div>
          </div>
        </a-form-item>
        <a-form-item label="赠送数量" name="quantity">
          <a-input-number v-model:value="giftForm.quantity" :min="1" :precision="0"
              placeholder="请输入正整数" style="width: 100%" />
        </a-form-item>
        <a-form-item label="赠送原因" name="grantReason">
          <a-textarea v-model:value="giftForm.grantReason" :rows="4" placeholder="请输入赠送原因"
              :maxlength="100" show-count />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="showGiftDialog = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="giftLoading" @click="handleGift"><template #icon><CheckOutlined /></template>确认赠送</a-button>
      </template>
    </a-modal>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { GiftOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { getGiftLicenseList, giftLicense } from '@/api/productManage/product'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const props = defineProps({
  product: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['success'])

const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
// pagination 只做纯配置，翻页事件由 a-table 的 @change 触发
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// a-table @change 回调（首参为 pager 对象）
function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  fetchList()
}

const showGiftDialog = ref(false)
const giftLoading = ref(false)
const giftFormRef = ref()
const giftForm = ref({ quantity: undefined, grantReason: '', grantLicenseType: 2 })

// 打开时重置赠送表单，防止上次输入残留
watch(showGiftDialog, (val) => {
  if (val) giftForm.value = { quantity: undefined, grantReason: '', grantLicenseType: 2 }
})

const giftRules = {
  grantLicenseType: [{ required: true, message: '请选择授权类型', trigger: 'change' }],
  quantity: [{ required: true, message: '请输入赠送数量', trigger: 'blur' }],
  grantReason: [{ required: true, message: '请输入赠送原因', trigger: 'blur' }],
}

const columns = [
  { key: 'grantTime', title: '赠送时间', width: 180 },
  { key: 'grantLicenseType', title: '授权类型', width: 100 },
  { key: 'grantType', title: '赠送方式', width: 100 },
  { key: 'grantQuantity', title: '赠送数量', width: 100 },
  { key: 'grantAccount', title: '赠送账号', width: 120 },
  { key: 'grantReason', title: '赠送原因', width: 160 },
]

// 切换授权类型（模板内联对 reactive 属性赋值正常，但统一走函数更清晰）
const selectLicenseType = (type) => {
  giftForm.value.grantLicenseType = type
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getGiftLicenseList({
      productId: props.product.productId,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

async function handleGift() {
  if (!giftFormRef.value) return
  await giftFormRef.value.validate()
  giftLoading.value = true
  try {
    const res = await giftLicense({
      productId: props.product.productId,
      quantity: giftForm.value.quantity,
      grantReason: giftForm.value.grantReason,
      grantLicenseType: giftForm.value.grantLicenseType,
    })
    if (res.code === 0) {
      message.success('赠送成功')
      showGiftDialog.value = false
      giftForm.value = { quantity: undefined, grantReason: '', grantLicenseType: 2 }
      fetchList()
      emit('success')
    }
  } finally {
    giftLoading.value = false
  }
}

watch(visible, (val) => {
  if (val) {
    page.value = 1
    fetchList()
  }
})
</script>

<style scoped>
.product-info-card {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 16px;
  border: 1px solid #ebeef5;
}

.product-info-box {
  display: flex;
  gap: 24px;
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 10px 14px;
  margin-bottom: 16px;
}

.license-type-cards {
  display: flex;
  flex-direction: row;
  gap: 12px;
  width: 100%;
}

.type-card {
  flex: 1;
  border: 2px solid #e4e7ed;
  border-radius: 8px;
  padding: 14px 16px;
  cursor: pointer;
  transition: all 0.2s;
}

.type-card:hover {
  border-color: #b3d8ff;
}

.type-card.active {
  border-color: #409eff;
  background: #ecf5ff;
}

.type-card-title {
  font-weight: 600;
  font-size: 14px;
  color: #303133;
  margin-bottom: 4px;
}

.type-card-desc {
  font-size: 12px;
  color: #909399;
}
</style>
