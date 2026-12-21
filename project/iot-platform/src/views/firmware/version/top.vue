<template>
    <a-card>
        <editHeader title="固件版本" :showBack="true" />
        <a-spin :spinning="loading">
            <div class="product-brief">
                <span>产品名称：{{ productInfo.productName || '-' }}</span>
                <span class="ml-24">产品ID：{{ productId }}
                    <CopyOutlined class="copy-icon" @click="copyId" style="cursor:pointer;vertical-align:middle;" />
                </span>
                <template v-if="isPlatform && productInfo.companyName">
                    <span class="ml-24">所属企业：{{ productInfo.companyName }}</span>
                    <span class="ml-8">企业ID：{{ productInfo.companyId }}</span>
                </template>
            </div>
        </a-spin>
    </a-card>
</template>
<script setup>
import editHeader from "@/components/editHeader/index.vue"
import { useRoute } from 'vue-router'
import { getProductDetail } from '@/api/productManage/product.js'
import { App } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import { ref, computed } from 'vue'
import { useAppStore } from '@/stores/app'

const { message } = App.useApp()

const route = useRoute()
const app = useAppStore()
const productId = route.query.productId
const productInfo = ref({})
const loading = ref(true)
const { copy } = useClipboard()

const isPlatform = computed(() => app.companyId === '0')

async function getProductInfo() {
    try {
        loading.value = true
        const res = await getProductDetail(productId)
        if (res.code === 0 && res.data) {
            productInfo.value = res.data
        }
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
}
getProductInfo()

function copyId() {
    copy(productId).then(() => {
        message.success('已复制产品ID')
    })
}
</script>
<style scoped lang="scss">
.product-brief {
    margin-top: 12px;
    font-size: 14px;
    color: #606266;
}

.copy-icon {
    margin-left: 4px;
}
</style>
