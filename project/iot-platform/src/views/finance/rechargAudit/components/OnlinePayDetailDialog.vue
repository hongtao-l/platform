<script setup>
import { computed, h } from 'vue'
import { Tag } from 'antdv-next'
import { CloseOutlined } from '@antdv-next/icons'
import { fmtUnix } from '@/utils/index.js'

const visible = defineModel({ default: false })
const props = defineProps({ row: { type: Object, default: null } })

const channelMap = { 1: '支付宝', 2: '微信' }

const parsedConfig = computed(() => {
    if (!props.row?.payChannelConfig) return {}
    try {
        return typeof props.row.payChannelConfig === 'string'
            ? JSON.parse(props.row.payChannelConfig)
            : props.row.payChannelConfig
    } catch { return {} }
})

const items = computed(() => {
    const row = props.row
    const list = [
        { key: 'title', label: '账户名称', content: row?.title || '-' },
        {
            key: 'payChannel', label: '收款渠道',
            content: () => h(Tag, { color: row?.payChannel === 1 ? 'blue' : 'success' }, () => channelMap[row?.payChannel] || '-'),
        },
    ]
    if (row?.payChannel === 1) {
        list.push(
            { key: 'appId', label: 'APP ID', content: parsedConfig.value.appId || '-' },
            { key: 'publicKey', label: '公钥', content: () => h('span', { class: 'text-12', style: 'word-break: break-all;' }, parsedConfig.value.publicKey || '-') },
            { key: 'privateKey', label: '私钥', content: () => h('span', { class: 'text-12', style: 'word-break: break-all;' }, parsedConfig.value.privateKey || '-') },
        )
    }
    if (row?.payChannel === 2) {
        list.push(
            { key: 'merchantId', label: '商户ID', content: parsedConfig.value.merchantId || '-' },
            { key: 'appid', label: 'AppID', content: parsedConfig.value.appid || '-' },
            { key: 'clientSecret', label: 'apiV2Key', content: () => h('span', { class: 'text-12', style: 'word-break: break-all;' }, parsedConfig.value.clientSecret || '-') },
            { key: 'planId', label: '订阅计划ID', content: parsedConfig.value.planId || '-' },
        )
    }
    list.push(
        { key: 'updatedAt', label: '最后更新', content: fmtUnix(row?.updatedAt) },
        { key: 'operateUser', label: '操作人', content: row?.operateUser || '-' },
    )
    return list
})
</script>

<template>
    <a-modal v-model:open="visible" title="收款账户详情" :width="560" :mask="{ closable: false }" destroy-on-hidden>
        <a-descriptions :column="1" bordered :items="items" />
        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
        </template>
    </a-modal>
</template>
