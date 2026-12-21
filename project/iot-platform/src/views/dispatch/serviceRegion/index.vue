<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import { getServiceRegionList } from '@/api/dispatch/serviceRegion.js'

const { message } = App.useApp()
const { copy: clipboardCopy } = useClipboard()

const activeTab = ref('')
const loading = ref(false)
const groups = ref([])

const tabItems = computed(() =>
    groups.value.map(g => ({ key: g.classify, label: `${g.classify || '未分类'} (${g.list?.length || 0})` }))
)

const regionTagMap = { 1: 'blue', 2: 'red', 3: 'gold' }
function regionTagType(region) {
    return regionTagMap[region] || 'default'
}

const tableData = computed(() => {
    const group = groups.value.find(g => g.classify === activeTab.value)
    return group?.list
})

async function fetchList() {
    loading.value = true
    try {
        const res = await getServiceRegionList()
        if (res.code === 0 && res.data) {
            groups.value = Array.isArray(res.data) ? res.data : []
            if (groups.value.length && !activeTab.value) {
                activeTab.value = groups.value[0].classify || ''
            }
        }
    } finally { loading.value = false }
}

function copy(text) {
    if (!text) return
    clipboardCopy(text)
    message.success('已复制')
}

fetchList()

const columns = [
    { title: 'CloudID', key: 'cloudId', width: 140 },
    { title: 'CloudName', dataIndex: 'cloudName', key: 'cloudName', width: 180 },
    { title: '所属区域', key: 'region', width: 100 },
    { title: '子域名', key: 'subDomain', width: 240 },
]
</script>

<template>
    <hmContainer>
        <a-card>
            <a-tabs v-model:active-key="activeTab" :items="tabItems" />
            <a-table :data-source="tableData" :columns="columns" bordered :loading="loading" row-key="cloudId"
                :scroll="{ x: 800 }" :pagination="false">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'cloudId'">
                        {{ record.cloudId }}
                        <CopyOutlined v-if="record.cloudId" class="ml-4 cursor-pointer" @click="copy(record.cloudId)" />
                    </template>
                    <template v-else-if="column.key === 'region'">
                        <a-tag :color="regionTagType(record.region)">{{ record.region }}</a-tag>
                    </template>
                    <template v-else-if="column.key === 'subDomain'">
                        {{ record.subDomain }}
                        <CopyOutlined v-if="record.subDomain" class="ml-4 cursor-pointer"
                            @click="copy(record.subDomain)" />
                    </template>
                </template>
            </a-table>
        </a-card>
    </hmContainer>
</template>
