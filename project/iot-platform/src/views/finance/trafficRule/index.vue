<script setup>
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, TeamOutlined } from '@antdv-next/icons'
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { deleteTrafficChargeConfig, getTrafficChargeConfigList } from '@/api/finance/traffic.js'
import { fen2yuan, formatDateTime } from '@/utils/index.js'
import RuleDrawer from './components/RuleDrawer.vue'
import RuleCompanyDrawer from './components/RuleCompanyDrawer.vue'
// 汇率列表展示口径（固定 4 位小数，与账单列表 / 账单明细 / 下载 Excel 同精度）
import { fmtRate4OrDash } from './priceUnit.js'
// 搜索参数拼装（纯函数，由 configSearch.test.js 守住）
import { buildConfigListParams } from './configSearch.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

// 搜索条件：企业名称（模糊）、企业ID（精确）。点「查询」或回车才生效（不逐字符请求）。
// 筛选由**后端**完成 —— 本列表分页，前端过滤只能过滤当前页，会出现「第 2 页有、首页空」的假空态。
const searchForm = ref({
    companyName: '',
    companyId: '',
})

// 收费配置表单 Drawer
const ruleDrawerOpen = ref(false)
const ruleDrawerId = ref(undefined)

// 关联企业 Drawer
const companyDrawerOpen = ref(false)
const currentRule = ref(null)

const columns = [
    { title: '规则名称', dataIndex: 'name', key: 'name', width: 180, ellipsis: true },
    { title: '国内单价(¥/G)', dataIndex: 'defaultPriceCny', key: 'defaultPriceCny', width: 130, align: 'center' },
    { title: '海外默认单价($/G)', dataIndex: 'defaultPriceUsd', key: 'defaultPriceUsd', width: 160, align: 'center' },
    // 汇率列**不给 dataIndex**：dataIndex 会直出后端原始浮点（7.2），必须走 bodyCell 的
    // fmtRate4OrDash 固定 4 位小数（v26，后端为 decimal(10,4)）
    { title: '汇率(USD→CNY)', key: 'exchangeRate', width: 150, align: 'center' },
    { title: '国家精细价', key: 'countryPrice', width: 280 },
    { title: '关联企业数', dataIndex: 'companyCount', key: 'companyCount', width: 110, align: 'center' },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 180 },
    { title: '操作', key: 'action', width: 240, fixed: 'right' },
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

// 有 fixed 列必须配 scroll.x，取各列宽之和
const scrollX = computed(() => columns.reduce((sum, col) => sum + (col.width || 0), 0))

