<!-- 基本信息卡片（只读） -->
<script setup>
import { computed } from "vue"

const props = defineProps({
    product: { type: Object, default: () => ({}) }
})

const statusMap = {
    1: { text: "开发中", color: "default" },
    3: { text: "发布中", color: "warning" },
    4: { text: "已发布", color: "success" },
    5: { text: "发布失败", color: "red" },
}
const getStatusText = (s) => statusMap[s]?.text || "-"
const getStatusColor = (s) => statusMap[s]?.color || "default"

const basicItems = computed(() => {
    const items = [
        { label: "产品名称", content: props.product.productName || '-' },
        { label: "产品ID", content: props.product.productId || '-' },
        { label: "产品类目", content: props.product.categoryName || '-' },
        { label: "所属企业", content: props.product.companyName || '-' },
        { label: "企业ID", content: props.product.companyId || '-' },
        { label: "当前状态", content: getStatusText(props.product.productStatus), isStatus: true },
    ]
    if (props.product.productSourceType === 2) {
        items.push(
            { label: "方案商", content: `${props.product.sourceCompanyName || '—'}`, extra: props.product.sourceCompanyId ? `(${props.product.sourceCompanyId})` : '' },
            { label: "方案产品", content: props.product.sourceProductName || '—' },
            { label: "方案产品ID", content: props.product.sourceProductId || '—' },
        )
    }
    if (props.product.parentsPcbaId) {
        items.push(
            { label: "所属方案", content: props.product.parentsPcbaName || '—' },
            { label: "所属方案ID", content: props.product.parentsPcbaId || '—' },
            { label: "方案商", content: props.product.parentsPcbaCompanyName || '—', extra: props.product.parentsPcbaCompanyId ? `(${props.product.parentsPcbaCompanyId})` : '' },
        )
    }
    items.push(
        {
            label: "授权单价",
            content: props.product.licensePrice != null ? `¥${(props.product.licensePrice / 100).toFixed(2)}` : '-',
            isPrice: props.product.licensePrice != null,
        },
        { label: "管理员备注", content: props.product.adminRemark || '-', span: 2 },
    )
    return items
})
</script>

<template>
    <a-card>
        <h3 class="mb-16 text-16 font-medium">基本信息</h3>
        <a-descriptions :items="basicItems" :column="3" bordered :styles="{ label: { width: '150px' } }">
            <template #contentRender="{ item }">
                <a-tag v-if="item.isStatus" :color="getStatusColor(props.product.productStatus)">
                    {{ item.content }}
                </a-tag>
                <span v-else-if="item.isPrice" class="text-red-500 font-bold">{{ item.content }}</span>
                <span v-else>
                    {{ item.content }}<span v-if="item.extra" class="text-gray-400">{{ item.extra }}</span>
                </span>
            </template>
        </a-descriptions>
    </a-card>
</template>
