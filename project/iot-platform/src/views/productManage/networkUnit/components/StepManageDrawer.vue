<template>
    <a-drawer
        v-model:open="visible"
        :title="'配网步骤 — ' + (configData.title || '')"
        :size="850"
        destroy-on-hidden
    >
        <div class="mb-12">
            <a-button type="primary" @click="openAddStep"><template #icon><PlusOutlined /></template>+ 添加步骤</a-button>
        </div>

        <a-table :data-source="stepList" :columns="columns" row-key="Step" bordered :scroll="{ x: 900 }"
            :pagination="false">
            <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'index'">
                    {{ index + 1 }}
                </template>
                <template v-else-if="column.key === 'title'">
                    <span :title="record.Title">{{ record.Title }}</span>
                </template>
                <template v-else-if="column.key === 'desc'">
                    <span :title="record.desc">{{ record.desc }}</span>
                </template>
                <template v-else-if="column.key === 'media'">
                    <span v-if="record.Media?.Url">🖼</span>
                    <span v-else>-</span>
                </template>
                <template v-else-if="column.key === 'confirmButton'">
                    <a-tag :color="record.ConfirmButtonSwitch ? 'success' : 'default'">
                        {{ record.ConfirmButtonSwitch ? '开' : '关' }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'help'">
                    <a-tag :color="record.HelpSwitch ? 'success' : 'default'">
                        {{ record.HelpSwitch ? '有' : '无' }}
                    </a-tag>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-button type="link" size="small" @click="openEditStep(index)"><template #icon><EditOutlined /></template>编辑</a-button>
                    <a-button type="link" size="small" @click="moveUp(index)" :disabled="index === 0"><template #icon><ArrowUpOutlined /></template>上移</a-button>
                    <a-button type="link" size="small" @click="moveDown(index)" :disabled="index === stepList.length - 1"><template #icon><ArrowDownOutlined /></template>下移</a-button>
                    <a-button type="link" size="small" danger @click="handleDeleteStep(index)"><template #icon><DeleteOutlined /></template>删除</a-button>
                </template>
            </template>
        </a-table>

        <StepEditModal
            v-model:visible="stepModalVisible"
            :stepData="currentStep"
            @confirm="handleStepConfirm"
        />
    </a-drawer>
</template>

<script setup>
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { updateNetworkConfigStep, addNetworkConfigStep } from '@/api/productManage/networkUnit'
import StepEditModal from './StepEditModal.vue'

const { message } = App.useApp()

const props = defineProps({
    configData: { type: Object, required: true },
})
const emit = defineEmits(['refresh'])
const visible = defineModel('visible', { type: Boolean, default: false })

const stepList = ref([])
const saving = ref(false)

const columns = [
    { key: 'index', title: '#', width: 50, align: 'center' },
    { key: 'title', title: '步骤标题', dataIndex: 'Title', width: 120 },
    { key: 'desc', title: '描述', dataIndex: 'desc', width: 140 },
    { key: 'media', title: '媒体', width: 70, align: 'center' },
    { key: 'confirmButton', title: '确认按钮', width: 80, align: 'center' },
    { key: 'help', title: '帮助入口', width: 80, align: 'center' },
    { key: 'action', title: '操作', width: 200, align: 'center', fixed: 'right' },
]

const initStepList = () => {
    if (props.configData.stepList) {
        try {
            stepList.value = JSON.parse(props.configData.stepList)
        } catch {
            stepList.value = []
        }
    } else {
        stepList.value = []
    }
}

watch(visible, (val) => {
    if (val) {
        initStepList()
    }
})

const renumber = () => {
    stepList.value.forEach((item, i) => { item.Step = i + 1 })
}

const moveUp = (index) => {
    if (index === 0) return
    ;[stepList.value[index], stepList.value[index - 1]] =
        [stepList.value[index - 1], stepList.value[index]]
    renumber()
    saveSteps()
}

const moveDown = (index) => {
    if (index === stepList.value.length - 1) return
    ;[stepList.value[index], stepList.value[index + 1]] =
        [stepList.value[index + 1], stepList.value[index]]
    renumber()
    saveSteps()
}

const handleDeleteStep = (index) => {
    stepList.value.splice(index, 1)
    renumber()
    saveSteps()
}

const stepModalVisible = ref(false)
const currentStep = ref(null)
const currentStepIndex = ref(-1)

const openAddStep = () => {
    currentStep.value = null
    currentStepIndex.value = -1
    stepModalVisible.value = true
}

const openEditStep = (index) => {
    currentStep.value = { ...stepList.value[index] }
    currentStepIndex.value = index
    stepModalVisible.value = true
}

const handleStepConfirm = (data) => {
    if (currentStepIndex.value >= 0) {
        stepList.value[currentStepIndex.value] = data
    } else {
        stepList.value.push(data)
    }
    renumber()
    saveSteps()
}

const saveSteps = async () => {
    saving.value = true
    try {
        const stepListJson = JSON.stringify(stepList.value)
        const payload = { configId: props.configData.id, stepList: stepListJson }
        if (props.configData.id) {
            await updateNetworkConfigStep(payload)
        } else {
            await addNetworkConfigStep(payload)
        }
        message.success('步骤已保存')
        emit('refresh')
    } catch { } finally {
        saving.value = false
    }
}
</script>
