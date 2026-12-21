<template>
    <a-drawer v-model:open="drawerVisible" :title="formName" :size="600" :mask="{ closable: false }"
        destroy-on-hidden class="product-form-drawer">
        <a-form ref="formRef" :model="form" :rules="rules" layout="horizontal" class="product-form"
            :label-col="{ flex: '120px' }" label-align="right" :disabled="submitting">
            <a-form-item label="产品归属企业" name="companyId" v-if="app.isPlatform">
                <companySelect v-model="form.companyId" :disabled="fieldDisabled" @change="loadPcbaOptions" />
            </a-form-item>
            <a-form-item v-if="Number(productKind) === 2 && !isV4" label="开发方式" name="developMode">
                <a-radio-group v-model:value="form.developMode" :disabled="isEdit">
                    <a-radio value="self">自研开发</a-radio>
                    <a-radio value="scheme">基于方案</a-radio>
                </a-radio-group>
            </a-form-item>
            <a-form-item v-if="Number(productKind) === 2 && !isV4 && form.developMode === 'scheme'" label="方案产品" name="parentsPcbaId">
                <a-select v-model:value="form.parentsPcbaId" :options="pcbaOptions" show-search allow-clear
                    :filter-option="filterPcba" :field-names="{ label: 'productName', value: 'productId' }"
                    placeholder="请选择本企业创建的方案产品" :disabled="isEdit" />
            </a-form-item>
            <a-form-item label="产品类目" name="categoryId">
                <!-- 级联下拉：父级只作下钻路径、不可选中（不传 change-on-select 的原生行为），必须选到叶子节点 -->
                <!-- ⚠️ 切勿给父节点加 disabled：@v-c/cascader 的 triggerOpenPath() 对 disabled 选项直接 return，父节点将无法展开 -->
                <a-cascader v-model:value="categoryPath" :options="categoryCascaderOptions"
                    :field-names="{ label: 'name', value: 'id', children: 'children' }"
                    placeholder="请选择产品类目（需选到最末级）" allow-clear style="width: 100%"
                    :disabled="fieldDisabled || solutionLocked" />
            </a-form-item>

            <a-form-item label="产品名称" name="productName">
                <a-input v-model:value="form.productName" show-count :maxlength="40" placeholder="请输入产品名称" />
            </a-form-item>

            <a-form-item label="产品型号" name="productModel">
                <a-input v-model:value="form.productModel" show-count :maxlength="40" placeholder="请输入产品型号"
                    :disabled="fieldDisabled || solutionLocked" />
            </a-form-item>
            <a-form-item label="产品图">
                <template #label>
                    <a-tooltip title="App展示的设备图，不配置则不展示" placement="topLeft">
                        <div class="flex items-center">
                            产品图<ExclamationCircleOutlined class="ml-4" :style="{ fontSize: '18px' }" />
                        </div>
                    </a-tooltip>
                </template>
                <uploadDragOnceFile v-model="form.picture" accept="png,jpg,jpeg" label="点击或拖拽产品图上传"
                    hint="最多可上传1个文件" :splicing-domain="true" :disabled="fieldDisabled || solutionLocked" />
            </a-form-item>

            <a-form-item label="产品描述" name="productDescr">
                <a-textarea v-model:value="form.productDescr" show-count :maxlength="200" :rows="4"
                    placeholder="请输入产品描述" :disabled="fieldDisabled || solutionLocked" />
            </a-form-item>

        </a-form>
        <template #footer>
            <a-space v-if="!isEdit" class="flex justify-end">
                <a-button @click="saveProduct" :loading="submitting"><template #icon><SaveOutlined /></template>保存产品</a-button>
                <a-button type="primary" @click="saveAndNext" :loading="submitting"><template #icon><SaveOutlined /></template>保存并开发</a-button>
            </a-space>
            <a-space v-else class="flex justify-end">
                <a-button :loading="submitting" @click="drawerVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="saveProduct" :loading="submitting"><template #icon><SaveOutlined /></template>保存产品</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, reactive, onMounted, watch, computed, watchEffect } from 'vue'
