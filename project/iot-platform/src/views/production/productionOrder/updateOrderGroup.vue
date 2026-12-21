<template>
    <a-modal v-model:open="show" title="修改产测分组" :width="620" :mask="{ closable: false }" destroy-on-hidden
        @ok="handleConfirm" :confirm-loading="submitting">
        <div style="margin-bottom: 18px;">已选工单：{{ orderList.length }} 个</div>
        <a-form :model="form" :rules="rules" ref="formRef" :label-col="{ flex: '80px' }">
            <a-form-item name="testGroupId" label="产测分组">
                <a-select v-model:value="form.testGroupId" show-search allow-clear placeholder="请选择"
                    style="width: 260px;" :options="groupOptions" :field-names="{ label: 'name', value: 'id' }"
                    :option-filter-prop="['name', 'id']" />
            </a-form-item>
        </a-form>
    </a-modal>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { getGroupListAllAPI } from '@/api/production/group'
import { updateOrderGroupAPI } from '@/api/production/order'

const { message } = App.useApp()

const props = defineProps({
    orderList: {
        type: Array,
        default: () => []
    }
})

const form = ref({
    testGroupId: []
})

const rules = ref({
    testGroupId: [{ required: true, message: '请选择产测分组', trigger: 'change' }]
})
const formRef = ref(null)

const emit = defineEmits(['success'])
const show = defineModel('show', { type: Boolean, default: false })
const submitting = ref(false)

const groupOptions = ref([]);

// 打开时刷新分组下拉（勿在 setup 顶层只加载一次，组件常驻挂载不重建）
watch(show, (val) => {
    if (val) {
        form.value.testGroupId = []
        getGroupList()
    }
})

async function getGroupList() {
    const result = await getGroupListAllAPI()
    if (result.code === 0) {
        groupOptions.value = result.data
    }
}

async function handleConfirm() {
    try {
        await formRef.value.validate()
        submitting.value = true
        const result = await updateOrderGroupAPI({
            orderIds: props.orderList.map(item => item.orderId),
            testGroupId: form.value.testGroupId
        })
        if (result.code === 0) {
            message.success('产测分组修改成功')
            show.value = false
            emit('success')
        }
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped lang="scss"></style>
