<template>
    <HmContainer>
        <a-alert title="企业提交产品加入生态申请，审批通过后，所有企业都可使用生态产品二次开发产品（继承产品开发）" type="info" show-icon />
        <Top class="mt-12" />
        <SearchVue class="mt-12" @search="handleSearch"></SearchVue>
        <a-card variant="borderless" class="mt-12">
            <a-spin :spinning="loading">
                <a-table :data-source="tableData" :columns="columns" style="width: 100%" bordered size="middle"
                    :row-key="(record) => record.productId" :pagination="tablePagination" @change="handleTableChange">
                    <template #bodyCell="{ column, record, index }">
                        <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + index + 1 }}</template>
                        <template v-else-if="column.key === 'productInfo'">
                            <div class="product-info">
                                <div class="product-name" @click="toDetail(record)">{{ record.productName }}</div>
                                <div class="product-id"> {{ record.productId || "-" }}</div>
                            </div>
                        </template>
                        <template v-else-if="column.key === 'enterprise'">
                            <div class="product-info">
                                <div class="enterprise-name">{{ record.enterpriseName }}</div>
                                <div class="product-id">企业Id: {{ record.companyId || "-" }}</div>
                            </div>
                        </template>
                        <template v-else-if="column.key === 'status'">
                            <a-tag :color="getAuditStatus(record).color">{{ getAuditStatus(record).value }}</a-tag>
                        </template>
                        <template v-else-if="column.key === 'action'">
                            <a-button type="link" v-if="record.auditStatus === 1" @click="apply(record)"><template #icon><AuditOutlined /></template>审核</a-button>
                        </template>
                    </template>
                </a-table>
            </a-spin>
        </a-card>
        <audit v-model="showAudit" @success="getList()" :row="currentRow" />
    </HmContainer>
</template>

<script setup>
import { AuditOutlined } from '@antdv-next/icons'

import audit from "./audit.vue"
import SearchVue from './search.vue'
import { ref, computed } from 'vue'
import Top from './top.vue'
import HmContainer from '@/layouts/hmContainer.vue'
import {  getEcoProductList } from '@/api/productManage/ecology'
import { useRouter } from "vue-router"
const showAudit = ref(false);
const loading = ref(true)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const currentRow = ref(null)
const router = useRouter();
const tableData = ref([])
// a-table 内置分页（纯配置，翻页事件统一由表格 @change 触发）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共 ${t} 条记录`,
}))
const columns = [
    { key: 'index', title: '序号', width: 60, align: 'center' },
    { key: 'productInfo', title: '产品信息' },
    { key: 'enterprise', title: '申请企业' },
    { key: 'status', title: '状态' },
    { key: 'applyRemark', title: '申请备注', dataIndex: 'applyRemark' },
    { key: 'createTime', title: '申请时间', dataIndex: 'createTime' },
    { key: 'auditTime', title: '审核时间', dataIndex: 'auditTime' },
    { key: 'action', title: '操作', width: 100, fixed: 'right' },
]
const getAuditStatus = (row) => {
    const kv = {
        1: '待审核',
        2: '审核通过',
        3: '审核驳回'
    }
    const colorKv = {
        1: 'info',
        2: 'success',
        3: 'danger'
    }
    return { value: kv[row.auditStatus] || "-", color: colorKv[row.auditStatus] || 'info' }
}
// 搜索后必须回到第 1 页：否则会带着旧页码请求，筛选后结果不足该页时列表空白
const handleSearch = (params) => {
    page.value = 1
    getList(params)
}
// 获取列表数据
const getList = async (params = {}) => {
    try {
        loading.value = true
        // TODO: 替换为实际的接口调用
        const res = await getEcoProductList({
            page: page.value,
            pageSize: pageSize.value,
            ...params
            // 其他查询参数
        })
        if (res.code === 0) {
            tableData.value = res.rows
            total.value = res.total
        }
    } catch (error) {
        console.error('获取列表失败:', error)
    } finally {
        loading.value = false
    }
}

function handleTableChange(pagination) {
    page.value = pagination.current
    pageSize.value = pagination.pageSize
    getList()
}



getList();

function apply(row) {
    currentRow.value = row
    showAudit.value = true
}


function toDetail(row) {
    router.push({
        path: "/product/info",
        query: {
            id: row.productId
        }
    })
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
        color: #1890ff;
        cursor: pointer;
    }
    .enterprise-name {
        font-size: 14px;
        font-weight: 500;
    }
    

    .product-id {
        font-size: 12px;
        color: #909399;
    }
}
</style>