import { App } from 'antdv-next'
import { ExclamationCircleOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import uploadDragOnceFile from "@/components/upload/uploadDragOnceFile.vue"
import companySelect from "@/components/select/companySelect.vue"
import { getIotCategoryTree } from '@/api/iot/category'
import { v4CategoryTree } from '@/api/thingModelV4'
import { buildCascaderOptions, buildIdPathMap, isLeafCategory } from './categoryTree'
import { useAppStore } from '@/stores/app'
import { addProduct, updateProduct, getProductOptions } from '@/api/productManage/product'
import { disableUserInputSpace } from '@/utils'
import { useRouter } from 'vue-router'

const { message } = App.useApp()

const drawerVisible = defineModel("show")
const { product = {}, fixedModelVersion = 1, productKind = 2 } = defineProps(["product", "fixedModelVersion", "productKind"])
// 物模型版本：1旧版 2V4（由列表页固定透传，页面内不再切换）
const isV4 = computed(() => Number(fixedModelVersion) === 2)
const formName = computed(() => product.productId ? '编辑产品' : '创建产品')
// 是否编辑模式且非开发中状态 → 锁定大部分字段
const isEdit = computed(() => !!product.productId)
const isDeveloping = computed(() => [1, 5].includes(product.productStatus))
// 非开发中的编辑模式下，除产品图和描述外的字段都禁用
const fieldDisabled = computed(() => isEdit.value && !isDeveloping.value)
// 表单引用
const formRef = ref(null)
const submitting = ref(false)

// 获取当前应用状态
const app = useAppStore()

// 表单数据
const form = reactive({
    companyId: app.isCompany ? app.companyId : "", // 从store中获取企业ID
    developMode: 'self',
    parentsPcbaId: '',
    categoryId: '',
    productName: '',
    productModel: '',
    picture: '',
    productDescr: '',
    channelCount: 0,
})
// 基于方案创建整机：选好方案后，类目/型号/产品图/描述以方案产品为准并锁定
const solutionLocked = computed(() => !isV4.value && !isEdit.value && Number(productKind) === 2
    && form.developMode === 'scheme' && !!form.parentsPcbaId)
const router = useRouter();

// 表单验证规则
const rules = reactive({
    companyId: [
        { required: true, message: '产品归属企业不能为空', trigger: 'change' }
    ],
    categoryId: [
        { required: true, message: '请选择产品类目', trigger: 'change' },
        {
            // 兜底：级联里父节点已置灰，这里再挡一次「存量产品挂在已变成父节点的类目上」
            validator: () => {
                if (!form.categoryId) return Promise.resolve()
                if (!isLeafCategory(activeCategoryTree.value, form.categoryId)) {
                    return Promise.reject('产品类目必须选择子节点（最末级类目）')
                }
                return Promise.resolve()
            },
            trigger: 'change',
        },
    ],
    parentsPcbaId: [
        { required: false, message: '请选择方案产品', trigger: 'change' },
    ],
    productName: [
        { required: true, message: '请输入产品名称', trigger: 'blur' },
    ],

})


// 产品类目树（旧版）/ V4 类目树
const categoryTree = ref([])
const v4CategoryTreeData = ref([])
// 当前版本使用的类目树
const activeCategoryTree = computed(() => (isV4.value ? v4CategoryTreeData.value : categoryTree.value))
// 级联选项：非叶子节点只作下钻路径（刻意不置 disabled，见 categoryTree.js 文件头）
const categoryCascaderOptions = computed(() => buildCascaderOptions(activeCategoryTree.value))
// id → 从根到该节点的路径，编辑时用于回显级联路径
const categoryIdPathMap = computed(() => buildIdPathMap(activeCategoryTree.value))
// a-cascader 的 v-model 是「路径数组」，表单提交用的 categoryId 是路径末位（叶子 id）
const categoryPath = computed({
    get: () => categoryIdPathMap.value.get(form.categoryId) || [],
    set: (val) => {
        form.categoryId = Array.isArray(val) && val.length ? val[val.length - 1] : ''
    },
})
const emit = defineEmits(["success"])
// 获取产品类目数据（旧版树 + V4 树）
const getCategoryOptions = async () => {
    try {
        const res = await getIotCategoryTree()
        if (res.code === 0) {
            categoryTree.value = res.data || []
        }
    } catch (error) {
        console.error('获取产品类目失败:', error)
    }
    try {
        const res = await v4CategoryTree()
        if (res.code === 0) {
            v4CategoryTreeData.value = res.data?.list || []
        }
    } catch (error) {
        console.error('获取V4产品类目失败:', error)
    }
}
const pcbaOptions = ref([])
function filterPcba(input, option) {
    return String(option.productName || '').toLowerCase().includes(String(input).toLowerCase()) ||
        String(option.productId || '').toLowerCase().includes(String(input).toLowerCase())
}
async function loadPcbaOptions() {
    if (Number(productKind) !== 2 || isV4.value) return
    // 平台管理员必须先选择产品归属企业，才查询该企业的方案产品
    if (app.isPlatform && !form.companyId) {
        pcbaOptions.value = []
        return
    }
    const res = await getProductOptions({ productKind: 1, companyId: form.companyId })
    if (res?.code === 0) pcbaOptions.value = (res.data || []).map((p) => ({ ...p, label: p.productName, value: p.productId }))
}

// 选择方案产品后，用方案产品的基础信息回填整机表单（创建者只需填写产品名称）
watch([() => form.developMode, () => form.parentsPcbaId], () => {
    if (!solutionLocked.value) return
    const option = pcbaOptions.value.find((p) => p.productId === form.parentsPcbaId)
    if (!option) return
    form.categoryId = option.categoryId || ''
    form.productModel = option.productModel || ''
    form.picture = typeof option.picture === 'string' ? option.picture : ''
    form.productDescr = option.productDescr || ''
})
watch(() => drawerVisible.value, (show) => {
    if (product.productId) {
        form.companyId = product.companyId
        form.enterpriseName = product.enterpriseName
        form.categoryId = isV4.value ? (product.modelCategoryId || '') : product.categoryId
        form.productName = product.productName
        form.productModel = product.productModel
        form.defaultProductId = product.defaultProductId
        form.channelCount = product.channelCount
        form.picture = typeof product.picture === "string" ? product.picture : ''
        form.productDescr = product.productDescr;
        form.developMode = isV4.value ? 'self' : (product.parentsPcbaId ? 'scheme' : 'self')
        form.parentsPcbaId = isV4.value ? '' : (product.parentsPcbaId || '')
    }
    if (show) loadPcbaOptions()
    if (!show) {
        resetForm()
    }
});


watchEffect(() => {
    form.productName = disableUserInputSpace(form.productName)
    form.productModel = disableUserInputSpace(form.productModel)
    form.productDescr = disableUserInputSpace(form.productDescr)
})


getCategoryOptions()

// 提交表单
const submitForm = async (andNext = false) => {
    if (!formRef.value) return
    await formRef.value.validate();
    const msg1 = product.productId ? '产品更新' : '产品创建'
    try {
        submitting.value = true
        let res;

        // 准备提交数据
        let picture = form.picture;
        if (!picture || picture.length <= 0) picture = ""
        if (product.productId) {
            const submitData = {
                productDescr: form.productDescr || '',
                productId: product.productId,
                companyId: form.companyId,
                categoryId: isV4.value ? 0 : form.categoryId,
                modelCategoryId: isV4.value ? form.categoryId : 0,
                productName: form.productName,
                productModel: form.productModel || '',
                channelCount: form.channelCount,
                picture,
            }
            res = await updateProduct(submitData)
        } else {
            const submitData = {
                companyId: form.companyId,
                modelVersion: isV4.value ? 2 : 1,
                categoryId: isV4.value ? 0 : form.categoryId,
                modelCategoryId: isV4.value ? form.categoryId : 0,
                productName: form.productName,
                productModel: form.productModel || '',
                defaultProductId: form.defaultProductId,
                channelCount: form.channelCount,
                picture,
                productDescr: form.productDescr || '',
                productKind,
                parentsPcbaId: Number(productKind) === 2 && !isV4.value && form.developMode === 'scheme' ? form.parentsPcbaId : '',
            }
            res = await addProduct(submitData)
        }
        // 调用创建产品API
        if (res.code === 0) {
            drawerVisible.value = false
            if (!andNext || product.productId) {
                message.success(`${msg1}成功`)
                // 如果需要，可以刷新产品列表=
            } else {
                message.success(`${msg1}成功,即将跳转到开发产品`)
                setTimeout(() => {
                    const path = isV4.value ? '/product-v4/develop' : '/product/develop'
                    router.push(`${path}?productId=${res.data.productId}`)
                }, 1000)
            }
            resetForm()
            emit('success')
        }
    } catch (error) {
        console.error(error)
        console.error(`${msg1}失败:`, error)
        message.error(`${msg1}失败，请稍后重试`)
    } finally {
        submitting.value = false
    }
}

// 保存产品
const saveProduct = () => {
    submitForm(false)
}

// 保存并下一步
const saveAndNext = () => {
    submitForm(true)
}

// 重置表单
const resetForm = () => {
    form.picture = ''
    form.categoryId = ''
    formRef.value?.resetFields()
}

</script>

<style lang="scss" scoped>
.product-form {
    padding: 0 10px;
}
</style>
