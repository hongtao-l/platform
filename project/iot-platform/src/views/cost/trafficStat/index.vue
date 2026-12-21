<script setup>
import { DownloadOutlined, ProfileOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { exportTrafficStatCompany, getTrafficStatCompanyList } from '@/api/finance/trafficStat.js'
import { saveAs } from '@/utils/download.js'
import companySelect from '@/components/searchSelect/companySelect.vue'
import { chargeConfigText, fmtGB3 } from './gbFormat.js'
import CompanyDetailDrawer from './components/CompanyDetailDrawer.vue'

const { message } = App.useApp()

const loading = ref(false)
const exporting = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 筛选条件
//   companyId：由 companySelect 组件产出（**恒为企业ID**：选名称下拉或直接输 ID 都是 ID），
//              故发给后端时固定按「企业ID 精准」匹配（与本仓库平台页既有做法一致，
//              见 views/auditLog/platform/index.vue 的 `searchType='id'`）。
//   chargeConfig：空=全部、1=已配置、2=未配置
//   dateRange：空=全部时间
const query = ref({
    companyId: '',
    chargeConfig: undefined,
    dateRange: [],
})

const chargeConfigOptions = [
    { label: '已配置', value: 1 },
    { label: '未配置', value: 2 },
]

// 流量明细抽屉（时间范围**继承一级列表筛选**，PRD RULE-006）
const detailOpen = ref(false)
const detailCompanyId = ref('')
const detailRange = ref({ start: '', end: '' })

// 「已生效」的时间范围（= 最近一次查询所用的值）。
// 抽屉必须继承**列表当前展示的数据所对应**的时间范围：若直接读日期选择器，用户改了时间但
// 未点「查询」时，抽屉会用一个与列表不一致的区间，违反 RULE-006。
const appliedRange = ref([])

const columns = [
    { title: '企业信息', key: 'company', width: 260 },
    { title: '扣费商务', key: 'chargeConfig', width: 120 },
    { title: '国内流量(G)', key: 'domestic', width: 160 },
    { title: '海外流量(G)', key: 'oversea', width: 160 },
    { title: '操作', key: 'action', width: 120, fixed: 'right' },
]

// 分页只做纯配置，翻页事件绑到 a-table @change
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: t => `共 ${t} 条`,
    pageSizeOptions: ['20', '50', '100'],
}))

// 有 fixed 列必须配 scroll.x
const scrollX = computed(() => columns.reduce((sum, col) => sum + (col.width || 0), 0))

function buildParams() {
    const [startDate, endDate] = query.value.dateRange || []
    const companyId = (query.value.companyId || '').trim()
    return {
        // companySelect 产出的是企业ID → 固定按「企业ID 精准」匹配；
        // keyword 为空时不传（后端 keyword 为空 = 不过滤企业）
        searchType: 2,
        keyword: companyId || undefined,
        chargeConfig: query.value.chargeConfig ?? undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
    }
}

async function getList() {
    loading.value = true
    try {
        const res = await getTrafficStatCompanyList({
            ...buildParams(),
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

function handleTableChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

function handleSearch() {
    page.value = 1
    // 记录本次查询实际生效的时间范围，供流量明细抽屉继承
    appliedRange.value = [...(query.value.dateRange || [])]
    getList()
}

function handleReset() {
    query.value = {
        companyId: '',
        chargeConfig: undefined,
        dateRange: [],
    }
    handleSearch()
}

function openDetail(record) {
    detailCompanyId.value = record.companyId
    detailRange.value = {
        start: appliedRange.value[0] || '',
        end: appliedRange.value[1] || '',
    }
    detailOpen.value = true
}

async function handleExport() {
    exporting.value = true
    try {
        const result = await exportTrafficStatCompany(buildParams())
        if (result instanceof Blob) {
            saveAs(result, `设备流量统计_企业流量_${dayjs().format('YYYYMMDDHHmmss')}.csv`)
            message.success('导出成功')
        }
    } finally {
        exporting.value = false
    }
}

onMounted(getList)
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <a-form layout="inline" class="mb-16">
                <a-form-item>
                    <company-select v-model="query.companyId" :type-select-width="100" :search-width="240" />
                </a-form-item>
                <a-form-item>
                    <a-select v-model:value="query.chargeConfig" :options="chargeConfigOptions" allow-clear
                        placeholder="请选择扣费商务" style="width: 140px" />
                </a-form-item>
                <a-form-item>
                    <a-range-picker v-model:value="query.dateRange" value-format="YYYY-MM-DD" format="YYYY-MM-DD"
                        :placeholder="['开始日期', '结束日期']" />
                </a-form-item>
                <a-form-item>
                    <a-button type="primary" @click="handleSearch">
                        <template #icon>
                            <SearchOutlined />
                        </template>查询
                    </a-button>
                    <a-button class="ml-8" @click="handleReset">
                        <template #icon>
                            <ReloadOutlined />
                        </template>重置
                    </a-button>
                    <a-button v-hasPermi="'cost:trafficStat:export'" class="ml-8" :loading="exporting" @click="handleExport">
                        <template #icon>
                            <DownloadOutlined />
                        </template>导出
                    </a-button>
                </a-form-item>
            </a-form>

            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="companyId"
                :scroll="{ x: scrollX }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <!-- 企业信息：名称（主）+ 企业ID（次）两行，ID 为长数字串，同行展示会挤占宽度 -->
                    <template v-if="column.key === 'company'">
                        <div>{{ record.companyName || '-' }}</div>
                        <div v-if="record.companyId" class="company-id">{{ record.companyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'chargeConfig'">
                        <a-tag :color="record.chargeConfig ? 'green' : 'default'">
                            {{ chargeConfigText(record.chargeConfig) }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'domestic'">{{ fmtGB3(record.domesticTraffic) }}</template>
                    <template v-else-if="column.key === 'oversea'">{{ fmtGB3(record.overseaTraffic) }}</template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="openDetail(record)">
                            <template #icon>
                                <ProfileOutlined />
                            </template>流量明细
                        </a-button>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无数据" />
                </template>
            </a-table>
        </a-card>

        <!-- 流量明细：企业信息 + 国内外汇总 + 产品汇总 -->
        <CompanyDetailDrawer v-model:open="detailOpen" :company-id="detailCompanyId" :start-date="detailRange.start"
            :end-date="detailRange.end" />
    </hmContainer>
</template>

<style scoped>
/* 企业信息列第二行：企业ID，小号灰字，视觉从属于上一行的企业名称 */
.company-id {
    margin-top: 2px;
    font-size: 12px;
    color: #909399;
    line-height: 1.4;
}
</style>
