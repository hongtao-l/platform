<template>
    <a-table :data-source="selectedList" :columns="columns" bordered :pagination="false">
        <slot></slot>
    </a-table>
</template>

<script setup>
import { computed } from 'vue'

const selectedList = defineModel('selectedList')
defineProps(['categoryId', 'preview'])

const columns = computed(() => [
    { title: '能力名称', dataIndex: 'capabilityName', key: 'capabilityName' },
    { title: '收费方式', key: 'chargeType', width: 100 },
    { title: '能力描述', dataIndex: 'descr', key: 'descr' },
])
</script>
