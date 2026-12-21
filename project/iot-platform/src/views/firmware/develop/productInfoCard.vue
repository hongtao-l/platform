<template>
    <a-card class="mb-20" variant="borderless">
        <editHeader title="配置物模型" />
        <div class="flex items-center justify-end mb-10">
            <a-button type="primary" :loading="savingConfig" @click="saveAllConfig"><template #icon><SaveOutlined /></template>保存配置</a-button>
        </div>
        <a-descriptions :column="2" :items="descItems" class="mt-14">
            <template #contentRender="{ item }">
                <template v-if="item.key === 'product'">
                    <span class="font-600">{{ firmwareInfo.productName || '—' }}</span>
                    <span class="color-#999 ml-4">{{ firmwareInfo.productId || '' }}</span>
                </template>
                <template v-else>{{ item.content }}</template>
            </template>
        </a-descriptions>
    </a-card>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { SaveOutlined } from '@antdv-next/icons'
import editHeader from '@/components/editHeader/index.vue'
import { getFirmwareDetailAPI } from '@/api/productManage/firmware.js'

const { message } = App.useApp()

const productInfo = defineModel("product", { default: () => ({}) })

const route = useRoute()
const router = useRouter()
const firmwareInfo = ref({})

const firmwareTypeLabel = computed(() => {
    const t = firmwareInfo.value.firmwareType
    if (t === 1) return '生产固件'
    if (t === 2) return '升级固件'
    return '—'
})

// 描述列表项（所属产品列用 contentRender 渲染）
const descItems = computed(() => [
    { key: 'firmwareName', label: '固件信息', content: firmwareInfo.value.firmwareName || '—' },
    { key: 'product', label: '所属产品', content: '' },
    { key: 'firmwareType', label: '固件类型', content: firmwareTypeLabel.value },
    { key: 'remark', label: '固件说明', content: firmwareInfo.value.remark || '—' },
])

// 一次性保存配置：严格串行调用三个步骤暴露的保存函数（与产品开发向导一致）
const savingConfig = ref(false)
// 从 productDevelop 上下文注入各步骤组件的 ref（注意：不能在 productDevelop 外单独 inject 同名 key）
const productDevelopCtx = inject('productDevelop', {})
const firstRef = productDevelopCtx.firstRef || ref(null)
const algorithmRef = productDevelopCtx.algorithmRef || ref(null)
const platformServiceRef = productDevelopCtx.platformServiceRef || ref(null)

async function saveAllConfig() {
    if (savingConfig.value) return
    savingConfig.value = true
    try {
        await firstRef.value?.saveConfig()
        await algorithmRef.value?.saveConfig()
        await platformServiceRef.value?.saveConfig()
        message.success('保存配置成功')
        // 统一保存成功后返回上一页
        router.back()
    } catch (e) {
        message.error(e.message || '保存失败，请检查网络后重试')
    } finally {
        savingConfig.value = false
    }
}

onMounted(async () => {
    const firmwareId = route.query.firmwareId
    if (!firmwareId) return
    try {
        const res = await getFirmwareDetailAPI(firmwareId)
        if (res.code === 0 && res.data) {
            firmwareInfo.value = res.data
            // 将固件详情中的产品信息回写给父组件，供子组件使用
            productInfo.value = {
                ...productInfo.value,
                productId: res.data.productId || '',
                productName: res.data.productName || '',
                categoryId: res.data.categoryId || '',
                categoryName: res.data.categoryName || '',
                firmwareId: res.data.id || firmwareId,
                firmwareStatus: res.data.firmwareStatus ?? 1,
            }
        }
    } catch (e) {
        console.error('获取固件详情失败:', e)
    }
})
</script>
