<template>
    <a-card variant="borderless" class="stat-card">
        <div class="stat-row">
            <div class="stat-item">
                <a-statistic :value="pendingDisplay" title="待审核" suffix="个申请"
                    :value-style="{ color: '#1890ff', fontSize: '32px' }" />
                <a-divider type="vertical" class="stat-divider" />
            </div>
            <div class="stat-item">
                <a-statistic :value="rejectedDisplay" title="审核驳回" suffix="个申请"
                    :value-style="{ color: '#1890ff', fontSize: '32px' }" />
                <a-divider type="vertical" class="stat-divider" />
            </div>
            <div class="stat-item">
                <a-statistic :value="approvedDisplay" title="审核通过" suffix="个申请"
                    :value-style="{ color: '#1890ff', fontSize: '32px' }" />
            </div>
        </div>
    </a-card>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useTransition } from '@vueuse/core'
import { getEcoProductStatsAuditAPI } from '@/api/productManage/ecology'

const source = ref([0, 0, 0])
const sourceDisplay = useTransition(source, { duration: 1500 })
const pendingDisplay = computed(() => parseInt(sourceDisplay.value[0]))
const rejectedDisplay = computed(() => parseInt(sourceDisplay.value[1]))
const approvedDisplay = computed(() => parseInt(sourceDisplay.value[2]))

async function init() {
    const res = await getEcoProductStatsAuditAPI()
    if (res.code === 0) {
        source.value[0] = res.data.pending
        source.value[1] = res.data.rejected
        source.value[2] = res.data.approved
    }
}
init()
</script>

<style scoped lang="scss">
.stat-card {
    border-radius: 8px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.04);
    padding: 24px 0;
    background: #fff;

    .stat-row {
        display: flex;
        justify-content: space-around;
        align-items: center;
        gap: 0;
    }

    .stat-item {
        flex: 1;
        text-align: center;
        position: relative;
        min-width: 200px;

        .stat-divider {
            position: absolute;
            right: 0;
            top: 20%;
            height: 60%;
            background: #eee;
            width: 1px;
            z-index: 1;
        }

        &:last-child .stat-divider {
            display: none;
        }
    }
}
</style>