async function getList() {
    loading.value = true
    try {
        const res = await getTrafficChargeConfigList(buildConfigListParams({
            page: page.value,
            pageSize: pageSize.value,
            ...searchForm.value,
        }))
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

// 查询/重置都必须先把页码拉回第 1 页：
// 否则从第 5 页发起搜索，命中结果只有 2 条时会停在空页（看起来像「搜不到」）
function handleSearch() {
    page.value = 1
    getList()
}

function handleReset() {
    searchForm.value = { companyName: '', companyId: '' }
    handleSearch()
}

function openRuleDrawer(record) {
    ruleDrawerId.value = record?.id
    ruleDrawerOpen.value = true
}

function openCompanyDrawer(record) {
    currentRule.value = { id: record.id, name: record.name, companyCount: record.companyCount }
    companyDrawerOpen.value = true
}

function confirmDelete(record) {
    modal.confirm({
        title: '删除收费配置',
        content: () => `确认删除「${record.name}」？删除后已关联企业将不再按本配置计费。`,
        okText: '确认删除',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
            const res = await deleteTrafficChargeConfig(record.id)
            if (res.code === 0) {
                message.success('删除成功')
                // 删除最后一页最后一条时回退一页，避免停在空页
                if (tableData.value.length === 1 && page.value > 1) page.value--
                getList()
            }
        },
    })
}

onMounted(getList)
</script>

<template>
    <hmContainer>
        <a-card variant="borderless">
            <a-alert type="info" show-icon :closable="false" class="mb-16"
                title="按设备连接鹤梦云公有云 IOT 平台产生的数据转发流量计费：国内按 CNY/GB、海外按 USD/GB 并按配置汇率折算 CNY 出账；未关联收费配置的企业不产生流量扣费。" />

            <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
                <a-form-item>
                    <a-input v-model:value="searchForm.companyName" placeholder="请输入企业名称" allow-clear
                        style="width: 200px" @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-input v-model:value="searchForm.companyId" placeholder="请输入企业 ID" allow-clear
                        style="width: 200px" @press-enter="handleSearch" />
                </a-form-item>
                <a-form-item>
                    <a-space size="small">
                        <a-button type="primary" @click="handleSearch">
                            <template #icon>
                                <SearchOutlined />
                            </template>查询
                        </a-button>
                        <a-button @click="handleReset">
                            <template #icon>
                                <ReloadOutlined />
                            </template>重置
                        </a-button>
                    </a-space>
                </a-form-item>
            </a-form>

            <div class="flex justify-end mb-16">
                <a-button v-hasPermi="'finance:trafficRule:add'" type="primary" @click="openRuleDrawer()">
                    <template #icon>
                        <PlusOutlined />
                    </template>新建收费配置
                </a-button>
            </div>

            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
                :scroll="{ x: scrollX }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'defaultPriceCny'">
                        ¥{{ fen2yuan(record.defaultPriceCny) }}/G
                    </template>
                    <template v-else-if="column.key === 'defaultPriceUsd'">
                        ${{ fen2yuan(record.defaultPriceUsd) }}/G
                    </template>
                    <!-- 汇率固定 4 位小数（v26）；脏数据（≤0 / 空）用「-」占位，不显示 0.0000 -->
                    <template v-else-if="column.key === 'exchangeRate'">
                        {{ fmtRate4OrDash(record.exchangeRate) }}
                    </template>
                    <template v-else-if="column.key === 'countryPrice'">
                        <a-space v-if="record.countryPrice?.length" :size="[4, 4]" wrap>
                            <a-tag v-for="item in record.countryPrice" :key="item.countryCode" color="blue">
                                {{ item.countryName || item.countryCode }} ${{ fen2yuan(item.price) }}/G
                            </a-tag>
                        </a-space>
                        <span v-else class="text-muted">—</span>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ formatDateTime(record.createdAt) }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space :size="8">
                            <a-button v-hasPermi="'finance:trafficRule:edit'" type="link" size="small" class="p-0" @click="openRuleDrawer(record)">
                                <template #icon>
                                    <EditOutlined />
                                </template>编辑
                            </a-button>
                            <a-button type="link" size="small" class="p-0" @click="openCompanyDrawer(record)">
                                <template #icon>
                                    <TeamOutlined />
                                </template>关联企业
                            </a-button>
                            <a-tooltip v-if="record.companyCount > 0" title="有关联企业，需先移除企业">
                                <span>
                                    <a-button v-hasPermi="'finance:trafficRule:delete'" type="link" size="small" class="p-0" danger disabled>
                                        <template #icon>
                                            <DeleteOutlined />
                                        </template>删除
                                    </a-button>
                                </span>
                            </a-tooltip>
                            <a-button v-hasPermi="'finance:trafficRule:delete'" v-else type="link" size="small" class="p-0" danger @click="confirmDelete(record)">
                                <template #icon>
                                    <DeleteOutlined />
                                </template>删除
                            </a-button>
                        </a-space>
                    </template>
                </template>
                <template #emptyText>
                    <a-empty description="暂无收费配置，点击右上角新建" />
                </template>
            </a-table>
        </a-card>

        <!-- 收费配置表单 Drawer -->
        <RuleDrawer v-model:open="ruleDrawerOpen" :config-id="ruleDrawerId" @saved="handleSearch" />

        <!-- 关联企业 Drawer -->
        <RuleCompanyDrawer v-model:open="companyDrawerOpen" :rule="currentRule" @changed="getList" />
    </hmContainer>
</template>

<style scoped>
.text-muted {
    color: #c0c4cc;
}
</style>
