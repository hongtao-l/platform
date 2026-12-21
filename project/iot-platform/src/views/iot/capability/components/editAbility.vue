<template>
    <a-modal v-model:open="show" :width="640" title="编辑能力" :mask="{ closable: false }" destroy-on-hidden>
        <a-form :model="form" :rules="rules" ref="formRef" :label-col="{ flex: '100px' }" :disabled="loading">
            <a-form-item label="功能类型" name="capabilityType">
                <a-radio-group v-model:value="form.capabilityType" :options="capabilityTypeOptions" option-type="button" disabled />
            </a-form-item>
            <a-form-item :label="abilitylabel" name="capabilityJson.Name">
                <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Name"
                    placeholder="请输入名称" disabled />
            </a-form-item>
            <a-form-item label="标识符" name="capabilityJson.Identifier">
                <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Identifier"
                    placeholder="功能的字符串表示，全局唯一，支持字母、数字和下划线，以字母开头" disabled />
            </a-form-item>
            <template v-if="form.capabilityType == 1" key="capabilityType.1">
                <a-divider title-placement="center">数据类型配置项</a-divider>
                <a-form-item label="数据类型" name="capabilityJsonKey">
                    <a-select v-model:value="form.capabilityJsonKey" :options="dataTypeOptions" disabled />
                </a-form-item>
                <component :is="JsonModule" v-model:json="form.capabilityJson"></component>
                <a-form-item name="capabilityJson.AccessMode" label="读写类型" :rules="[rules.capabilityJson.AccessMode]">
                    <a-radio-group v-model:value="form.capabilityJson.AccessMode" :options="accessModeOptions" />
                </a-form-item>
                <a-divider />
            </template>
            <template v-else-if="form.capabilityType == 2" key="capabilityType.2">
                <a-form-item label="输入参数" name="capabilityJson.InputParam">
                    <a-space direction="vertical" :align="'start'">
                        <div class="flex"
                            v-if="form.capabilityJson.InputParam && Object.keys(form.capabilityJson.InputParam).length > 0">
                            <a-input disabled :value="form.capabilityJson.InputParam.Identifier"
                                style="width:200px">
                                <template #addon-before>{{ form.capabilityJson.InputParam.Name }}</template>
                            </a-input>
                            <span class="pl-14 pr-14">~</span>
                            <a-space>
                                <a-input disabled
                                    :value="getDataType(form.capabilityJson.InputParam.capabilityJsonKey)"
                                    style="width:200px">
                                    <template #addon-before>类型</template>
                                </a-input>
                                <a-button type="link"
                                    @click="editRow(form.capabilityJson.InputParam, 'InputParam')"><template #icon><EditOutlined /></template>编辑</a-button>
                                <a-button type="link" danger
                                    @click="deleteRow(form.capabilityJson.InputParam, 'InputParam')"><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-space>
                        </div>
                        <a-button type="link" @click="addChild('InputParam')"
                            v-if="
                                form.capabilityJson.InputParam && Object.keys(form.capabilityJson.InputParam).length <= 0">
                            <template #icon>
                                <PlusOutlined />
                            </template>
                            新增参数
                        </a-button>
                    </a-space>
                </a-form-item>
                <a-form-item label="输出参数" name="capabilityJson.OutputParam">
                    <a-space direction="vertical" :align="'start'">
                        <div class="flex"
                            v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length > 0">
                            <a-input disabled :value="form.capabilityJson.OutputParam.Identifier"
                                style="width:200px">
                                <template #addon-before>{{ form.capabilityJson.OutputParam.Name }}</template>
                            </a-input>
                            <span class="pl-14 pr-14">~</span>
                            <a-space>
                                <a-input disabled
                                    :value="getDataType(form.capabilityJson.OutputParam.capabilityJsonKey)"
                                    style="width:200px">
                                    <template #addon-before>类型</template>
                                </a-input>
                                <a-button type="link"
                                    @click="editRow(form.capabilityJson.OutputParam, 'OutputParam')"><template #icon><EditOutlined /></template>编辑</a-button>
                                <a-button type="link" danger
                                    @click="deleteRow(form.capabilityJson.OutputParam, 'OutputParam')"><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-space>
                        </div>
                        <a-button type="link" @click="addChild('OutputParam')"
                            v-if="
                                form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length <= 0">
                            <template #icon>
                                <PlusOutlined />
                            </template>
                            新增参数
                        </a-button>
                    </a-space>
                </a-form-item>
            </template>
            <template v-else-if="form.capabilityType == 3" key="capabilityType.3">
                <a-form-item label="功能类型" name="capabilityJson.EventType">
                    <a-radio-group v-model:value="form.capabilityJson.EventType" :options="eventTypeOptions" />
                </a-form-item>
                <a-form-item label="输出参数" name="capabilityJson.OutputParam">
                    <a-space direction="vertical" :align="'start'">
                        <div class="flex"
                            v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length > 0">
                            <a-input disabled :value="form.capabilityJson.OutputParam.Identifier"
                                style="width:200px">
                                <template #addon-before>{{ form.capabilityJson.OutputParam.Name }}</template>
                            </a-input>
                            <span class="pl-14 pr-14">~</span>
                            <a-space>
                                <a-input disabled
                                    :value="getDataType(form.capabilityJson.OutputParam.capabilityJsonKey)"
                                    style="width:200px">
                                    <template #addon-before>类型</template>
                                </a-input>
                                <a-button type="link"
                                    @click="editRow(form.capabilityJson.OutputParam, 'OutputParam')"><template #icon><EditOutlined /></template>编辑</a-button>
                                <a-button type="link" danger @click="deleteRow('OutputParam')"><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-space>
                        </div>
                        <a-button type="link" @click="addChild('OutputParam')"
                            v-if="
                                form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length <= 0">
                            <template #icon>
                                <PlusOutlined />
                            </template>
                            新增参数
                        </a-button>
                    </a-space>
                </a-form-item>
            </template>

            <a-form-item label="描述" name="capabilityJson.Description">
                <a-textarea v-model:value="form.capabilityJson.Description" placeholder="请输入描述" :rows="3" />
            </a-form-item>
        </a-form>
        <jsonForm v-model:show="showEditModel" :mode="editMode" v-model:json="editJson" @success="success" :noArray="true" />
        <template #footer>
            <a-space>
                <a-button @click="show = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="submitForm" :loading="loading"><template #icon><SaveOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<script setup>
