<script setup>
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
/**
 * 自定义列表字段穿梭框对话框（基于 a-transfer）
 * @prop v-model:show     - 是否显示
 * @prop v-model:options  - 全量字段列表 [{ label: string, value: string }]
 * @prop v-model:selected - 当前已选字段 value 数组，点确定后才同步
 */
const show = defineModel('show', { default: false })
const options = defineModel('options', { default: () => [] })
const selected = defineModel('selected', { default: () => [] })

// a-transfer 的 dataSource 要求 key/title 字段（默认渲染取 title）
const transferData = computed(() =>
    options.value.map((o) => ({ key: o.value, title: o.label }))
)

// 内部副本，仅确定时同步到外部
const internalSelected = ref([])

watch(show, (val) => {
    if (val) internalSelected.value = [...selected.value]
})

const handleConfirm = () => {
    selected.value = [...internalSelected.value]
    show.value = false
}
</script>

<template>
    <!-- 尺寸说明：面板高度默认取设计令牌 Transfer.listHeight=200px（头部 40 + 内容区 ≈160 ≈ 5 项）会过矮，
         这里用语义样式 styles.section 显式设定 height；同时按「两侧面板 300×2 + 中间操作区」收敛弹窗宽度，
         避免 1000px 下两侧大量留白 -->
    <a-modal v-model:open="show" title="自定义列表字段" :width="720" :mask="{ closable: false }">
        <div class="transfer-wrap">
            <a-transfer
                v-model:target-keys="internalSelected"
                :data-source="transferData"
                :titles="['未选字段', '已选字段']"
                :render="(item) => item.title"
                :styles="{ section: { width: '300px', height: '420px' } }"
            />
        </div>
        <template #footer>
            <a-button @click="show = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" @click="handleConfirm">
                <template #icon><CheckOutlined /></template>确定
            </a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.transfer-wrap {
    display: flex;
    justify-content: center;
}
</style>
