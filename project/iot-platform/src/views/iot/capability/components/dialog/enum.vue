<template>
    <!-- 保持原版样式：label=枚举值，行内 "参数名 ~ 参数值 删除" 一行、无行内 label。
         校验走外层 form-item 的 name/rules，validator 直接读 json.value.Enum，
         提交时 form.validate() 全量触发并拦截（空数组/缺项/重复均会报错） -->
    <a-form-item label="枚举值" :name="[...modelPath, 'Enum']" :rules="[rules.Enum]">
        <a-space direction="vertical" :size="12" style="width: 100%">
            <div class="flex items-center w-100%" v-for="(item, index) in json.Enum" :key="index">
                <a-input v-model:value="item.Name" placeholder="请输入参数名" style="width: 200px" />
                <div class="w-20 pl-6 pr-6 text-center">~</div>
                <a-input-number v-model:value="item.Value" :precision="0" placeholder="请输入参数值" style="width: 160px" />
                <a-button type="link" danger class="w-80"
                    @click="json.Enum.splice(index, 1)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </div>
            <a-button type="link" @click="addenum"><template #icon><PlusOutlined /></template>添加</a-button>
        </a-space>
    </a-form-item>

    <a-form-item label="默认值" :name="[...modelPath, 'DefaultValue']">
        <a-textarea :rows="5" v-model:value="json.DefaultValue" placeholder="请输入默认值" style="width: 400px" />
    </a-form-item>
</template>
<script setup>
import { DeleteOutlined, PlusOutlined } from '@antdv-next/icons'

import { inject } from 'vue'
const json = defineModel("json")
const modelPath = inject('modelPath', [])

const rules = {
    Enum: {
        // antdv 的 rules 需要 Promise 返回值，这里将同步布尔校验包装成 Promise
        validator: async () => {
            if (!validateEnum()) {
                throw new Error(enumErrorMessage.value)
            }
        },
        trigger: ['change', 'blur'],
    },
}

// 最近一次校验失败的错误文案，供 rules.validator 抛出
const enumErrorMessage = ref('')

// 整组校验：返回同步布尔（父组件提交前兜底调用，覆盖 form-item 字段未注册的场景）
function validateEnum() {
    const list = json.value?.Enum
    if (!list || list.length === 0) {
        enumErrorMessage.value = '请至少添加一个枚举项'
        return false
    }
    const names = new Set()
    const values = new Set()
    for (let i = 0; i < list.length; i++) {
        const e = list[i]
        const name = e?.Name
        const value = e?.Value
        if (name === undefined || name === null || String(name).trim() === '') {
            enumErrorMessage.value = `第 ${i + 1} 行：请输入参数名`
            return false
        }
        if (value === undefined || value === null || value === '') {
            enumErrorMessage.value = `第 ${i + 1} 行：请输入参数值`
            return false
        }
        const nameKey = String(name).trim()
        if (names.has(nameKey)) {
            enumErrorMessage.value = `第 ${i + 1} 行：参数名“${name}”重复`
            return false
        }
        if (values.has(String(value))) {
            enumErrorMessage.value = `第 ${i + 1} 行：参数值“${value}”重复`
            return false
        }
        names.add(nameKey)
        values.add(String(value))
    }
    return true
}
defineExpose({ validateEnum })

function addenum() {
    json.value.Enum.push({
        Name: "",
        Value: ""
    })
}
</script>
<style scoped>
.w-20 { width: 20px; }
.w-100\% { width: 100%; }
</style>
