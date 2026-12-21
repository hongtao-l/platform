<script setup>
import { ref, computed, provide, watch, nextTick } from 'vue'
import {
    getFirmwareDevelopConfigAPI,
    saveFirmwareDevelopConfigAPI,
} from '@/api/productManage/firmwareDevelop'
import { getFirmwareDetailAPI } from '@/api/productManage/firmware.js'
import First from '@/views/productManage/product/develop/step/capabilityConfig/index.vue'
import algorithm from '@/views/productManage/product/develop/step/algorithmConfig/index.vue'
import Control from '@/views/productManage/product/develop/step/control/index.vue'

const show = defineModel('show', { default: false })
const props = defineProps({
    firmwareId: { type: [String, Number], default: '' },
})

const loading = ref(false)
const activeTab = ref(0)
const combinationType = ref(1)

// 步骤项
const stepItems = [
    { title: '功能定义与配置' },
    { title: '算法联动配置' },
    { title: '语音助手' },
]

const productInfo = ref({
    productName: '',
    productId: '',
    productModel: '',
    categoryName: '',
    sourceProductId: '',
    categoryId: '',
    productStatus: 0,
    capabilitySelectedList: [],
})

// 固件信息（用于顶部展示）
const firmwareInfo = ref({})
const firmwareTypeLabel = computed(() => {
    const t = firmwareInfo.value.firmwareType
    if (t === 1) return '生产固件'
    if (t === 2) return '升级固件'
    return '—'
})

// 始终禁用（仅预览）
const disabled = ref(true)
const ready = ref(false)

// 适配层
function wrappedGetConfig(configType) {
    return getFirmwareDevelopConfigAPI(props.firmwareId, configType)
}
function wrappedSaveConfig(data) {
    return saveFirmwareDevelopConfigAPI({ ...data, firmwareId: props.firmwareId })
}

// 依赖注入
provide('productDevelop', {
    disabled,
    ready,
    showNextButton: ref(false),
    categoryId: computed(() => productInfo.value.categoryId),
    getProductDevelopConfigAPI: wrappedGetConfig,
    saveProductDevelopConfigAPI: wrappedSaveConfig,
    productDevCompleteAPI: () => Promise.resolve({ code: 0 }),
})

// 加载固件详情
async function loadFirmwareDetail() {
    if (!props.firmwareId) return
    loading.value = true
    ready.value = false
    try {
        const res = await getFirmwareDetailAPI(props.firmwareId)
        if (res.code === 0 && res.data) {
            firmwareInfo.value = res.data
            productInfo.value = {
                ...productInfo.value,
                productId: res.data.productId || '',
                productName: res.data.productName || '',
                categoryId: res.data.categoryId || '',
                categoryName: res.data.categoryName || '',
                firmwareId: res.data.id || props.firmwareId,
            }
            ready.value = true
        }
    } catch (e) {
        console.error('获取固件详情失败:', e)
    } finally {
        loading.value = false
    }
}

// dialog 打开时加载数据，关闭时重置
watch(show, (val) => {
    if (val) {
        activeTab.value = 0
        loadFirmwareDetail()
    } else {
        ready.value = false
    }
})
</script>

<template>
    <a-modal v-model:open="show" title="固件物模型预览" :width="'90%'" :style="{ top: '5vh' }" destroy-on-hidden
      :footer="null">
        <a-spin :spinning="loading">
            <!-- 步骤切换 -->
            <a-steps v-model:current="activeTab" :items="stepItems" class="steps w-100% mb-20" />

            <!-- 内容区域 -->
            <First v-model:combinationType="combinationType" v-show="activeTab === 0"
                :productInfo="productInfo" />
            <algorithm v-show="activeTab === 1" :productInfo="productInfo" />
            <Control v-if="activeTab === 2" />
        </a-spin>
    </a-modal>
</template>

<style lang="scss" scoped>
.steps {
    :deep(.ant-steps-item-title) {
        cursor: pointer;
    }
}
</style>
