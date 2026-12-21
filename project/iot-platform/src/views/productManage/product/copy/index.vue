<template>
    <a-drawer v-model:open="drawerVisible" :title="formName" :size="500" :mask="{ closable: false }"
        destroy-on-hidden class="product-form-drawer">
        <a-form ref="formRef" :model="form" :rules="rules" layout="horizontal" class="product-form"
            :label-col="{ flex: '120px' }" label-align="right" :disabled="submitting">
            <a-form-item label="产品名称" name="productName">
                <a-input v-model:value="form.productName" show-count :maxlength="40" placeholder="请输入产品名称" />
            </a-form-item>

            <a-form-item label="产品型号" name="productModel">
                <a-input v-model:value="form.productModel" show-count :maxlength="40" placeholder="请输入产品型号" />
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
                    hint="最多可上传1个文件" :splicing-domain="true" />
            </a-form-item>

            <a-form-item label="产品描述" name="productDescr">
                <a-textarea v-model:value="form.productDescr" show-count :maxlength="200" :rows="4"
                    placeholder="请输入产品描述" />
            </a-form-item>

        </a-form>
        <template #footer>
            <a-space class="flex justify-end">
                <a-button :loading="submitting" @click="drawerVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="saveProduct" :loading="submitting"><template #icon><SaveOutlined /></template>保存产品</a-button>
                <a-button type="primary" @click="saveAndNext" :loading="submitting"><template #icon><SaveOutlined /></template>保存并开发</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { App } from 'antdv-next'
import { ExclamationCircleOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import uploadDragOnceFile from "@/components/upload/uploadDragOnceFile.vue"
import { useAppStore } from '@/stores/app'
import { productCopyAPI } from '@/api/productManage/product'
import { v4CopyProduct } from '@/api/productManageV4'
import { useRouter } from "vue-router"

const { message } = App.useApp()

const drawerVisible = defineModel("show")
const { product, fixedModelVersion = 1 } = defineProps(["product", "fixedModelVersion"])
const isV4 = computed(() => Number(fixedModelVersion) === 2)
const formName = computed(() => "复制,快速创建新产品")
// 表单引用
const formRef = ref(null)
const submitting = ref(false)

// 获取当前应用状态
const app = useAppStore()

// 表单数据
const form = reactive({
    companyId: app.isCompany ? app.companyId : "", // 从store中获取企业ID
    categoryId: '',
    productName: '',
    productModel: '',
    picture: '',
    productDescr: '',

})

// 表单验证规则
const rules = reactive({
    companyId: [
        { required: true, message: '产品归属企业不能为空', trigger: 'change' }
    ],
    categoryId: [
        { required: true, message: '请选择产品类目', trigger: 'change' }
    ],
    productName: [
        { required: true, message: '请输入产品名称', trigger: 'blur' },
    ],

})


// 企业选项数据（需要从API获取）

const emit = defineEmits(["success"])


watch(() => drawerVisible.value, () => {
    if (product) {
        form.categoryId = product.categoryId
        form.productName = product.productName
        form.productModel = product.productModel
        form.picture = typeof product.picture === "string" ? product.picture : ''
        form.productDescr = product.productDescr
    }
})
const router = useRouter();

// 提交表单
const submitForm = async (andNext = false) => {
    if (!formRef.value) return
    await formRef.value.validate();
    const msg1 = "产品复制"
    try {
        submitting.value = true
        let res;

        // 准备提交数据
        let picture = form.picture;
        if (!picture || picture.length <= 0) picture = ""
        if (!product || !product.productId) return
        const submitData = {
            companyId: form.companyId,
            productName: form.productName,
            productModel: form.productModel || '',
            picture,
            productDescr: form.productDescr || '',
            productId: product.productId
        }
        if (isV4.value) {
            res = await v4CopyProduct({
                productId: product.productId,
                productName: form.productName,
                productModel: form.productModel || '',
                picture,
                descr: form.productDescr || '',
            })
        } else {
            res = await productCopyAPI(submitData)
        }
        // 调用创建产品API

        if (res.code === 0) {
            drawerVisible.value = false
            if (!andNext) {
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
    formRef.value?.resetFields()
}

</script>

<style lang="scss" scoped>
.product-form {
    padding: 0 10px;
}
</style>
