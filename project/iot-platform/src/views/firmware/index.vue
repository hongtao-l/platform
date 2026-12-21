<template>
    <hmContainer>
        <a-card>
            <a-form :model="searchForm" ref="formRef" layout="inline">
                <template v-if="isPlatform">
                    <a-form-item name="companyId">
                        <companySelect v-model="searchForm.companyId" />
                    </a-form-item>
                </template>
                <a-form-item name="productId">
                    <productSelect v-model="searchForm.productId" />
                </a-form-item>
                <a-form-item>
                    <a-space>
                        <a-button type="primary" @click="handleSearch">
                            <template #icon><SearchOutlined /></template>
                            查询
                        </a-button>
                        <a-button @click="handleReset">
                            <template #icon><ReloadOutlined /></template>
                            重置
                        </a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>
        <a-card class="mt-12">
            <a-table :loading="loading" :data-source="tableData" style="width: 100%" bordered
                :columns="columns" row-key="productId" :scroll="{ x: 1300 }" @change="handlePageChange"
                :pagination="tablePagination">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'company'">
                        <div class="company-info">
                            <div class="company-name">{{ record.companyName || "-" }}</div>
                            <div class="company-id">{{ record.companyId || "-" }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'product'">
                        <div class="product-info">
                            <div class="product-name">{{ record.productName || "-" }}</div>
                            <div class="product-id">{{ record.productId || "-" }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'source'">
                        <a-tag v-if="record.productSourceType === 1" color="success">自研</a-tag>
                        <a-tag v-else-if="record.productSourceType === 2" color="blue">方案派生</a-tag>
                        <a-tag v-else-if="record.productSourceType === 3" color="warning">引用产品</a-tag>
                        <span v-else>—</span>
                    </template>
                    <template v-else-if="column.key === 'produceCount'">{{ record.produceFirmwareCount ?? 0 }} 个</template>
                    <template v-else-if="column.key === 'upgradeCount'">{{ record.upgradeFirmwareCount ?? 0 }} 个</template>
                    <template v-else-if="column.key === 'updatedAt'">{{ formatterTime(record.latestUpdatedAt) }}</template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" @click="toManage(record)"><template #icon><SettingOutlined /></template>管理产品固件</a-button>
                    </template>
                </template>
            </a-table>
        </a-card>
    </hmContainer>
</template>

<script setup>
import productSelect from '@/components/searchSelect/productSelect.vue'
import companySelect from '@/components/searchSelect/companySelect.vue'
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined, SettingOutlined } from '@antdv-next/icons'
import { getFirmwareManageListAPI } from '@/api/productManage/firmwareManage.js'
import { useRouter } from 'vue-router'
import { useAppStore } from '@/stores/app'
import dayjs from 'dayjs'

const loading = ref(true)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const app = useAppStore()
const router = useRouter()
const formRef = ref(null)

const isPlatform = computed(() => app.companyId === '0')

const searchForm = ref({
    productId: "",
    companyId: "",
})

const tableData = ref([])

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

const columns = computed(() => {
    const list = []
    if (isPlatform.value) {
        list.push({ key: 'company', title: '所属企业', width: 180 })
    }
    list.push(
        { key: 'product', title: '产品信息', width: 240 },
        { key: 'source', title: '产品来源', width: 100, align: 'center' },
        { key: 'produceCount', title: '生产固件', width: 140, align: 'center' },
        { key: 'upgradeCount', title: '升级固件', width: 140, align: 'center' },
        { key: 'updatedAt', title: '最后更新', width: 200 },
        { key: 'action', title: '操作', width: 140, fixed: 'right' },
    )
    return list
})

const handleSearch = () => {
    page.value = 1
    getList()
}

const handleReset = () => {
    formRef.value.resetFields()
    handleSearch()
}

const getList = async () => {
    try {
        loading.value = true
        const params = { page: page.value, pageSize: pageSize.value }
        if (searchForm.value.productId) params.productId = searchForm.value.productId
        if (isPlatform.value && searchForm.value.companyId) params.companyId = searchForm.value.companyId
        const res = await getFirmwareManageListAPI(params)
        if (res.code === 0) {
            tableData.value = res.data.list
            total.value = res.data.page.totalCount
        }
    } catch (error) {
        console.error('获取列表失败:', error)
    } finally {
        loading.value = false
    }
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

function toManage(row) {
    router.push({
        path: "/firmware/version",
        query: {
            productId: row.productId
        }
    })
}

function formatterTime(val) {
    return val ? dayjs.unix(val).format('YYYY-MM-DD HH:mm:ss') : "-"
}

getList()
</script>

<style lang="scss" scoped>
.product-info {
    display: flex;
    flex-direction: column;
    gap: 4px;

    .product-name {
        font-size: 14px;
        font-weight: 500;
        color: #303133;
    }

    .product-id {
        font-size: 12px;
        color: #909399;
    }
}

.company-info {
    display: flex;
    flex-direction: column;
    gap: 4px;

    .company-name {
        font-size: 14px;
        font-weight: 500;
        color: #303133;
    }

    .company-id {
        font-size: 12px;
        color: #909399;
    }
}
</style>
