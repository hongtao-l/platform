<template>
    <a-modal v-model:open="visible" title="测试License管理" :width="800" destroy-on-hidden
        @after-close="emit('closed')">
        <div class="product-info-box">
            <div><span style="color: #909399;">产品名称：</span><strong>{{ productName }}</strong></div>
            <div><span style="color: #909399; margin-left: 24px;">产品ID：</span>{{ props.productId }}</div>
        </div>

        <a-alert type="warning" :closable="false" style="margin-bottom: 16px;">
            <template #description>
                <div style="color: #ff4d4f; font-weight: bold;">
                    为了避免后续返工，需要你在App绑定此License设备，并测试固件能力是否符合预期（表现正常）
                </div>
                <div>若测试授权不足可联系平台添加</div>
            </template>
        </a-alert>

        <div class="balance-card">
            <div class="balance-header">
                <span class="balance-icon">🔑</span>
                <span class="balance-title">测试授权余额</span>
            </div>
            <div class="balance-content">
                <span>已使用 <strong>{{ balance.used }}</strong> / 共 <strong>{{ balance.total }}</strong> 个</span>
            </div>
            <div style="margin-top: 12px;">
                <a-button color="gold" variant="solid" :disabled="balance.total <= balance.used" :loading="generating"
                    @click="handleGenerate">
                    <template #icon><PlusOutlined /></template>
                    生成1个License
                </a-button>
            </div>
        </div>

        <div style="margin-top: 20px;">
            <div style="font-weight: 600; margin-bottom: 12px; color: #303133;">已生成 License 列表：</div>
            <a-table :data-source="licenseList" :loading="listLoading" bordered style="width: 100%"
                :columns="columns" row-key="id" @change="handlePageChange"
                :pagination="tablePagination">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'type'">
                        <a-tag color="default">测试专用</a-tag>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" @click="handleCopy(record.license)"><template #icon><CopyOutlined /></template>复制</a-button>
                    </template>
                </template>
            </a-table>
        </div>

        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>
                关闭
            </a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, CopyOutlined, CloseOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { generateTestLicenseAPI, getTestLicenseListAPI, getTestLicenseBalanceAPI } from '@/api/productManage/firmwareVersionTest.js'
import { getProductDetail } from '@/api/productManage/product.js'

const { message } = App.useApp()

const props = defineProps({
    productId: { type: String, required: true },
})
const emit = defineEmits(['closed', 'success'])
const visible = defineModel({ type: Boolean, default: false })
// 打开时初始化（不依赖 afterOpenChange 动画回调，保证必然执行）
watch(visible, (val) => { if (val) onOpen() })

const productName = ref('')
const balance = reactive({ used: 0, total: 0 })
const licenseList = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const generating = ref(false)
const listLoading = ref(false)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    pageSizeOptions: ['10', '20', '50'],
    showSizeChanger: true,
    showTotal: (t) => `共 ${t} 条`,
}))

const columns = [
    { key: 'license', title: 'License编号', dataIndex: 'license', width: 200 },
    { key: 'type', title: '类型', width: 100 },
    { key: 'createdAt', title: '生成时间', width: 180 },
    { key: 'action', title: '操作', width: 80, align: 'center' },
]

function onOpen() {
    page.value = 1
    loadProductName()
    loadBalance()
    loadList()
}

async function loadProductName() {
    try {
        const res = await getProductDetail(props.productId)
        if (res.code === 0 && res.data) {
            productName.value = res.data.productName || ''
        }
    } catch {}
}

async function handleGenerate() {
    generating.value = true
    try {
        const res = await generateTestLicenseAPI({ productId: props.productId })
        if (res.code === 0) {
            message.success('生成成功')
            // 通知父级刷新第一层弹窗（固件测试/OTA测试）的 license 列表
            emit('success')
            await new Promise(r => setTimeout(r, 300))
            await loadBalance()
            await loadList()
        }
    } finally {
        generating.value = false
    }
}

function handleCopy(license) {
    navigator.clipboard.writeText(license)
    message.success('已复制')
}

async function loadBalance() {
    try {
        const res = await getTestLicenseBalanceAPI(props.productId)
        if (res.code === 0 && res.data) {
            balance.used = res.data.used ?? 0
            balance.total = res.data.total ?? 0
        }
    } catch {}
}

async function loadList() {
    listLoading.value = true
    try {
        const res = await getTestLicenseListAPI({
            productId: props.productId,
            page: page.value,
            pageSize: pageSize.value,
        })
        if (res.code === 0) {
            licenseList.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        listLoading.value = false
    }
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    loadList()
}

function formatTime(val) {
    return val ? dayjs.unix(val).format('YYYY-MM-DD HH:mm:ss') : '-'
}
</script>

<style scoped>
.product-info-box {
  display: flex;
  align-items: center;
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 10px 16px;
  margin-bottom: 16px;
}
.balance-card {
    background: #fdf6ec;
    border: 1px solid #faecd8;
    border-radius: 8px;
    padding: 16px;
}
.balance-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
}
.balance-icon {
    font-size: 20px;
}
.balance-title {
    font-weight: 600;
    font-size: 16px;
    color: #303133;
}
.balance-content {
    font-size: 14px;
    color: #606266;
}
.balance-content strong {
    color: #e6a23c;
    font-size: 18px;
}
</style>
