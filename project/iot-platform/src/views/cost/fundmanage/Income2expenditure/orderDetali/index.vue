<template>
    <hmContainer hide-title>
        <a-card>
            <editHeader title="资源消耗账单" />
            <a-tabs v-model:active-key="activeTab" destroy-on-hidden :items="tabItems">
                <template #contentRender="{ item }">
                    <messageOrder v-if="item.key === 'message'" />
                </template>
            </a-tabs>
        </a-card>
    </hmContainer>
</template>

<script setup>
import { ref } from 'vue';
import editHeader from '@/components/editHeader/index.vue';
import messageOrder from './messageOrder.vue';
const activeTab = ref('message');
const tabItems = [
    { key: 'message', label: '短信服务账单' },
];
</script>

<style scoped></style>
