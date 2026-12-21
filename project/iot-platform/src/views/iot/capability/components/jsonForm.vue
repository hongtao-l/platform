<template>
    <a-modal v-model:open="show" :title="title" destroy-on-hidden width="600">
        <a-form :model="currentJSON" :rules="rules" ref="formRef" :label-col="{ flex: '100px' }">
            <a-form-item label="参数名称" name="Name">
                <a-input :maxlength="40" show-count v-model:value="currentJSON.Name" placeholder="请输入名称"
                    :disabled="isFieldDisabled" />
            </a-form-item>
            <a-form-item label="标识符" name="Identifier">
                <a-input :maxlength="40" show-count v-model:value="currentJSON.Identifier"
                    placeholder="功能的字符串表示，全局唯一，支持字母、数字和下划线，以字母开头" :disabled="isFieldDisabled" />
            </a-form-item>
            <a-divider title-placement="center">数据类型配置项</a-divider>
            <a-form-item label="数据类型" name="capabilityJsonKey">
                <a-select placeholder="请选择数据类型" v-model:value="currentJSON.capabilityJsonKey" :options="typeOptions"
                    @change="e => changeDataType(e, 'check')" :disabled="isFieldDisabled" />
            </a-form-item>
            <component :is="JsonModule" ref="jsonModuleRef" v-model:json="currentJSON"></component>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="save"><template #icon><SaveOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'

import { computed, ref, shallowRef, watch, watchEffect, provide } from 'vue';
import { dataTypeMap } from './dialog/enmu';
import { disableUserInputSpace } from '@/utils'
import { App } from 'antdv-next';

const { message } = App.useApp();
// 动态组件（dialog/*.vue）的 a-form-item name 挂在 currentJSON 顶层
provide('modelPath', [])

const props = defineProps(["mode", "objectKeys", "objectIdentifier", "noArray", "allowEditInEdit"])
// objectKeys/objectIdentifier 为 Set（引用类型），直接引用 props 上取到的集合
const objectKeys = props.objectKeys || new Set()
const objectIdentifier = props.objectIdentifier || new Set()

// 注意：mode 必须通过 props.mode 读取（响应式），不能解构 —— 数组形式 defineProps 解构后
// mode 是组件首次渲染时的快照，编辑场景下从 add 变为 edit 时不会更新，导致编辑模式被误判为新增
const title = computed(() => props.mode === 'edit' ? '编辑参数' : '新增参数')
const isEditMode = computed(() => props.mode === 'edit')
// 仅在非能力库场景（allowEditInEdit=false）的编辑模式下才禁用字段
const isFieldDisabled = computed(() => isEditMode.value && !props.allowEditInEdit)
const availableTypes = computed(() => {
    if (!props.noArray) return dataTypeMap
    return new Map([...dataTypeMap].filter(([key]) => key !== 'array'))
})
const typeOptions = computed(() => [...availableTypes.value].map(([key]) => ({ value: key, label: key })))
const json = defineModel("json", {
    default: {
        Name: "",
        Identifier: "",
        capabilityJsonKey: "int",
        mode: "rw"
    }
});
const show = defineModel("show", { default: false })
const components = import.meta.glob("./dialog/*.vue", { eager: true });
const currentJSON = ref()
const JsonModule = shallowRef(null)
const jsonModuleRef = ref(null)

watchEffect(() => {
    if (currentJSON.value && currentJSON.value.Name) currentJSON.value.Name = disableUserInputSpace(currentJSON.value.Name);
    if (currentJSON.value && currentJSON.value.Identifier) currentJSON.value.Identifier = disableUserInputSpace(currentJSON.value.Identifier);
})


function changeDataType(e, method) {
    const dataType = dataTypeMap.get(e) || dataTypeMap.get('int')
    let comp = components[`./dialog/${dataType.DataType}.vue`];
    console.log(method, props.mode, '兼容性打印')
    if (method == 'check' || (method == 'init' && props.mode == 'add')) {
        // 已存在 Identifier（编辑已有参数）时保留全部已有字段，避免回显被模板清空
        const hasExisting = json.value && (json.value.Identifier || json.value.Name)
        currentJSON.value = {
            ...(hasExisting ? { ...json.value } : {}),
            ...dataType,
            capabilityJsonKey: currentJSON.value.capabilityJsonKey,
            Name: currentJSON.value.Name,
            Identifier: currentJSON.value.Identifier
        }
    }

    if (comp) {
        JsonModule.value = comp.default
    }
}

watch(() => show.value, () => {
    currentJSON.value = JSON.parse(JSON.stringify(json.value))
    console.log(currentJSON.value, '目标json', JSON.parse(JSON.stringify(json.value)))
    changeDataType(currentJSON.value.capabilityJsonKey, 'init')
});
const emit = defineEmits(["success"]);
async function save() {
    await formRef.value.validate();
    // 枚举子组件的自定义校验（仅 enum 通过 defineExpose 暴露，其它类型自动跳过）
    if (typeof jsonModuleRef.value?.validateEnum === 'function') {
        const ok = jsonModuleRef.value.validateEnum();
        if (!ok) {
            message.warning('请完整填写枚举配置');
            return;
        }
    }
    // 编辑模式下，未变更的名称/标识符不检查重复（允许保留自身）
    if (props.mode !== 'edit' || currentJSON.value.Name !== json.value.Name) {
        if (objectKeys.has(currentJSON.value.Name)) {
            message.warning("参数名称已存在，请修改后再添加");
            return
        }
    }
    if (props.mode !== 'edit' || currentJSON.value.Identifier !== json.value.Identifier) {
        if (objectIdentifier.has(currentJSON.value.Identifier)) {
            message.warning("标识符已存在，请修改后再添加");
            return
        }
    }
    emit("success", currentJSON.value)
    show.value = false
}
const formRef = ref(null)

const rules = {

    capabilityJsonKey: [
        { required: true, message: '请选择数据类型', trigger: 'change' }
    ],
    Name: [
        { required: true, message: '请输入名称', trigger: 'blur' },
        { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
    ],
    Identifier: [
        { required: true, message: '请输入标识符', trigger: 'blur' },
        { pattern: /[a-zA-Z0-9_]*$/, message: '标识符只能包含字母、数字和下划线', trigger: 'blur' }
    ]
}
</script>

<style lang="scss" scoped></style>