import { computed, ref, shallowRef, watch, provide } from 'vue';
import { dataTypeMap, getDataType, parseAbility, stringIfyAbility } from './dialog/enmu';
import { PlusOutlined, CloseOutlined, DeleteOutlined, EditOutlined, SaveOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next';
import jsonForm from './jsonForm.vue';

const { message } = App.useApp();
// 动态组件（dialog/*.vue）的 a-form-item name 挂在 form.capabilityJson 下（与 a-form :model="form" 对齐）
provide('modelPath', ['capabilityJson'])

const show = defineModel("show")
const components = import.meta.glob("./dialog/*.vue", { eager: true });
const JsonModule = shallowRef(null);
const loading = ref(false);
const emit = defineEmits(["success"])
const { edit } = defineProps(["edit"])
const showEditModel = ref(false)
const jsonModuleRef = ref(null)
const editJson = ref({
    Name: "",
    Identifier: "",
    capabilityJsonKey: "int",
});

const capabilityTypeOptions = [
    { value: 1, label: '属性' },
    { value: 2, label: '服务' },
    { value: 3, label: '事件' },
]
const accessModeOptions = [
    { value: 'rw', label: '读写' },
    { value: 'ro', label: '只读' },
]
const eventTypeOptions = [
    { value: 'info', label: '信息' },
    { value: 'alarm', label: '告警' },
    { value: 'fault', label: '故障' },
]
const dataTypeOptions = computed(() => [...dataTypeMap].map(([value, key]) => ({ value, label: key.label })))

const editMode = computed(() =>( editJson.value && editJson.value.Name) ? "edit" : "add")


const configTypeEnmu = {
    1: "属性",
    2: "服务",
    3: "事件",
}
const abilitylabel = computed(e => configTypeEnmu[form.value.capabilityType] + "名称")
const form = ref({
    capabilityType: 1, //1、属性，2、服务，3、事件
    capabilityJson: {},
    capabilityJsonKey: "int"
})

watch(() => show.value, (newval) => {
    if (newval && edit) {
        console.log(edit, '展开时候的edit')
        console.log(parseAbility(edit.capabilityJson), "被还原的数据")
        const capabilityJson = parseAbility(edit.capabilityJson)
        if (edit.capabilityType != 1) {
            form.value.capabilityJsonKey = ""
        } else {
            changeDataType(capabilityJson.DataType);
        }

        form.value = {
            ...edit,
            capabilityJsonKey: capabilityJson.DataType || capabilityJson.capabilityJsonKey || 'int',
            capabilityJson,
        }
        console.log(form.value, 'form.value')
    } else if (newval) {
        // 没有 edit 对象时，初始化默认值
        formRef.value?.clearValidate()
        form.value = {
            capabilityType: 1, //1、属性，2、服务，3、事件
            capabilityName: "",
            identifier: "",
            capabilityJson: {},
            capabilityJsonKey: "int"
        };
        changeDataType(form.value.capabilityJsonKey);
    }
})
const formRef = ref(null)

const rules = {
    capabilityType: [
        { required: true, message: '请选择功能类型', trigger: 'change' }
    ],
    capabilityJsonKey: [
        { required: true, message: '请选择数据类型', trigger: 'change' }
    ],

    capabilityJson: {
        AccessMode: {
            required: true,
            trigger: 'change'
        },
        Name: [
            { required: true, message: '请输入名称', trigger: 'blur' },
            { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
        ],
        Identifier: [
            { required: true, message: '请输入标识符', trigger: 'blur' },
            { pattern: /[a-zA-Z0-9_]*$/, message: '标识符只能包含字母、数字和下划线', trigger: 'blur' }
        ]
    }
}
function changeDataType(e) {
    const dataType = dataTypeMap.get(e) || dataTypeMap.get('int')
    console.log(e, dataType,dataType.DataType, components, '666s')
    let comp = components[`./dialog/${dataType.DataType}.vue`];
    console.log(comp, 'comp')
    if (comp) {
        form.value.capabilityJson = JSON.parse(JSON.stringify(dataType))
        JsonModule.value = comp.default
    }
}

let objectKey = '';

function addChild(key) {
    objectKey = key;
    const dataType = dataTypeMap.get("int")
    let comp = components[`./dialog/${dataType.DataType}.vue`];
    let edit;
    if (comp) {
        edit = { ...dataType }
    }
    editJson.value = edit
    showEditModel.value = true
}

function editRow(item, key) {
    objectKey = key;
    editJson.value = item;
    console.log(item)
    showEditModel.value = true
}
function deleteRow(key) {
    form.value.capabilityJson[key] = {}
}

async function success(e) {
    form.value.capabilityJson[objectKey] = e
}




async function submitForm() {
    try {
        loading.value = true;
        await formRef.value.validate();
        // 枚举子组件的自定义校验（仅 enum 通过 defineExpose 暴露，其它类型自动跳过）
        if (typeof jsonModuleRef.value?.validateEnum === 'function') {
            const ok = jsonModuleRef.value.validateEnum();
            if (!ok) {
                message.warning('请完整填写枚举配置');
                return;
            }
        }
        console.log(JSON.stringify(form.value.capabilityJson), 'form.value.capabilityJson原始数据')
        
        const params = {
            ...form.value,
            capabilityJsonKey: undefined, // 去除无用字段
            capabilityJson: stringIfyAbility(form.value.capabilityJson),
            capabilityName: form.value.capabilityJson.Name,
            identifier: form.value.capabilityJson.Identifier,
            descr: form.value.capabilityJson.Description,
        }
        
        // 不再调用接口，直接emit数据
        message.success("保存成功")
        emit("success", params)
        show.value = false;
        
        // 重置本地对象
        formRef.value?.clearValidate()
        form.value = {
            capabilityType: 1,
            capabilityName: "",
            identifier: "",
            capabilityJson: {},
            capabilityJsonKey: "int"
        }
    } catch (error) {
        console.error('表单提交失败:', error);
    } finally {
        loading.value = false;
    }
}


</script>

<style lang="scss" scoped></style>
