<template>
    <a-card hoverable>
        <a-form :model="form" ref="formRef" layout="inline">
            <a-form-item name="productName">
                <a-space-compact>
                    <a-select v-model:value="form.checkProductName" style="width: 100px;"
                        :options="checkProductNameOptions" />
                    <a-input v-model:value="form.productName" allow-clear
                        :placeholder="form.checkProductName == '2' ? '请选择' : '请输入'" style="width: 250px;" />
                </a-space-compact>
            </a-form-item>

            <a-form-item name="categoryId">
                <a-select v-model:value="form.categoryId" placeholder="请选择产品类目" allow-clear style="width: 250px;"
                    :options="categorySelectOptions" />
            </a-form-item>
            <a-form-item name="productStatus">
                <a-select v-model:value="form.productStatus" allow-clear show-search style="width: 250px;"
                    :options="productStatusOptions" placeholder="请选择产品状态" />
            </a-form-item>
            <a-form-item name="companyId">
                <companySelect v-model="form.companyId"  />
            </a-form-item>
            <a-form-item name="createTime">
                <a-range-picker :placeholder="['创建开始时间', '创建结束时间']" v-model:value="form.createTime" value-format="X" format="YYYY-MM-DD"
                    style="width: 260px;" />
            </a-form-item>

            <a-form-item>
                <a-button type="primary" @click="search">
                    <template #icon>
                        <SearchOutlined />
                    </template>
                    搜索
                </a-button>
                <a-button class="ml-12" @click="reset">
                    <template #icon>
                        <ReloadOutlined />
                    </template>
                    重置
                </a-button>
            </a-form-item>
        </a-form>
    </a-card>
</template>
<script setup>
import companySelect from "@/components/select/companySelect.vue"
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getIotCategoryList } from "@/api/iot/category";
import { v4CategoryTree } from '@/api/thingModelV4';

// 物模型版本：1旧版（默认）；2=V4（由审核列表透传）
const { fixedModelVersion = 1 } = defineProps(["fixedModelVersion"])
const isV4 = computed(() => Number(fixedModelVersion) === 2)

// 审核页面专用的产品状态枚举：仅包含开发中、驳回开发中、待审核
const auditProductStatus = {
    1: "开发中",
    5: "驳回开发中",
    3: "待审核",
    4: "已发布",
}
const emit = defineEmits(["search"])
const formRef = ref(null)

const SEARCH_CACHE_KEY = isV4.value ? "product_v4_audit_search" : "product_audit_search"

const restoreSearchForm = () => {
    try {
        const cached = sessionStorage.getItem(SEARCH_CACHE_KEY)
        if (cached) {
            const parsed = JSON.parse(cached)
            // 类型归一化：a-range-picker 的 value 必须是数组，旧缓存可能存了字符串
            if (!Array.isArray(parsed.createTime)) {
                parsed.createTime = []
            }
            return parsed
        }
    } catch { /* ignore */ }
    return null
}

const form = ref(restoreSearchForm() || {
    productName: "",
    checkProductName: "1",
    productStatus: undefined,
    companyId: "",
    createTime: [],
});

const categoryOptions = ref([])
const categorySelectOptions = computed(() =>
    categoryOptions.value.map(item => ({ label: item.name, value: item.id }))
)
const getCategoryOptions = async () => {
    try {
        if (isV4.value) {
            // V4 类目为树形，平铺为下拉选项
            const res = await v4CategoryTree()
            if (res.code === 0) {
                const flat = []
                const walk = (nodes) => {
                    for (const node of nodes || []) {
                        flat.push({ id: node.id, name: node.name })
                        walk(node.children)
                    }
                }
                walk(res.data?.list || [])
                categoryOptions.value = flat
            }
            return
        }
        const res = await getIotCategoryList()
        if (res.code === 0) {
            categoryOptions.value = res.data || []
        }
    } catch (error) {
        console.error('获取产品类目失败:', error)
    }
}
getCategoryOptions()

const checkProductNameOptions = [
    { label: '产品名称', value: '1' },
    { label: '产品Id', value: '2' },
]

const productStatusOptions = Object.entries(auditProductStatus).map(([key, value]) => ({
    label: value,
    value: parseInt(key),
}))

const search = () => {
    const params = {
        ...form.value
    }
    if (params.checkProductName == "2") {
        params.productId = params.productName
        delete params.productName
    }
    delete params.checkProductName
    for (const key in params) {
        const element = params[key];
        if (!element) delete params[key]
    }
    if (params.createTime && params.createTime.length > 0) {
        params.startTime = parseInt(`${params.createTime[0]}`)
        params.endTime = parseInt(`${params.createTime[1]}`)
        delete params.createTime
    }
    emit("search", params)
    // 保存搜索条件到 sessionStorage
    sessionStorage.setItem(SEARCH_CACHE_KEY, JSON.stringify(form.value))
}
defineExpose({
    search
})
search();
const reset = () => {
    sessionStorage.removeItem(SEARCH_CACHE_KEY)
    form.value = {
        productName: "",
        checkProductName: "1",
        productStatus: undefined,
        companyId: "",
        createTime: [],
    }
    search()
}
</script>

<style lang="scss" scoped></style>
