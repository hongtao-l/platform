<script setup>
const props = defineProps({
    templateIds: { type: Array, default: () => [] },
    templateList: { type: Array, default: () => [] },
})

function fen2yuan(v) {
    return (v === undefined || v === null) ? '-' : (Number(v) / 100).toFixed(2)
}

const details = computed(() =>
    props.templateIds
        .map(id => props.templateList.find(t => t.id === id))
        .filter(Boolean)
)
</script>

<template>
    <div v-if="details.length" class="mt-16">
        <div class="font-600 text-14 mb-12">套餐服务详情</div>
        <div class="card-grid">
            <div v-for="item in details" :key="item.id" class="detail-card">
                <div class="font-600 text-14 mb-8">{{ item.name }}</div>
                <div class="flex items-center gap-8 mb-8">
                    <span class="text-gray-500 text-13">服务类型：</span>
                    <a-tag color="blue">{{ item.serviceName || '-' }}</a-tag>
                </div>
                <div class="flex items-center gap-4 mb-4">
                    <span class="text-gray-500 text-13">平台成本：</span>
                    <span class="text-red-500 font-600">¥{{ fen2yuan(item.basePriceCny) }}</span>
                    <span class="text-gray-400"> / </span>
                    <span class="text-red-500 font-600">${{ fen2yuan(item.basePriceUsd) }}</span>
                </div>
                <div class="text-gray-400 text-12 mb-8">(套餐卖出后，你需要向鹤梦平台支付平台成本)</div>
                <div v-if="item.desc" class="text-gray-600 text-13 pt-8 border-t border-gray-100">
                    {{ item.desc }}
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.card-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
}
.detail-card {
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    padding: 16px;
    background: #fff;
}
</style>
