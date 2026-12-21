<script setup>
import { CheckOutlined, CloseOutlined, ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { getRelatedCompanies } from '@/api/company/cooperation.js'
import { addTrafficConfigCompany } from '@/api/finance/traffic.js'
import { addResultMessage, buildCandidates, filterCandidates } from '../candidateCompany.js'

const { message } = App.useApp()

const props = defineProps({
    configId: { type: [Number, String], default: undefined },
})

const open = defineModel('open', { default: false })
const emit = defineEmits(['added'])

const loading = ref(false)
const submitting = ref(false)
// keyword = 输入框内容；appliedKeyword/appliedSearchType = **已提交的查询条件**。
// 两者分开：输入不即时过滤，必须点「查询」或回车才生效（与关联企业 Drawer 同一口径）。
const keyword = ref('')
const searchType = ref(1) // 1 企业名称（默认）、2 企业ID
const appliedKeyword = ref('')
const appliedSearchType = ref(1)
// 候选 = 当前登录企业的下级企业（GET /company/getRelatedCompanies → subCompanies）
// 接口一次返回全量、无后端搜索，故筛选在前端完成；列表用内部滚动（不翻页，见表格 :pagination="false"）
const candidates = ref([])
const selectedIds = ref([])

// 「当前所属规则」列已移除：候选接口不返回归属信息，企业已属其他规则由保存时报错提示
const columns = [
    { title: '企业名称', dataIndex: 'companyName', key: 'companyName', width: 280, ellipsis: true },
    { title: '企业ID', dataIndex: 'companyId', key: 'companyId', width: 160 },
]

// 前端筛选：只用 applied* 条件，输入框改动不立刻改变列表
const filteredRows = computed(() =>
    filterCandidates(candidates.value, appliedSearchType.value, appliedKeyword.value)
)

// rowSelection 必须用 computed 包整个对象，否则 ref 不解包导致预选失效
const rowSelection = computed(() => ({
    selectedRowKeys: selectedIds.value,
    onChange: (keys) => { selectedIds.value = keys },
}))

async function getCandidateList() {
    loading.value = true
    try {
        const res = await getRelatedCompanies()
        if (res.code === 0) {
            candidates.value = buildCandidates(res.data?.subCompanies)
        }
    } finally {
        loading.value = false
    }
}

// 提交查询条件（点「查询」或输入框回车）
function handleSearch() {
    appliedKeyword.value = keyword.value
    appliedSearchType.value = searchType.value
}

function handleReset() {
    keyword.value = ''
    searchType.value = 1
    appliedKeyword.value = ''
    appliedSearchType.value = 1
}

async function handleSubmit() {
    if (!selectedIds.value.length) {
        message.warning('请先选择要添加的企业')
        return
    }
    submitting.value = true
    try {
        const res = await addTrafficConfigCompany({
            configId: props.configId,
            companyIds: selectedIds.value,
        })
        // 企业已属其他规则：后端拒绝整批（code !== 0），请求层已统一 message.error 展示
        // 「企业名（所属规则名）」。此处保持弹窗打开，便于用户调整选择或先去原规则移除。
        if (res.code !== 0) return
        const tip = addResultMessage(res.data?.added, res.data?.skipped)
        message[tip.type](tip.text)
        open.value = false
        emit('added')
    } finally {
        submitting.value = false
    }
}

// 打开弹窗时初始化（禁止只在 onMounted 初始化）
watch(() => open.value, (val) => {
    if (!val) return
    keyword.value = ''
    searchType.value = 1
    appliedKeyword.value = ''
    appliedSearchType.value = 1
    candidates.value = []
    selectedIds.value = []
    getCandidateList()
})
</script>

<template>
    <a-modal v-model:open="open" title="添加企业" :width="640" :mask="{ closable: false }" destroy-on-hidden>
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
            <span class="ml-12 text-muted">
                共 {{ candidates.length }} 家<template v-if="appliedKeyword.trim()">，筛选出 {{ filteredRows.length }} 家</template>
            </span>
        </div>

        <!-- 不翻页：候选一次全量返回，列表内部滚动查看（与关联企业 Drawer 同一口径） -->
        <a-table :data-source="filteredRows" :columns="columns" :loading="loading" bordered row-key="companyId"
            :row-selection="rowSelection" :pagination="false" :scroll="{ y: 360 }">
            <template #emptyText>
                <a-empty :description="appliedKeyword.trim() ? '没有符合条件的企业' : '暂无可添加的企业'" />
            </template>
        </a-table>

        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="open = false">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" :loading="submitting" :disabled="!selectedIds.length" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>确认添加
                </a-button>
            </div>
        </template>
    </a-modal>
</template>

<style scoped>
.text-muted {
    color: #c0c4cc;
}
</style>
