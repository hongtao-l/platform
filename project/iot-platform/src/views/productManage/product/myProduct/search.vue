<template>
    <a-card hoverable>
        <a-form :model="form" ref="formRef" layout="inline">
            <a-form-item name="productName">
                <a-space-compact>
                    <a-select v-model:value="form.checkProductName" style="width: 100px;" :options="checkProductNameOptions" />
                    <a-input v-model:value="form.productName" allow-clear
                        :placeholder="form.checkProductName == '2' ? '请选择' : '请输入'" style="width: 250px;" />
                </a-space-compact>
            </a-form-item>
            <a-form-item name="productStatus">
                <a-select v-model:value="form.productStatus" placeholder="请选择产品状态" style="width: 250px;" allow-clear show-search
                    :options="productStatusOptions" />
            </a-form-item>
            <a-form-item name="productSourceType">
                <a-cascader v-model:value="form.productSourceType" :options="productSourceOptions"
                    placeholder="开发方式" allow-clear style="width: 250px;" @change="onProductSourceChange" />
            </a-form-item>
            <a-form-item name="categoryId">
                <a-select v-model:value="form.categoryId" placeholder="请选择产品类目" allow-clear style="width: 250px;"
                    :options="categorySelectOptions" />
            </a-form-item>
            <a-form-item name="createTime">
                <a-range-picker :placeholder="['创建开始时间', '创建结束时间']" v-model:value="form.createTime" value-format="X" format="YYYY-MM-DD" style="width: 360px;" />
            </a-form-item>

            <a-form-item>
                <a-button type="primary" @click="search">
                    <template #icon><SearchOutlined /></template>
                    搜索
                </a-button>
                <a-button class="ml-12" @click="reset">
                    <template #icon><ReloadOutlined /></template>
                    重置
                </a-button>
            </a-form-item>
        </a-form>
    </a-card>
</template>
<script setup>
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { productStatus } from '../enmu.js'
import { getIotCategoryList } from "@/api/iot/category"
import { v4CategoryTree } from '@/api/thingModelV4'
import { getRefProductCompaniesAPI } from '@/api/productManage/product.js'
const emit = defineEmits(["search"])

const { fixedModelVersion = 1 } = defineProps(["fixedModelVersion"])
const isV4 = computed(() => Number(fixedModelVersion) === 2)

// 使用 defineModel 双向绑定表单数据
const form = defineModel('form', {
    type: Object,
    required: true
})

const formRef = ref(null)

const checkProductNameOptions = [
    { label: '产品名称', value: '1' },
    { label: '产品Id', value: '2' },
]

const productStatusOptions = Object.entries(productStatus).map(([key, value]) => ({
    label: value,
    value: parseInt(key),
}))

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

// 开发方式级联选项
const refCompanyOptions = ref([])
const productSourceOptions = ref([
  { label: '自研', value: 1 },
  { label: '方案派生', value: 2, children: [] },
  { label: '引用产品', value: 3, children: refCompanyOptions },
])

async function loadRefCompanies() {
  try {
    const res = await getRefProductCompaniesAPI()
    if (res.code === 0) {
      refCompanyOptions.value = (res.data?.list || []).map(c => ({
        label: `${c.companyName}（${c.companyId}）`,
        value: c.companyId,
      }))
    }
  } catch (e) { /* 静默失败 */ }
}
loadRefCompanies()

function onProductSourceChange(val) {
  if (val && val.length === 2) {
    form.value.refCompanyId = val[1]
  } else {
    form.value.refCompanyId = ''
  }
}

const search = () => {
    emit("search")
}

const reset = () => {
    // 清除缓存并重置为默认值（不能用 resetFields，因为 sessionStorage 恢复的值成了"初始值"）
    sessionStorage.removeItem("product_list_search")
    form.value = {
        productName: "",
        checkProductName: "1",
        productStatus: undefined,
        categoryId: "",
        createTime: [],
        companyId: undefined,
        productSourceType: [],
        refCompanyId: "",
    }
    search()
}

// 组件挂载后自动搜索
onMounted(() => {
    search()
})
</script>

<style lang="scss" scoped></style>
