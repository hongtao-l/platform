<script setup>
import { DeleteOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import {
    deleteTrafficConfigCompany,
    getTrafficConfigCompanyList,
} from '@/api/finance/traffic.js'
import AddCompanyModal from './AddCompanyModal.vue'
// 展示口径（别名空值占位、名称主行、ID 次行）抽为纯模块，由 companyDisplay.test.js 守住
import { displayAlias, displayCompanyId, displayCompanyName } from '../companyDisplay.js'

const { message } = App.useApp()

const props = defineProps({
    // 当前收费配置：{ id, name, companyCount }
    rule: { type: Object, default: null },
})

const open = defineModel('open', { default: false })
const emit = defineEmits(['changed'])

const loading = ref(false)
const addModalOpen = ref(false)
// keyword = 输入框内容；appliedKeyword/appliedSearchType = **已提交的查询条件**。
// 两者分开：输入不即时过滤，必须点「查询」或回车才生效（按钮语义）。
const keyword = ref('')
const searchType = ref(1) // 1 企业名称（默认）、2 企业ID
const appliedKeyword = ref('')
const appliedSearchType = ref(1)
// 接口不分页：一次取回该配置下全部关联企业，搜索在前端过滤
const allRows = ref([])

// 企业名称列改为**两行**：名称在上、企业ID 在下（v35 用户指令：「把企业ID放到企业名称列的名称下面」）。
// 企业ID 是核对与搜索用的辅助信息（按 ID 精确搜索出的行必须能核对是不是这家），故仍要可见，
// 但不该独占一列把名称列压窄 —— 释放出的那一列改为「企业别名」。
// 别名只作展示，**不参与搜索**（搜索维度仍只有企业名称/企业ID）。
const columns = [
    { title: '企业名称', key: 'companyName', width: 260 },
    { title: '企业别名', key: 'aliasName', width: 160, ellipsis: true },
    { title: '操作', key: 'action', width: 100, align: 'center' },
]

// 前端过滤：接口返回全量，故搜索结果是完整的（不受分页影响）。
// 只用 applied* 条件 —— 输入框改动不会立刻改变列表，需点「查询」提交。
const filteredRows = computed(() => {
    const kw = appliedKeyword.value.trim().toLowerCase()
    if (!kw) return allRows.value
    return allRows.value.filter(item => {
        const field = appliedSearchType.value === 2 ? item.companyId : item.companyName
        return String(field || '').toLowerCase().includes(kw)
    })
})

// 提交查询条件（点「查询」或输入框回车）
function handleSearch() {
    appliedKeyword.value = keyword.value
    appliedSearchType.value = searchType.value
}

async function getCompanyList() {
    if (!props.rule?.id) return
    loading.value = true
    try {
        const res = await getTrafficConfigCompanyList({ configId: props.rule.id })
        if (res.code === 0) {
            allRows.value = res.data?.list || []
        }
    } finally {
        loading.value = false
    }
}

function handleReset() {
    keyword.value = ''
    searchType.value = 1
    appliedKeyword.value = ''
    appliedSearchType.value = 1
}

function openAddModal() {
    addModalOpen.value = true
}

// 新增关联成功后刷新本列表与父级 companyCount
// （v13：所选企业若已属其他规则，添加会被后端整批拒绝，本配置数据不会变化）
function handleAdded() {
    getCompanyList()
    emit('changed')
}

async function removeCompany(record) {
    const res = await deleteTrafficConfigCompany({
        configId: props.rule.id,
        companyId: record.companyId,
    })
    if (res.code === 0) {
        message.success('移除成功')
        getCompanyList()
        emit('changed')
    }
}

// 打开抽屉时初始化（禁止只在 onMounted 初始化）
watch(() => open.value, (val) => {
    if (!val) return
    keyword.value = ''
    searchType.value = 1
    appliedKeyword.value = ''
    appliedSearchType.value = 1
    allRows.value = []
    getCompanyList()
})
</script>

<template>
    <a-drawer v-model:open="open" :title="`关联企业${rule?.name ? ' - ' + rule.name : ''}`" :size="720"
        :mask="{ closable: false }" destroy-on-hidden>
        <div class="flex items-center mb-16">
            <a-select v-model:value="searchType" style="width: 110px"
                :options="[{ value: 1, label: '企业名称' }, { value: 2, label: '企业ID' }]" />
            <a-input v-model:value="keyword" :placeholder="searchType === 2 ? '请输入企业ID' : '请输入企业名称'" allow-clear
                style="width: 220px" @press-enter="handleSearch" />
            <a-button type="primary" class="ml-8" @click="handleSearch">
                <template #icon><SearchOutlined /></template>查询
            </a-button>
            <a-button class="ml-8" @click="handleReset">
                <template #icon><ReloadOutlined /></template>重置
            </a-button>
            <a-button type="primary" class="ml-auto" @click="openAddModal">
                <template #icon><PlusOutlined /></template>添加企业
            </a-button>
        </div>

        <a-table :data-source="filteredRows" :columns="columns" :loading="loading" bordered row-key="companyId"
            :pagination="false" :scroll="{ y: 480 }" class="company-table">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'companyName'">
                    <!-- 名称在上、企业ID 在下（v35）。ID 必须保留渲染：按 ID 搜索出的行要靠它核对 -->
                    <div class="company-cell">
                        <div class="company-cell__name" :title="displayCompanyName(record)">
                            {{ displayCompanyName(record) }}
                        </div>
                        <div v-if="displayCompanyId(record)" class="company-cell__id">
                            {{ displayCompanyId(record) }}
                        </div>
                    </div>
                </template>
                <template v-else-if="column.key === 'aliasName'">
                    <!-- 别名空值用「—」占位（不是空串）：空串在表格里是一片留白，
                         看不出是「没有别名」还是「渲染失败」 -->
                    <span :class="{ 'text-muted': displayAlias(record) === '—' }">{{ displayAlias(record) }}</span>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-popconfirm title="确认将本企业从该收费配置移除？移除后该企业流量将不再计费。"
                        ok-text="确认移除" cancel-text="取消" @confirm="removeCompany(record)">
                        <a-button type="link" size="small" class="p-0" danger>
                            <template #icon><DeleteOutlined /></template>移除
                        </a-button>
                    </a-popconfirm>
                </template>
            </template>
            <template #emptyText>
                <a-empty :description="appliedKeyword.trim() ? '没有符合条件的企业' : '暂无关联企业'" />
            </template>
        </a-table>

        <!-- 添加企业 -->
        <AddCompanyModal v-model:open="addModalOpen" :config-id="rule?.id" @added="handleAdded" />
    </a-drawer>
</template>

<style scoped>
/* 两行单元格的行高收敛：a-table 默认单元格 padding 按单行设计，
   两行内容会把行高撑到约 70px、一屏少显示 3~4 家。只作用于本表，避免影响其它表格。 */
.company-table :deep(.ant-table-tbody > tr > td) {
    vertical-align: middle;
}

.company-cell__name {
    line-height: 1.4;
    word-break: break-all;
}

.company-cell__id {
    color: #8c8c8c;
    font-size: 12px;
    line-height: 1.2;
    margin-top: 2px;
    word-break: break-all;
}

.text-muted {
    color: #bfbfbf;
}
</style>
