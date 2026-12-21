<template>
    <hmContainer>

        <SearchVue class="mt-12" ref="searchRef" :fixed-model-version="fixedModelVersion" @search="getList"></SearchVue>
        <a-card class="mt-12" hoverable>
            <div class="flex items-center mb-12">
                <span class="text-14 mr-8">自动赠送授权</span>
                <a-tag :color="autoGrantEnabled ? 'success' : 'default'">{{ autoGrantEnabled ? '已开启' : '已关闭' }}</a-tag>
                <a-button type="link" class="ml-12 p-0" @click="autoGrantDialogVisible = true">
                    <template #icon><SettingOutlined /></template>
                    配置
                </a-button>
            </div>
            <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
                :scroll="{ x: 2000 }" :pagination="tablePagination" @change="handlePageChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + index + 1 }}</template>
                    <template v-else-if="column.key === 'product'">
                        <div class="product-info relative">
                            <div class="product-name flex items-baseline">
                                {{ record.productName }}
                            </div>
                            <div class="product-id"> {{ record.productId || "-" }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'categoryName'">
                        {{ record.categoryName || '-' }}
                    </template>
                    <template v-else-if="column.key === 'productStatus'">
                        <a-tag :color="statusColorMap[record.productStatus]">
                            {{ getStatusText(record.productStatus) }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'productKind'">
                        <a-tag :color="record.productKind === 1 ? 'blue' : 'green'">
                            {{ record.productKind === 1 ? '方案产品' : '整机产品' }}
                        </a-tag>
                    </template>
                    <template v-else-if="column.key === 'developType'">
                        <a-tooltip v-if="record.parentsPcbaId" placement="top">
                            <template #title>
                                <div>方案产品：{{ record.parentsPcbaName || '—' }}</div>
                                <div>方案ID：{{ record.parentsPcbaId || '—' }}</div>
                                <div>方案商：{{ record.parentsPcbaCompanyName || '—' }}</div>
                                <div>方案商ID：{{ record.parentsPcbaCompanyId || '—' }}</div>
                            </template>
                            <a-tag color="blue">基于方案</a-tag>
                        </a-tooltip>
                        <a-tag v-else-if="record.productSourceType === 1" color="success">自研</a-tag>
                        <a-tooltip v-else-if="record.productSourceType === 2" placement="top">
                            <template #title>
                                <div>方案产品：{{ record.sourceProductName || '—' }}</div>
                                <div>方案ID：{{ record.sourceProductId || '—' }}</div>
                                <div>方案商：{{ record.sourceCompanyName || '—' }}</div>
                                <div>方案商ID：{{ record.sourceCompanyId || '—' }}</div>
                            </template>
                            <a-tag color="blue">方案派生</a-tag>
                        </a-tooltip>
                        <a-tag v-else-if="record.productSourceType === 3" color="warning">引用产品</a-tag>
                    </template>
                    <template v-else-if="column.key === 'licensePrice'">
                        {{ record.licensePrice != null ? (record.licensePrice / 100).toFixed(2) : '-' }}
                    </template>
                    <template v-else-if="column.key === 'giftLicense'">
                        <div>测试授权：{{ record.testLicenseCount ?? 0 }}个</div>
                        <div>生产授权：{{ record.freeLicenseCount ?? 0 }}个</div>
                    </template>
                    <template v-else-if="column.key === 'company'">
                        <div class="product-info relative">
                            <div class="enterprise-name">{{ record.companyName }}</div>
                            <div class="product-id"> {{ record.companyId || "-" }}</div>
                        </div>
                    </template>
                    <template v-else-if="column.key === 'createdAt'">
                        {{ record.createdAt ? dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-' }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-space wrap>
                            <a-button v-hasPermi="['product:audit:audit', 'productV4:audit:audit']" v-if="record.productStatus === 3" type="link" size="small" @click="audit(record)">
                                <template #icon><AuditOutlined /></template>
                                审核
                            </a-button>
                            <a-button v-hasPermi="['product:audit:gift', 'productV4:audit:gift']" type="link" size="small" @click="openGiftDrawer(record)">
                                <template #icon><GiftOutlined /></template>
                                赠送授权
                            </a-button>
                            <a-button type="link" size="small" @click="manageProduct(record)">
                                <template #icon><AppstoreOutlined /></template>
                                管理产品
                            </a-button>
                            <a-button v-hasPermi="['product:audit:delete', 'productV4:audit:delete']" type="link" danger size="small" @click="deleteProduct(record)">
                                <template #icon><DeleteOutlined /></template>
                                删除产品
                            </a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>
        <a-modal v-model:open="showAuditModel" title="发布审核" :width="500" :mask="{ closable: false }">
            <a-form :model="auditForm" :rules="auditRules" ref="auditFormRef" :label-col="{ span: 5 }">
                <a-form-item label="发布审核:" name="auditStatus">
                    <a-radio-group v-model:value="auditForm.auditStatus">
                        <a-radio :value="2">通过</a-radio>
                        <a-radio :value="3">驳回</a-radio>
                    </a-radio-group>
                </a-form-item>

                <!-- 审核通过显示license价格 -->
                <a-form-item v-if="auditForm.auditStatus === 2" label="licence价格:" name="licensePrice">
                    <div class="flex items-center">
                        <a-input-number v-model:value="auditForm.licensePrice" placeholder="请输入价格"
                            :min="0" :precision="2" :controls="false" style="width: 200px;" />
                        <span class="ml-8">元/个</span>
                    </div>
                </a-form-item>

                <!-- 审核驳回显示原因输入框 -->
                <a-form-item v-if="auditForm.auditStatus === 3" label="不通过原因" name="auditRemark">
                    <a-textarea v-model:value="auditForm.auditRemark" :rows="4" placeholder="请输入驳回原因"
                        :maxlength="200" show-count />
                </a-form-item>
            </a-form>

            <template #footer>
                <a-space>
                    <a-button @click="showAuditModel = false"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" @click="handleAuditSubmit" :loading="auditLoading"><template #icon><CheckOutlined /></template>确定</a-button>
                </a-space>
            </template>
        </a-modal>
        <GiftLicenseDrawer v-model="giftDrawerVisible" :product="giftProduct" @success="searchRef?.search()" />
        <AutoGrantDialog v-model="autoGrantDialogVisible" :isPresent="autoGrantIsPresent" @success="onAutoGrantSuccess" />
    </hmContainer>
</template>

<script setup>
import SearchVue from './search.vue'
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { getListProductAudits, getProductAudits, productDeleteAPI, getAutoGrantConfig } from '@/api/productManage/product'
import { useRouter } from 'vue-router'
import { SettingOutlined, AuditOutlined, GiftOutlined, AppstoreOutlined, DeleteOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import GiftLicenseDrawer from './giftLicenseDrawer.vue'
import AutoGrantDialog from './autoGrantDialog.vue'
const { message, modal } = App.useApp()
const router = useRouter()
// 物模型版本：1旧版（默认）；2=V4（由「产品审核（新）」路由静态透传）
const { fixedModelVersion = 1 } = defineProps(["fixedModelVersion"])
const isV4 = computed(() => Number(fixedModelVersion) === 2)
const loading = ref(true)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
// pagination 只做纯配置，翻页事件由 a-table 的 @change 触发
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}))

// a-table @change 回调（首参为 pager 对象）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

// 审核相关状态
const showAuditModel = ref(false)
const auditLoading = ref(false)
const auditFormRef = ref(null)
const currentAuditRow = ref({})

// 审核表单数据
const auditForm = ref({
    auditStatus: 2, // 2:通过 3:驳回
    licensePrice: 10,
    auditRemark: ''
})
const searchRef = ref();
const giftDrawerVisible = ref(false)
const giftProduct = ref({})
const autoGrantDialogVisible = ref(false)
const autoGrantEnabled = ref(false)
const autoGrantIsPresent = ref(0)
const lastSearchParams = ref({})

// 产品状态标签颜色（antd preset）
const statusColorMap = {
    1: 'default',
    2: 'default',
    3: 'warning',
    4: 'success',
    5: 'red',
}

// 审核表单验证规则
const auditRules = {
    auditStatus: [
        { required: true, message: '请选择审核结果', trigger: 'change' }
    ],
    licensePrice: [
        { required: true, message: '请输入licence价格', trigger: 'blur' },
    ],
    auditRemark: [
        { required: true, message: '请输入驳回原因', trigger: 'blur' },
        { min: 1, max: 200, message: '驳回原因长度在1到200个字符', trigger: 'blur' }
    ]
}

// 表格列配置
const columns = computed(() => {
    const cols = [
        { key: 'index', title: '序号', width: 60, align: 'center' },
        { key: 'product', title: '产品信息', width: 200 },
        { key: 'categoryName', title: '产品类目', width: 160 },
        { key: 'productKind', title: '产品类型', width: 110, align: 'center' },
        { key: 'productStatus', title: '产品状态', width: 130 },
        { key: 'developType', title: '开发方式', width: 110 },
        { key: 'licensePrice', title: '授权单价', width: 120 },
        { key: 'giftLicense', title: '赠送授权', width: 130 },
        { key: 'availableLicenseCount', title: '采购生产授权', dataIndex: 'availableLicenseCount', width: 100, align: 'center' },
        { key: 'company', title: '所属企业', width: 200 },
        { key: 'createdAt', title: '创建时间', width: 180 },
        { key: 'action', title: '操作', width: 250, fixed: 'right' },
    ]
    return cols
})

// 获取列表数据
const getList = async (params) => {
    if (params) {
        lastSearchParams.value = params
        page.value = 1
    }
    try {
        loading.value = true
        const res = await getListProductAudits({
            page: page.value,
            pageSize: pageSize.value,
            ...lastSearchParams.value,
            modelVersion: isV4.value ? 2 : 1, // 1=原版产品审核；2=V4「产品审核（新）」
        })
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


// 打开审核对话框
const audit = (row) => {
    currentAuditRow.value = row
    // 重置表单
    auditForm.value = {
        auditStatus: 2,
        licensePrice: 10,
        auditRemark: ''
    }
    showAuditModel.value = true
}

// 提交审核
const handleAuditSubmit = async () => {
    if (!auditFormRef.value) return

    try {
        // 验证表单
        await auditFormRef.value.validate()

        auditLoading.value = true

        // 构建提交数据
        const submitData = {
            productId: currentAuditRow.value.productId,
            auditStatus: auditForm.value.auditStatus,
        }

        if (auditForm.value.auditStatus === 2) {
            // 审核通过，提交license价格（元→分）
            submitData.licensePrice = Math.round(parseFloat(auditForm.value.licensePrice) * 100)
        } else if (auditForm.value.auditStatus === 3) {
            // 审核驳回，提交驳回原因
            submitData.auditRemark = auditForm.value.auditRemark
        }
        const result = await getProductAudits(submitData)
        if (result.code === 0) {
            message.success('提交成功')
            showAuditModel.value = false
            searchRef.value.search() // 刷新列表
        }

    } catch (error) {
        console.error('审核提交失败:', error)
        message.error('提交失败')
    } finally {
        auditLoading.value = false
    }
}

// 获取产品状态文本
const getStatusText = (status) => {
    const statusMap = {
        1: '开发中',
        2: '开发中',
        3: '待审核',
        4: '已发布',
        5: '驳回开发中',
    }
    return statusMap[status] || '-'
}

// 管理产品
const manageProduct = (row) => {
    const path = isV4.value ? '/product-v4/audit/detail' : '/product/audit/detail'
    router.push({ path, query: { productId: row.productId } })
}

// 赠送授权
const openGiftDrawer = (row) => {
    giftProduct.value = row
    giftDrawerVisible.value = true
}

// 删除产品
const deleteProduct = async (row) => {
    modal.confirm({
        title: '删除产品',
        content: '确认要删除该产品吗？',
        okText: '删除',
        okButtonProps: { danger: true },
        cancelText: '取消',
        onOk: async () => {
            // 调用删除 API
            const res = await productDeleteAPI(row.productId)
            if (res.code === 0) {
                message.success('删除成功')
                searchRef.value.search()
            }
        },
    })
}

const onAutoGrantSuccess = ({ isPresent }) => {
    autoGrantEnabled.value = isPresent === 1
}

// 初始化加载自动赠送配置
const loadAutoGrantStatus = async () => {
    try {
        const res = await getAutoGrantConfig()
        if (res.code === 0) {
            autoGrantEnabled.value = res.data?.isPresent === 1
            autoGrantIsPresent.value = res.data?.isPresent ?? 0
        }
    } catch {}
}
loadAutoGrantStatus()




</script>

<style lang="scss" scoped>
.product-info {
    display: flex;
    flex-direction: column;
    gap: 4px;

    .product-name {
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
    }

    .enterprise-name {
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        color: #303133;
    }


    .product-id {
        font-size: 12px;
        color: #909399;
    }
}
</style>
