<script setup>
import { computed, onMounted, ref } from 'vue'
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getGiftCompanies, getGiftList } from '@/api/flowPool/gift.js'
import { VALIDITY_UNIT, formatTime } from '../constants.js'
import GiftFormDrawer from './components/GiftFormDrawer.vue'

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const loading = ref(false)
const list = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const companies = ref([])
const selectedCompany = ref('')
const formVisible = ref(false)

const query = ref({
    iccid: '',
    packageName: '',
})

const companyOptions = computed(() => [
    { label: '全部企业', value: '' },
    ...companies.value.map((item) => ({
        label: item.isPlatform ? item.companyName : `${item.companyName}（${item.companyId}）`,
        value: item.companyId,
    })),
])

const columns = computed(() => {
    const cols = [
        { title: '赠送时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
        { title: '赠送套餐', key: 'package', width: 200 },
    ]
    if (isPlatform.value) {
        cols.push({ title: '所属企业', key: 'company', width: 180 })
    }
    cols.push(
        { title: '套餐快照', key: 'snapshot', width: 260 },
        { title: '赠送原因', dataIndex: 'reason', key: 'reason', width: 200 },
        { title: '操作人', key: 'operator', width: 150 },
    )
    return cols
})

const scrollX = computed(() => columns.value.reduce((sum, col) => sum + (col.width || 0), 0))

const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
    onChange: (cur, size) => {
        page.value = cur
        pageSize.value = size
        getList()
    },
}))

function buildParams() {
    return {
        companyId: isPlatform.value ? selectedCompany.value || undefined : undefined,
        iccid: query.value.iccid || undefined,
        packageName: query.value.packageName || undefined,
        page: page.value,
        pageSize: pageSize.value,
    }
}

async function getList() {
    loading.value = true
    try {
        const res = await getGiftList(buildParams())
        if (res.code === 0) {
            list.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally {
        loading.value = false
    }
}

async function loadCompanies() {
    if (!isPlatform.value) return
    const res = await getGiftCompanies()
    if (res.code === 0) {
        companies.value = res.data?.list || []
    }
}

function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    query.value = { iccid: '', packageName: '' }
    selectedCompany.value = ''
    handleSearch()
}

function handleFormSuccess() {
    page.value = 1
    getList()
}

function snapshotLines(record) {
    const type = Number(record.packageType)
    if (!type) return []
    const unit = VALIDITY_UNIT[record.validityUnit] || ''
    const validity = record.validityValue ? `有效期：${record.validityValue}${unit}` : '有效期：-'
    const merchant = `卡商：${record.merchantName || '-'}`
    if (type === 2) {
        return [`包年包月—${validity}`, merchant]
    }
    const quota = Number(record.quotaMb)
    const quotaText = quota < 0 ? '无限流量' : `${(quota / 1024).toFixed(2).replace(/\.00$/, '')}G`
    return [`定量套餐，${validity}，${quotaText}`, merchant]
}

onMounted(() => {
    loadCompanies()
    getList()
})
</script>

<template>
    <hmContainer>
        <a-form layout="inline" class="filter-bar">
            <a-form-item v-if="isPlatform">
                <a-select v-model:value="selectedCompany" :options="companyOptions" show-search
                    option-filter-prop="label" placeholder="请选择企业" style="width: 220px" />
            </a-form-item>
            <a-form-item>
                <a-input v-model:value="query.iccid" placeholder="请输入 ICCID" allow-clear style="width: 180px"
                    @press-enter="handleSearch" />
            </a-form-item>
            <a-form-item>
                <a-input v-model:value="query.packageName" placeholder="请输入套餐名称" allow-clear style="width: 180px"
                    @press-enter="handleSearch" />
            </a-form-item>
            <a-form-item>
                <a-button type="primary" @click="handleSearch">
                    <template #icon><SearchOutlined /></template>查询
                </a-button>
                <a-button class="ml-8" @click="handleReset">
                    <template #icon><ReloadOutlined /></template>重置
                </a-button>
            </a-form-item>
        </a-form>

        <div class="toolbar">
            <a-button v-hasPermi="'traffic:gift:add'" type="primary" @click="formVisible = true">
                <template #icon><PlusOutlined /></template>赠送套餐
            </a-button>
        </div>

        <a-table :data-source="list" :columns="columns" :loading="loading" bordered row-key="id"
            :scroll="{ x: scrollX }" :pagination="tablePagination">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'createdAt'">
                    {{ formatTime(record.createdAt) }}
                </template>
                <template v-else-if="column.key === 'package'">
                    <div>{{ record.packageName || '-' }}</div>
                    <div class="sub-text">{{ record.packageId || '-' }}</div>
                </template>
                <template v-else-if="column.key === 'company'">
                    <div>{{ record.companyName || (record.companyId === '0' ? '鹤梦平台' : '-') }}</div>
                    <div v-if="record.companyId" class="sub-text">{{ record.companyId }}</div>
                </template>
                <template v-else-if="column.key === 'snapshot'">
                    <template v-if="snapshotLines(record).length">
                        <div>{{ snapshotLines(record)[0] }}</div>
                        <div class="sub-text">{{ snapshotLines(record)[1] }}</div>
                    </template>
                    <span v-else>-</span>
                </template>
                <template v-else-if="column.key === 'operator'">
                    <div>{{ record.operatorName || '-' }}</div>
                    <div v-if="record.operatorAccount" class="sub-text">{{ record.operatorAccount }}</div>
                </template>
            </template>
            <template #emptyText>
                <a-empty description="暂无赠送套餐记录" />
            </template>
        </a-table>

        <GiftFormDrawer v-model:open="formVisible" @success="handleFormSuccess" />
    </hmContainer>
</template>

<style scoped>
.filter-bar {
    margin-bottom: 12px;
}

.toolbar {
    margin-bottom: 12px;
}

.sub-text {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}

.ml-8 {
    margin-left: 8px;
}
</style>
