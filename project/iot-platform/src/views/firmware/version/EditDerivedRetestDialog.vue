<template>
    <a-modal v-model:open="visible" title="编辑整机再测" :width="500" destroy-on-hidden>
        <a-descriptions :column="1" bordered size="small" style="margin-bottom: 16px;">
            <a-descriptions-item label="固件名称">{{ row?.firmwareName || '-' }}</a-descriptions-item>
            <a-descriptions-item label="版本号">{{ row?.firmwareVersion || '-' }}</a-descriptions-item>
        </a-descriptions>

        <a-form :model="form" layout="vertical">
            <a-form-item>
                <template #label>
                    <span>整机再测</span>
                    <a-tooltip title="基于此方案派生的整机是否需要对此固件进行再次测试。" placement="top">
                        <InfoCircleOutlined style="margin-left:4px;vertical-align:middle;" />
                    </a-tooltip>
                </template>
                <a-radio-group v-model:value="form.derivedRetest" :options="options" />
                <div class="retest-desc">
                    是：派生整机获取到的固件为待测试；否：派生整机获取到的固件直接为已定版。
                </div>
                <div class="retest-desc">
                    修改仅影响之后的新派生，不影响已发放到整机的固件。
                </div>
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>
                取消
            </a-button>
            <a-button type="primary" :loading="saving" @click="handleSave">
                <template #icon><SaveOutlined /></template>
                保存
            </a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { InfoCircleOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { editDerivedRetestAPI } from '@/api/productManage/firmware.js'

const { message } = App.useApp()
const props = defineProps({
    row: { type: Object, default: null },
})
const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const options = [
    { label: '需要测试（是）', value: 1 },
    { label: '无需测试（否）', value: 0 },
]

const saving = ref(false)
const form = ref({ derivedRetest: 0 })

watch(visible, (val) => {
    if (val) {
        form.value.derivedRetest = props.row?.derivedRetest === 1 ? 1 : 0
    }
})

async function handleSave() {
    if (!props.row?.id) return
    saving.value = true
    try {
        const res = await editDerivedRetestAPI({
            id: props.row.id,
            derivedRetest: form.value.derivedRetest,
        })
        if (res.code === 0) {
            message.success('整机再测修改成功')
            emit('success')
            visible.value = false
        }
    } catch (e) {
        console.error(e)
        message.error('修改失败')
    } finally {
        saving.value = false
    }
}
</script>

<style scoped lang="scss">
.retest-desc {
    color: #909399;
    font-size: 12px;
    line-height: 1.6;
    margin-top: 4px;
}
</style>
