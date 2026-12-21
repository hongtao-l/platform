<template>
    <a-card class="product-develop-card">
        <editHeader title="开发产品" />
        <div class="flex mb-16 items-center">
            <h2 class="mr-12">{{ productInfo.productName || "-" }}</h2>
            <a-button type="link" class="ml-12" @click="showEdit = true">
                <template #icon><EditOutlined /></template>
                编辑产品
            </a-button>
            <a-button type="primary" class="ml-auto" :loading="savingConfig"
                v-if="!disabled && [1, 5].includes(productInfo.productStatus)" @click="saveAllConfig">
                <template #icon><SaveOutlined /></template>
                保存配置
            </a-button>
            <a-button type="primary" class="ml-4" v-if="!disabled && [1, 5].includes(productInfo.productStatus)"
                @click="handleRelease">
                <template #icon><SendOutlined /></template>
                发布产品
            </a-button>
        </div>
        <div class="flex text-13">
            <div><span>产品Id:</span> {{ productInfo.productId || "-" }}</div>
            <a-divider orientation="vertical" />
            <div><span>产品型号:</span> {{ productInfo.productModel || "-" }}</div>
            <a-divider orientation="vertical" />
            <div><span>产品类目:</span> {{ productInfo.categoryName || '-' }}</div>
            <a-divider orientation="vertical" />
            <div><span>联网方式:</span> {{ productNetText }}</div>
            <template v-if="productInfo.productSourceType === 2">
              
                <a-divider orientation="vertical" />
                <div><span>方案商:</span> {{ productInfo.sourceCompanyName || '—' }}</div>
                <a-divider orientation="vertical" />
                <div><span>方案产品:</span> {{ productInfo.sourceProductName || '—' }}</div>
                  <a-divider orientation="vertical" />
                <div><span>方案产品ID:</span> {{ productInfo.sourceProductId || '—' }}</div>
            </template>
            <template v-if="productInfo.parentsPcbaId">
                <a-divider orientation="vertical" />
                <div><span>所属方案:</span> {{ productInfo.parentsPcbaName || '—' }}</div>
                <a-divider orientation="vertical" />
                <div><span>所属方案ID:</span> {{ productInfo.parentsPcbaId || '—' }}</div>
                <a-divider orientation="vertical" />
                <div><span>方案商:</span> {{ productInfo.parentsPcbaCompanyName || '—' }}</div>
            </template>
        </div>


    </a-card>
</template>

<script setup>
import { ref, inject } from 'vue'
import { EditOutlined, SaveOutlined, SendOutlined } from '@antdv-next/icons'
import editHeader from '@/components/editHeader/index.vue';
import { getNetTypeText, releaseProduct } from '../enmu';
import { getProductDetail } from '@/api/productManage/product'
import { App } from "antdv-next";
import { useRoute, useRouter } from "vue-router";
const { message } = App.useApp()
const productInfo = defineModel("product", { default: () => ({}) });
const showEdit = defineModel("showEdit", { default: () => false });
const router = useRouter();
const route = useRoute();
const productNetText = ref("--");

// 发布产品：成功后延时跳转到对应产品列表（方案产品 → 方案开发列表；整机产品 → 整机开发列表）
function handleRelease() {
    releaseProduct(productInfo.value.productId, {
        onSuccess: () => {
            setTimeout(() => {
                const target = Number(productInfo.value.productKind) === 1 ? '/product/plan' : '/product'
                router.push(target)
            }, 1000)
        }
    })
}

async function init() {
    if (route.query.productId) {
        productNetText.value = await getNetTypeText(route.query.productId);
        console.log(productNetText.value,'联网方式')
    }
}
init()

/**
 * @description 一次性保存配置：严格串行调用三个步骤暴露的保存函数
 * 注意：algorithm 与 platformService 均提交 configType=6 且各自"先读最新再合并"，
 * 并发会互相覆盖，必须逐个 await（禁止 Promise.all）。
 * */
const savingConfig = ref(false)
const productDevelopCtx = inject('productDevelop', {})
const disabled = productDevelopCtx.disabled
// 从 productDevelop 上下文注入各步骤组件的 ref（注意：不能在 productDevelop 外单独 inject 同名 key）
const firstRef = productDevelopCtx.firstRef || ref(null)
const algorithmRef = productDevelopCtx.algorithmRef || ref(null)
const platformServiceRef = productDevelopCtx.platformServiceRef || ref(null)

async function saveAllConfig() {
    if (savingConfig.value) return
    savingConfig.value = true
    try {
        // 1) 功能定义与配置（First 内部 6 个 Tab 串行）
        await firstRef.value?.saveConfig()
        // 2) 设备算法服务
        await algorithmRef.value?.saveConfig()
        // 3) 平台服务
        await platformServiceRef.value?.saveConfig()
        // 4) 保存成功后调用"开发完成"接口（配置转换+能力下发副作用，F-02 后不改状态）
        const devCompleteAPI = productDevelopCtx.productDevCompleteAPI
        if (devCompleteAPI) {
            const devResult = await devCompleteAPI(productInfo.value.productId)
            if (devResult.code !== 0) {
                console.warn('开发完成接口调用失败:', devResult.message)
            }
        }
        message.success('保存配置成功')
        // 发布失败(5) 保存后状态被后端回置为开发中(1)，重新拉取产品详情刷新展示
        if ([5].includes(productInfo.value.productStatus)) {
            const res = await getProductDetail(route.query.productId)
            if (res.code === 0) productInfo.value = res.data
        }
        // 统一保存成功后返回上一页
        router.back()
    } catch (e) {
        message.error(e.message || '保存失败，请检查网络后重试')
    } finally {
        savingConfig.value = false
    }
}
</script>

<style lang="scss" scoped></style>