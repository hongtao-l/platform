<script setup>
import { computed } from 'vue'
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'
import { AppstoreOutlined } from '@antdv-next/icons'

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
    appList: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
})

function formatPlatform(p) {
    return `${platformTypeKV[p.platformType] || '未知'}-${Ragionkv[p.region] || '未知'}`
}

const defaultActive = computed(() => props.appList.map((_, i) => i))
</script>

<template>
    <a-modal v-model:open="visible" :width="480" destroy-on-hidden :footer="null">
        <template #title>
            <div class="flex items-center gap-8">
                <AppstoreOutlined style="color: #409eff; font-size: 18px" />
                <span class="font-600">分润应用</span>
            </div>
        </template>

        <a-spin :spinning="props.loading">
            <a-collapse v-if="appList.length" :active-key="defaultActive" :bordered="false">
                <a-collapse-panel v-for="(app, i) in appList" :key="i">
                    <template #header>
                        <span class="font-600">{{ app.appName || '未知应用' }}</span>
                    </template>
                    <div v-for="(p, j) in (app.systemPlatform || [])" :key="j" class="pl-24 mb-8">
                        <a-tag color="default">{{ formatPlatform(p) }}</a-tag>
                    </div>
                    <div v-if="!app.systemPlatform?.length" class="pl-24 color-#999">暂无平台信息</div>
                </a-collapse-panel>
            </a-collapse>
            <a-empty v-else description="暂无应用" :styles="{ image: { height: '60px' } }" />
        </a-spin>
    </a-modal>
</template>
