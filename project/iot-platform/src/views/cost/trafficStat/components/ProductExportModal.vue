<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { exportTrafficStatSingleProduct } from '@/api/finance/trafficStat.js'
import { saveAs } from '@/utils/download.js'

const { message } = App.useApp()

const props = defineProps({
    companyId: { type: String, default: '' },
    productId: { type: String, default: '' },
    productName: { type: String, default: '' },
})

const open = defineModel('open', { default: false })

const exporting = ref(false)
// 导出范围：1=全部（默认，PRD 默认值）、2=按月选择
const scope = ref(1)
const monthRange = ref([])

// 打开时初始化：统一在 watch(open) 内做，勿改用弹窗打开事件回调（见前端组件规范）
watch(open, val => {
    if (val) {
        scope.value = 1
        monthRange.value = []
    }
})

async function handleOk() {
    if (!props.companyId || !props.productId) {
        message.warning('缺少产品信息，请重新打开导出')
        return
    }
    if (scope.value === 2 && (!monthRange.value || monthRange.value.length !== 2)) {
        // 前端先拦一道，后端同样会校验（双保险，PRD「请选择月份区间」）
        message.warning('请选择月份区间')
        return
    }

    const [startMonth, endMonth] = monthRange.value || []
    exporting.value = true
    try {
        const result = await exportTrafficStatSingleProduct({
            companyId: props.companyId,
            productId: props.productId,
            scope: scope.value,
            startMonth: scope.value === 2 ? startMonth : undefined,
            endMonth: scope.value === 2 ? endMonth : undefined,
        })
        if (result instanceof Blob) {
            saveAs(result, `设备流量统计_产品日明细_${props.productId}_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
            message.success('导出成功')
            open.value = false
        }
    } finally {
        exporting.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="open" title="导出产品流量" :width="480" :mask="{ closable: false }" destroy-on-hidden
        :confirm-loading="exporting" ok-text="确认导出" cancel-text="取消" @ok="handleOk">
        <a-form layout="vertical">
            <a-form-item label="产品">
                <div>
                    <span>{{ productName || '—' }}</span>
                    <span v-if="productId" class="product-id">{{ productId }}</span>
                </div>
            </a-form-item>
            <a-form-item label="导出范围">
                <a-radio-group v-model:value="scope">
                    <a-radio :value="1">全部</a-radio>
                    <a-radio :value="2">按月选择</a-radio>
                </a-radio-group>
            </a-form-item>
            <a-form-item v-if="scope === 2" label="月份区间" required>
                <a-range-picker v-model:value="monthRange" picker="month" value-format="YYYY-MM" format="YYYY-MM"
                    :placeholder="['开始月份', '结束月份']" />
            </a-form-item>
        </a-form>
    </a-modal>
</template>

<style scoped>
.product-id {
    margin-left: 8px;
    font-size: 12px;
    color: #909399;
}
</style>
