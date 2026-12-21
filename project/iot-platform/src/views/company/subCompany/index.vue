<template>
    <hmContainer>
        <a-row :gutter="20">
            <a-col :xs="12" :sm="12" :md="6" :lg="6" :xl="6" v-for="(item, index) in topArr" :key="index">
                <div class="topBox">
                    <div class="box-content">
                        <div class="box-title">{{ item.name }}</div>
                        <div class="box-number">{{ item.num }}</div>
                    </div>
                    <div class="box-icon">
                        <img :src="item.url" alt="" srcset="" style="width: 100%;height: 100%;">
                    </div>
                </div>
            </a-col>
        </a-row>
        <SearchVue v-model="searchForm" class="mt-12" @search="handleSearch"></SearchVue>
        <a-card hoverable class="mt-12">
            <a-button type="primary" @click="showAddDialog = true" class="mb-20">
                <template #icon><PlusOutlined /></template>{{ appStore.isCompany ? "创建下级企业" : "创建企业" }}</a-button>
            <div>
                <a-table :data-source="tableData" :columns="columns" :loading="loading" style="width: 100%" bordered
                    :scroll="{ x: 1400 }"
                    :pagination="tablePagination" @change="handleTableChange">
                    <template #bodyCell="{ column, record, index }">
                        <template v-if="column.key === 'index'">
                            {{ (page - 1) * pageSize + index + 1 }}
                        </template>
                        <template v-else-if="column.key === 'companyInfo'">
                            <div>{{ record.name }}</div>
                            <div class="text-gray-400" style="font-size: 12px">{{ record.companyId }}</div>
                        </template>
                        <template v-else-if="column.key === 'entryType'">
                            {{ entryTypeText(record.entryType) }}
                        </template>
                        <template v-else-if="column.key === 'registerTime'">
                            {{ formatDate(record.registerTime * 1000) }}
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-button v-if="record.status === 1" type="link" @click="continueDevelop(record, 1)">
                                <template #icon><AuditOutlined /></template>待审核
                            </a-button>
                            <span v-else-if="record.status === 2">已认证</span>
                            <span v-else>已拒绝</span>
                        </template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" @click="toDetail(record)">
                                <template #icon><EyeOutlined /></template>查看详情
                            </a-button>
                        </template>
                    </template>
                </a-table>
            </div>
        </a-card>
        <add v-model:show="showAddDialog" @success="handleSuccess" />
        <CertificationDialog :row="currentItem" v-model:visible="certificationDialogVisible" @confirm="handleCertificationConfirm" />
    </hmContainer>
</template>

<script setup>
import SearchVue from './search.vue'
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EyeOutlined, AuditOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import url1 from '@/assets/images/image.png'
import url2 from '@/assets/images/ok.png'
import url3 from '@/assets/images/dsh.png'
import url4 from '@/assets/images/wtg.png'
import add from "./add.vue"

import { companyRegistrationAudit, getCompanyList2, getCompanyStatistics } from '@/api/company.js'
import CertificationDialog from '@/components/EnterpriseInfo/CertificationDialog.vue'
import { useAppStore } from '@/stores/app'
import { formatDate } from '@/utils'
const { message } = App.useApp()
const router = useRouter()

function entryTypeText(t) {
  return Number(t) === 2 ? '测试企业' : '常规企业'
}
const loading = ref(true)
const page = ref(1)
const appStore = useAppStore();
const pageSize = ref(10)
const currentItem = ref(null);
const certificationDialogVisible = ref(false);
const total = ref(0)
const showAddDialog = ref(false)

// 搜索表单
const searchForm = ref({
  name: '',
  registerPhone: '',
  contactPerson: '',
  companyId: '',
  companyCode: '',
  status: undefined,
  entryType: undefined,
  registerDateRange: [],
})

// 统计概览数据
const topArr = ref([
    {
        url: url1,
        name: "企业总数",
        num: '0',
    },
    {
        url: url2,
        name: "已认证",
        num: '0'
    },
    {
        url: url3,
        name: "待审核",
        num: '0'
    },
    {
        url: url4,
        name: "未通过",
        num: '0'
    }
])

const tableData = ref([

])

// 表格列定义
const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '企业信息', key: 'companyInfo', width: 220 },
    { title: '唯一识别码', dataIndex: 'companyCode', key: 'companyCode' },
    { title: '企业别名', dataIndex: 'aliasName', key: 'aliasName', width: 160, ellipsis: true },
    { title: '注册手机号', dataIndex: 'registerPhone', key: 'registerPhone' },
    { title: '联系人', dataIndex: 'contactPerson', key: 'contactPerson' },
    { title: '联系人电话', dataIndex: 'contactPhone', key: 'contactPhone' },
    { title: '注册时间', key: 'registerTime' },
    { title: '入驻类型', key: 'entryType', width: 110 },
    { title: '认证状态', key: 'status' },
    { title: '操作', key: 'action', width: 140, fixed: 'right' },
]

// 保存转换后的查询参数
const queryParams = ref({})

// 搜索处理
const handleSearch = (params) => {
    queryParams.value = params
    page.value = 1
    getList()
}

// 获取列表数据
const getList = async () => {
    try {
        loading.value = true
        const res = await getCompanyList2({
            page: page.value,
            pageSize: pageSize.value,
            ...queryParams.value
        })
        if (res.code === 0) {
            tableData.value = res.data.list || []
            total.value = res.data.page?.totalCount || 0
        }
    } catch (error) {
        console.error('获取列表失败:', error)
        message.error('获取企业列表失败')
    } finally {
        loading.value = false
    }
}

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (t) => `共 ${t} 条`,
}))

const handleTableChange = (pager) => {
    if (pager.current !== page.value) page.value = pager.current
    if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
    getList()
}
// 获取企业客户数量统计
const EnterprisesCount = async () => {
    const res = await getCompanyStatistics()
    if (res.code === 0) {
        topArr.value[0].num = res.data.totalCount
        topArr.value[1].num = res.data.certifiedCount
        topArr.value[2].num = res.data.pendingCount
        topArr.value[3].num = res.data.rejectedCount
    }
}
EnterprisesCount()

const continueDevelop = (row) => {
    currentItem.value = row;
    certificationDialogVisible.value = true

}

const toDetail = (row) => {
    router.push({
        path: `/company/detail`,
        query: {
            companyId: row.companyId,
        }
    })
}



getList();

function handleSuccess() {
    // 刷新列表和统计数据
    getList()
    EnterprisesCount()
}



async function handleCertificationConfirm(formData) {
    loading.value = true;
    const result = await companyRegistrationAudit({
        ...formData,
        companyId: currentItem.value.companyId
    })
    if (result.code === 0) {
        message.success('认证审核完成')
        getList();
        certificationDialogVisible.value = false
    }
}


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

.topBox {
    width: 100%;
    height: 120px;
    background-color: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    padding: 16px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;
    cursor: pointer;

    &:hover {
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
        transform: translateY(-2px);
    }

    .box-content {
        display: flex;
        flex-direction: column;
        gap: 8px;

        .box-title {
            font-size: 14px;
            color: #606266;
            font-weight: 500;
        }

        .box-number {
            font-size: 32px;
            font-weight: bold;
            color: #303133;
            line-height: 1;
        }
    }

    .box-icon {
        width: 60px;
        height: 60px;
        display: flex;
        align-items: center;
        justify-content: center;
    }
}
</style>
