<template>
    <hmContainer>
        <a-card hoverable>
            <a-alert type="warning" show-icon :closable="false" class="mb-16"
                title="当前为分润场景定制，当你(App应用服务商)需要对平台其他企业设置分润，需将企业添加到此列表，在分润配置中配置分润比例。" />

            <a-form layout="inline" @submit.prevent class="mb-16">
                <a-form-item>
                    <cooperativeCompanySelect ref="cooperativeSelectRef" v-model="query.partnerCompanyId" />
                </a-form-item>
                <a-form-item>
                    <a-space size="small">
                        <a-button type="primary" @click="handleSearch">
                            <template #icon><SearchOutlined /></template>查询
                        </a-button>
                        <a-button @click="handleReset">
                            <template #icon><ReloadOutlined /></template>重置
                        </a-button>
                    </a-space>
                </a-form-item>
            </a-form>

            <a-button v-hasPermi="'company:cooperation:add'" type="primary" class="mb-16" @click="addVisible = true">
                <template #icon><PlusOutlined /></template>添加合作企业
            </a-button>

            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered
                :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'partner'">
                        <div class="font-600">{{ record.partnerCompanyName }}</div>
                        <div class="text-12 color-#999">{{ record.partnerCompanyId }}</div>
                    </template>
                    <template v-else-if="column.key === 'tag'">
                        <a-tag v-for="t in parseTags(record.tag)" :key="t" color="blue" class="mr-8">{{ t }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ record.createdAt ? dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-' }}
                    </template>
                </template>
            </a-table>
        </a-card>

        <!-- 添加合作企业弹窗 -->
        <a-modal v-model:open="addVisible" title="添加合作企业" :width="500">
            <a-form ref="addFormRef" :model="addForm" :rules="addRules" layout="vertical">
                <a-form-item label="企业ID" name="partnerCompanyId">
                    <div class="flex gap-8" style="width: 100%">
                        <a-input v-model:value="addForm.partnerCompanyId" placeholder="请输入企业ID" allow-clear />
                        <a-button type="primary" @click="handleQueryCompany" :loading="querying">
                            <template #icon><SearchOutlined /></template>查询
                        </a-button>
                    </div>
                    <div v-show="queriedCompany" class="mt-8 text-14 color-#303133">
                        企业名称：{{ queriedCompany?.name }}
                    </div>
                </a-form-item>
                <a-form-item label="企业标签" name="tags">
                    <a-select v-model:value="addForm.tags" :mode="'multiple'" placeholder="请选择企业标签" style="width: 100%"
                        :options="tagOptions" />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-space size="small">
                    <a-button @click="addVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" :loading="submitting" @click="handleAdd"><template #icon><SaveOutlined /></template>保存</a-button>
                </a-space>
            </template>
        </a-modal>
    </hmContainer>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import cooperativeCompanySelect from '@/components/searchSelect/cooperativeCompanySelect.vue'
import { getCooperationCompanyList, addCooperationCompany } from '@/api/company/cooperation.js'
import { getCompanyDetailAPI } from '@/api/company'
import { useAppStore } from '@/stores/app'

const { message } = App.useApp()
const tagOptions = [
    { label: '设备制造商', value: '设备制造商' },
    { label: '应用服务商', value: '应用服务商' },
    { label: '产品方案商', value: '产品方案商' },
    { label: '设备分销商', value: '设备分销商' },
]
const tagLabel = { 1: '设备制造商', 2: '应用服务商', 3: '产品方案商', 4: '设备分销商' }

function parseTags(tag) {
    if (!tag) return []
    return tag.split(',').filter(Boolean)
}

const tableData = ref([])
const loading = ref(false)

// 表格列定义
const columns = [
    { title: '企业信息', key: 'partner', width: 220 },
    { title: '企业标签', key: 'tag', width: 200 },
    { title: '添加时间', key: 'createdAt', width: 160 },
]
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const query = ref({ partnerCompanyId: '' })
const cooperativeSelectRef = ref(null)

function handleSearch() { page.value = 1; getList() }
function handleReset() { query.value = { partnerCompanyId: '' }; page.value = 1; getList() }

async function getList() {
    loading.value = true
    try {
        const params = { page: page.value, pageSize: pageSize.value }
        if (query.value.partnerCompanyId) params.partnerCompanyId = query.value.partnerCompanyId
        const res = await getCooperationCompanyList(params)
        if (res.code === 0) {
            tableData.value = res.data?.list || []
            total.value = res.data?.page?.totalCount || 0
        }
    } finally { loading.value = false }
}

// a-table 内置分页（后端分页：current/pageSize 本地，total 来自接口）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（a-table @change 统一处理）
function handleTableChange(pagination) {
    page.value = pagination?.current || page.value
    pageSize.value = pagination?.pageSize || pageSize.value
    getList()
}

// 添加合作企业
const addVisible = ref(false)
const addFormRef = ref(null)
const submitting = ref(false)
const querying = ref(false)
const queriedCompany = ref(null)

const addForm = ref({ partnerCompanyId: '', tags: [] })
const addRules = {
    partnerCompanyId: [{ required: true, message: '请输入企业ID', trigger: 'blur' }],
    tags: [{ required: true, message: '请选择企业标签', trigger: 'change', type: 'array', min: 1 }],
}

// 打开时重置表单与查询结果，防止上次输入残留
watch(addVisible, (val) => {
    if (val) {
        addForm.value = { partnerCompanyId: '', tags: [] }
        queriedCompany.value = null
        addFormRef.value?.clearValidate()
    }
})

async function handleQueryCompany() {
    if (!addForm.value.partnerCompanyId) { message.warning('请输入企业ID'); return }
    querying.value = true
    try {
        const res = await getCompanyDetailAPI({ companyId: addForm.value.partnerCompanyId })
        if (res.code === 0 && res.data) {
            queriedCompany.value = res.data
        } else {
            queriedCompany.value = null
        }
    } finally { querying.value = false }
}
const app = useAppStore();
async function handleAdd() {
    if (!addFormRef.value) return
    await addFormRef.value.validate()
    if (!queriedCompany.value) { message.warning('请先查询企业'); return }
    submitting.value = true
    try {
        const res = await addCooperationCompany({
            partnerCompanyId: addForm.value.partnerCompanyId,
            companyId: app.companyId,
            tag: addForm.value.tags.join(',')
        })
        if (res.code === 0) {
            message.success('添加成功')
            addVisible.value = false
            addForm.value = { partnerCompanyId: '', tags: [] }
            queriedCompany.value = null
            // 刷新搜索下拉的合作企业列表
            cooperativeSelectRef.value?.reload?.()
            getList()
        }
    } finally { submitting.value = false }
}

getList()
</script>
