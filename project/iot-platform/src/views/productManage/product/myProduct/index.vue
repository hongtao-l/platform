<template>
    <SearchVue class="mt-12" v-model:form="searchForm" :fixed-model-version="props.fixedModelVersion" @search="handleSearch"></SearchVue>
    <a-card class="mt-12" hoverable>
        <a-alert type="info" :closable="false" class="mb-16">
            <template #description>
                <div>
                    <a-tag color="blue">引用产品</a-tag>
                    来自设备调拨，仅可查看物模型配置（只读），操作列为空，不可编辑、发布和删除。
                </div>
                <div class="mt-8">
                    <a-tag color="blue">方案派生</a-tag>
                    你的产品基于合作方案产品开发，你可修改产品物模型，并获取方案产品固件，对设备进行 OTA 升级。
                </div>
            </template>
        </a-alert>
        <a-button class="mb-12" type="primary" @click="showCreateDrawer = true">
            <template #icon><PlusOutlined /></template>
            创建产品
        </a-button>

        <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
            :scroll="{ x: 2100 }" :pagination="tablePagination" @change="handlePageChange">
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + index + 1 }}</template>
                <template v-else-if="column.key === 'product'">
                    <div class="product-info relative">
                        <div class="product-name flex items-baseline" @click="toDetail(record)">
                            {{ record.productName }}
                            <a-button v-if="record.productSourceType !== 3" type="link" size="small"
                                class="ml-4 mb-4 p-0" @click.stop="editProduct(record)">
                                <template #icon><EditOutlined /></template>
                            </a-button>
                        </div>
                        <div class="product-id">{{ record.productId || "-" }}</div>
                    </div>
                </template>
                <template v-else-if="column.key === 'developType'">
                    <a-tooltip v-if="record.productSourceType === 2 && record.parentsPcbaId" placement="top">
                        <template #title>
                            <div>方案产品：{{ record.parentsPcbaName || '—' }}</div>
                            <div>方案ID：{{ record.parentsPcbaId || '—' }}</div>
                            <div>方案商：{{ record.parentsPcbaCompanyName || '—' }}</div>
                            <div>方案商ID：{{ record.parentsPcbaCompanyId || '—' }}</div>
                        </template>
                        <a-tag color="blue">方案派生</a-tag>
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
                <template v-else-if="column.key === 'productStatus'">
                    <div class="flex items-center">
                        {{ getProductStatus(record) }}
                        <a-tooltip placement="top" v-if="record.productStatus == 5">
                            <template #title>
                                平台驳回原因:{{ record.auditRemark }}<br />
                            </template>
                            <InfoCircleOutlined class="ml-2" />
                        </a-tooltip>
                    </div>
                </template>
                <template v-else-if="column.key === 'licensePrice'">
                    {{ (record.licensePrice / 100).toFixed(2) }}
                </template>
                <template v-else-if="column.key === 'giftLicense'">
                    <div>测试：{{ record.testLicenseCount ?? 0 }}个</div>
                    <div>生产：{{ record.freeLicenseCount ?? 0 }}个</div>
                </template>
                <template v-else-if="column.key === 'productLicense'">
                    {{ record.availableLicenseCount }}
                </template>
                <template v-else-if="column.key === 'company'">
                    <div class="product-info relative">
                        <div class="product-name flex items-baseline" style="color:#333;">
                            {{ record.companyName }}
                        </div>
                        <div class="product-id">{{ record.companyId || "-" }}</div>
                    </div>
                </template>
                <template v-else-if="column.key === 'createdAt'">
                    {{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}
                </template>
                <template v-else-if="column.key === 'updatedAt'">
                    {{ dayjs.unix(record.updatedAt).format('YYYY-MM-DD HH:mm:ss') }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <template v-if="record.productSourceType === 3">
                        <span class="text-gray-400">—</span>
                    </template>
                    <a-space v-else wrap>
                        <a-button v-if="[1, 5].includes(record.productStatus)" type="link" size="small"
                            @click="continueDevelop(record)">
                            <template #icon><RocketOutlined /></template>
                            继续开发
                        </a-button>
                        <a-button v-if="[1, 5].includes(record.productStatus)" color="green" variant="link" size="small"
                            @click="releaseProduct(record.productId)">
                            <template #icon><SendOutlined /></template>
                            发布产品
                        </a-button>
                        <a-button v-if="record.productStatus == 4 && appStore.isCompany" type="link" size="small"
                            @click="buyProductAuth(record)">
                            <template #icon><ShoppingCartOutlined /></template>
                            购买授权
                        </a-button>
                        <a-button type="link" size="small" v-if="record.productStatus == 3"
                            @click="chckCopyProduct(record)">
                            <template #icon><CopyOutlined /></template>
                            复制产品
                        </a-button>
                        <a-button type="link" size="small" v-if="record.productStatus == 4"
                            @click="toAppConfig(record)">
                            <template #icon><AppstoreOutlined /></template>
                            App配置
                        </a-button>
                        <a-button type="link" size="small" @click="addFirmware(record)">
                            <template #icon><template v-if="record.productSourceType === 2"><EyeOutlined /></template><template v-else><PlusOutlined /></template></template>
                            {{ record.productSourceType === 2 ? '查看固件' : '添加固件' }}
                        </a-button>

                        <a-dropdown v-if="[1, 4, 5].includes(record.productStatus)" :trigger="['click']"
                            :menu="{ items: getMoreMenuItems(record), onClick: ({ key }) => handleCommand(key, record) }">
                            <a-button type="link" size="small">
                                更多操作<DownOutlined />
                            </a-button>
                            <template #labelRender="item">
                                <template v-if="item?.key === 'delete'">
                                    <a-tooltip v-if="item?.disabled" title="该产品已被其他企业选用为方案产品，不可删除">
                                        <span>删除产品</span>
                                    </a-tooltip>
                                    <span v-else>删除产品</span>
                                </template>
                            </template>
                        </a-dropdown>
                    </a-space>
                </template>
            </template>
            <template #headerCell="{ column }">
                <a-tooltip v-if="column.key === 'giftLicense'" placement="top" title="平台赠送用于研发测试阶段的授权数">
                    <div class="flex items-center">赠送授权数量<InfoCircleOutlined class="ml-2" /></div>
                </a-tooltip>
                <a-tooltip v-else-if="column.key === 'productLicense'" placement="top"
                    title="用于生产烧录的授权，不包含免费授权数，需要充值购买">
                    <div class="flex items-center">生产授权数量<InfoCircleOutlined class="ml-2" /></div>
                </a-tooltip>
                <template v-else>{{ column.title }}</template>
            </template>
        </a-table>
    </a-card>
    <create-product :product-kind="2" :fixed-model-version="props.fixedModelVersion" v-model:show="showCreateDrawer"
      @success="getList()" />

    <create-product :product-kind="2" :product="currentRow" :fixed-model-version="props.fixedModelVersion"
      v-model:show="showEdit" @success="getList()" />

    <copy-product v-model:show="showCopyDrawer" :product="currentRow" :fixed-model-version="props.fixedModelVersion" @success="getList()" />

    <BuyAuthDialog v-model:show="showBuyAuthDialog" :product="currentRow" @success="getList()" />
</template>

<script setup>
import { PlusOutlined, EditOutlined, RocketOutlined, SendOutlined, ShoppingCartOutlined, CopyOutlined, AppstoreOutlined, EyeOutlined, DownOutlined, InfoCircleOutlined } from "@antdv-next/icons"
import SearchVue from './search.vue'
import dayjs from 'dayjs'
import { getProductList } from '@/api/productManage/product'
import { handleDelete, productStatus, releaseProduct } from '../enmu.js'
import { useRouter, useRoute, onBeforeRouteLeave } from 'vue-router'
import { Modal, message } from 'antdv-next'
import { v4DeleteProduct } from '@/api/productManageV4'
import createProduct from '../create/index.vue'
import copyProduct from '../copy/index.vue'
import BuyAuthDialog from './BuyAuthDialog.vue'
import { useAppStore } from "@/stores/app.js"

// 物模型版本：1旧版（默认）；2=V4（由「整机产品（新）」页面固定透传）
const props = defineProps({
    fixedModelVersion: { type: [Number, String], default: 1 },
})
const isV4 = computed(() => Number(props.fixedModelVersion) === 2)

const showEdit = ref(false)
const currentRow = ref()
const showCopyDrawer = ref(false)
const showCreateDrawer = ref(false)
const showBuyAuthDialog = ref(false)
const router = useRouter()
const route = useRoute()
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

// 搜索表单数据（与 search.vue 双向绑定）
const SEARCH_CACHE_KEY = isV4.value ? "product_v4_list_search" : "product_list_search"

// 从 sessionStorage 恢复搜索条件
const restoreSearchForm = () => {
    try {
        const cached = sessionStorage.getItem(SEARCH_CACHE_KEY)
        if (cached) {
            const parsed = JSON.parse(cached)
            // 类型归一化：a-cascader/a-range-picker 的 value 必须是数组，旧缓存可能存了字符串
            if (!Array.isArray(parsed.productSourceType)) {
                parsed.productSourceType = []
            }
            if (!Array.isArray(parsed.createTime)) {
                parsed.createTime = []
            }
            // 处理 createTime 日期范围（毫秒数 → 秒字符串，a-range-picker value-format="X" 需要）
            if (parsed.createTime && Array.isArray(parsed.createTime)) {
                parsed.createTime = parsed.createTime.map(t => t ? `${Math.floor(t / 1000)}` : '')
            }
            return parsed
        }
    } catch { /* ignore */ }
    return null
}

const defaultSearchForm = () => ({
    productName: "",
    checkProductName: "1",
    productStatus: undefined,
    categoryId: "",
    createTime: [],
    companyId: undefined,
    productSourceType: [],
    refCompanyId: "",
})

const searchForm = ref(restoreSearchForm() || defaultSearchForm())

// 处理路由参数
if (route.query.productId) {
    searchForm.value.productName = route.query.productId
    searchForm.value.checkProductName = "2"
}

// 离开页面时保存搜索条件到 sessionStorage
window.addEventListener("beforeunload", () => {
    const toSave = { ...searchForm.value }
    // createTime 是秒字符串数组，存为毫秒数
    if (toSave.createTime && Array.isArray(toSave.createTime)) {
        toSave.createTime = toSave.createTime.map(t => t ? Number(t) * 1000 : null)
    }
    sessionStorage.setItem(SEARCH_CACHE_KEY, JSON.stringify(toSave))
})

// 路由跳转时也保存（router.push 不会触发 beforeunload）
onBeforeRouteLeave((_to, _from) => {
    const toSave = { ...searchForm.value }
    if (toSave.createTime && Array.isArray(toSave.createTime)) {
        toSave.createTime = toSave.createTime.map(t => t ? Number(t) * 1000 : null)
    }
    sessionStorage.setItem(SEARCH_CACHE_KEY, JSON.stringify(toSave))
})

// 构建请求参数
const buildSearchParams = () => {
    const params = { ...searchForm.value }

    // 处理产品名称/ID 切换
    if (params.checkProductName == "2") {
        params.productId = params.productName
        delete params.productName
    }
    delete params.checkProductName

    // 移除空值
    for (const key in params) {
        if (!params[key] || (Array.isArray(params[key]) && params[key].length === 0)) delete params[key]
    }

    // 处理时间范围
    if (params.createTime && params.createTime.length > 0) {
        params.startTime = parseInt(`${params.createTime[0]}`)
        params.endTime = parseInt(`${params.createTime[1]}`)
        delete params.createTime
    }

    // 处理产品状态
    if (searchForm.value.productStatus) {
        params.productStatus = parseInt(`${searchForm.value.productStatus}`)
    }

    // 处理开发方式
    if (searchForm.value.productSourceType?.length > 0) {
        params.productSourceType = [searchForm.value.productSourceType[0]]
    }
    if (searchForm.value.refCompanyId) {
        params.refCompanyId = searchForm.value.refCompanyId
    }

    return params
}
function editProduct(row) {
    currentRow.value = row;
    showEdit.value = true
}
const appStore = useAppStore()

// 表格列配置
const columns = computed(() => {
    const cols = [
        { key: 'index', title: '序号', width: 80, align: 'center' },
        { key: 'product', title: '产品信息', width: 195 },
        { key: 'categoryName', title: '产品类目', dataIndex: 'categoryName', width: 110 },
        { key: 'developType', title: '开发方式', width: 90 },
        { key: 'productStatus', title: '产品状态', width: 120 },
        { key: 'licensePrice', title: '授权单价（元/个）', width: 150 },
        { key: 'giftLicense', title: '赠送授权数量', width: 140 },
        { key: 'productLicense', title: '生产授权数量', width: 140 },
        { key: 'updatedBy', title: '操作人', dataIndex: 'updatedBy', width: 120 },
        { key: 'createdAt', title: '创建时间', width: 200 },
        { key: 'updatedAt', title: '更新时间', width: 200 },
    ]
    if (appStore.isPlatform) {
        cols.splice(8, 0, { key: 'company', title: '所属企业', width: 200 })
    }
    cols.push({ key: 'action', title: '操作', width: 360, fixed: 'right' })
    return cols
})

// 更多操作下拉菜单
const getMoreMenuItems = (row) => [
    { key: 'copy', label: '复制产品' },
    { key: 'delete', label: '删除产品', danger: true, disabled: row.isAdopted },
]

// 搜索后必须回到第 1 页：否则会带着旧页码请求，筛选后结果不足该页时列表空白
const handleSearch = () => {
    page.value = 1
    getList()
}
// 获取列表数据
const getList = async () => {
    try {
        loading.value = true
        const searchParams = buildSearchParams()
        const res = await getProductList({
            page: page.value,
            pageSize: pageSize.value,
            ...searchParams,
            modelVersion: Number(props.fixedModelVersion), // 1=原版产品；2=整机产品（新）
            productKind: 2, // 整机开发仅查询整机产品；方案产品在「方案开发」页
            companyId: searchParams.companyId ? searchParams.companyId : appStore.companyId,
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
function chckCopyProduct(row) {
    currentRow.value = row
    showCopyDrawer.value = true
}
function addFirmware(row) {
    router.push(`/firmware/version?productId=${row.productId}`)
}
function toAppConfig(row) {
    if (isV4.value) {
        router.push(`/product-v4/develop?productId=${row.productId}&step=2`)
        return
    }
    router.push(`/product/app?productId=${row.productId}`)
}

const continueDevelop = (row) => {
    const path = isV4.value ? '/product-v4/develop' : '/product/develop'
    router.push(`${path}?productId=${row.productId}`)
}

// 打开购买授权对话框
function buyProductAuth(row) {
    currentRow.value = row
    showBuyAuthDialog.value = true
}

const getProductStatus = (row) => row && productStatus[row.productStatus] || "-"


async function handleCommand(command, row) {
    currentRow.value = row
    if (command === 'delete' && row.isAdopted) {
        return
    }
    const kv = {
        copy: () => {
            chckCopyProduct(currentRow.value)
        },
        async delete() {
            if (isV4.value) {
                Modal.confirm({
                    title: '删除产品',
                    content: `确定删除【${currentRow.value.productName}】吗？其物模型、APP 配置与平台服务配置将一并清空，且不可恢复。`,
                    okText: '删除',
                    okButtonProps: { danger: true },
                    async onOk() {
                        const res = await v4DeleteProduct({ productId: currentRow.value.productId })
                        if (res?.code !== 0) return
                        message.success('删除成功')
                        getList()
                    },
                })
                return
            }
            const deleted = await handleDelete(currentRow.value)
            if (deleted) getList()
        }
    }
    kv[command]()
}

function toDetail(row) {
    if (isV4.value) {
        router.push({ path: '/product-v4/develop', query: { productId: row.productId } })
        return
    }
    router.push({
        path: "/product/info",
        query: {
            productId: row.productId,
            type: row.type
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
        cursor: pointer;
        color: #303133;
    }

    .product-id {
        font-size: 12px;
        color: #909399;
    }
}
</style>
