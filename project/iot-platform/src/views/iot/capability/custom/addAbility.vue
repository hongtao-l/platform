<template>
    <a-modal v-model:open="show" :title="title" :mask="{ closable: false }" destroy-on-hidden>
        <a-form :model="form" :rules="rules" ref="formRef" :label-col="{ flex: '100px' }" :disabled="loading">
            <a-form-item label="功能类型" name="capabilityType">
                <a-radio-group v-model:value="form.capabilityType" :options="capabilityTypeOptions" option-type="button" @change="changeConfigType" />
            </a-form-item>
            <a-form-item :label="abilitylabel" name="capabilityJson.Name">
                <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Name"
                    placeholder="请输入名称" />
            </a-form-item>
            <a-form-item label="标识符" name="capabilityJson.Identifier">
                <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Identifier"
                    placeholder="功能的字符串表示，全局唯一，支持字母、数字和下划线，以字母开头" />
            </a-form-item>
            <template v-if="form.capabilityType == 1" key="capabilityType.1">
                <a-divider title-placement="center">数据类型配置项</a-divider>
                <a-form-item label="数据类型" name="capabilityJsonKey">
                    <a-select placeholder="请选择数据类型" v-model:value="form.capabilityJsonKey" :options="dataTypeOptions" @change="changeDataType" />
                </a-form-item>
                <component :is="JsonModule" ref="jsonModuleRef" v-model:json="form.capabilityJson"></component>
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
        <jsonForm v-model:show="showEditModel" :mode="editMode" v-model:json="editJson" @success="success" :noArray="true" :allowEditInEdit="true" />
        <template #footer>
            <a-space>
                <a-button @click="show = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" @click="submitForm" :loading="loading"><template #icon><SaveOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<script setup>
import { computed, ref, shallowRef, provide } from 'vue';
import { dataTypeMap, getDataType, parseAbility, stringIfyAbility } from '../components/dialog/enmu';
import { addIotCategoCapability, updateIotCategoCapability } from '@/api/iot/custom';
import { PlusOutlined, CloseOutlined, DeleteOutlined, EditOutlined, SaveOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next';
import jsonForm from '../components/jsonForm.vue';

const { message } = App.useApp();

// 向动态组件（object.vue/array.vue）透传，允许编辑JSON对象参数
provide('allowEditInEdit', true)
// 动态组件的 a-form-item name 需挂在 form.capabilityJson 下（与 a-form :model="form" 对齐）
provide('modelPath', ['capabilityJson'])

const title = computed(() => row && row.id ? "编辑能力" : "添加能力")
const show = defineModel("show")
const components = import.meta.glob("../components/dialog/*.vue", { eager: true });
const JsonModule = shallowRef(null);
const loading = ref(false);
const emit = defineEmits(["success"])
const { module, row, companyId } = defineProps(["module", "row", "companyId"])
const showEditModel = ref(false)
const jsonModuleRef = ref(null)
const editJson = ref({
    Name: "",
    Identifier: "",
    capabilityJsonKey: "int",
});

// 已有 Identifier/Name 说明是编辑已有参数（标识符必填，判断更可靠）
const editMode = computed(() => (editJson.value && (editJson.value.Identifier || editJson.value.Name)) ? "edit" : "add")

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
const dataTypeOptions = computed(() => [...dataTypeMap].map(([value, key]) => ({ value, label: key.DataType })))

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
    if (newval && row) {
        console.log(row, '展开时候的row')
        console.log(parseAbility(row.capabilityJson), "被还原的数据")
        const capabilityJson = parseAbility(row.capabilityJson)
        if (row.capabilityType != 1) {
            form.value.capabilityJsonKey = ""
        } else {
            changeDataType(capabilityJson.DataType);
        }

        form.value = {
            ...row,
            capabilityJsonKey: capabilityJson.DataType || capabilityJson.capabilityJsonKey || 'int',
            capabilityJson,
        }
        console.log(form.value, 'form.value')
    } else {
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
    console.log(e, dataType, components, '666s')
    let comp = components[`../components/dialog/${dataType.DataType}.vue`];
    console.log(comp, 'comp')
    if (comp) {
        // form.value.capabilityJson = JSON.parse(JSON.stringify(dataType))
        form.value.capabilityJson = {
            ...JSON.parse(JSON.stringify(dataType)),
            Name: form.value.capabilityJson.Name,
            Identifier: form.value.capabilityJson.Identifier,
        }
        JsonModule.value = comp.default
    }
}




function changeConfigType() {
    if (form.value.capabilityType == 1) {
        changeDataType(form.value.capabilityJsonKey);
    } else if (form.value.capabilityType == 2) {
        form.value.capabilityJson = {
            DataType: "",
            Name: "",
            Identifier: "",
            InputParam: {},
            OutputParam: {},
        }
    } else if (form.value.capabilityType == 3) {
        form.value.capabilityJson = {
            EventType: "info",
            Name: "",
            Identifier: "",
            OutputParam: {},
        }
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
    editMode.value = "edit"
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
        // 枚举等动态组件的自定义校验（仅 enum 通过 defineExpose 暴露，其它组件自动跳过）
        if (typeof jsonModuleRef.value?.validateEnum === 'function') {
            const ok = jsonModuleRef.value.validateEnum();
            if (!ok) {
                message.warning('请完整填写枚举配置');
                return;
            }
        }
        console.log(JSON.stringify(form.value.capabilityJson), 'form.value.capabilityJson原始数据')
        let result;
        if (row && row.id) {
            const params = {
                ...form.value,
                capabilityJsonKey: undefined, // 去除无用字段
                capabilityJson: stringIfyAbility(form.value.capabilityJson),
                id: row.id,
                capabilityName: form.value.capabilityJson.Name,
                identifier: form.value.capabilityJson.Identifier,
                descr: form.value.capabilityJson.Description,
            }
            result = await updateIotCategoCapability(params)
        } else {
            const params = {
                ...form.value,
                moduleId: module.id,
                companyId: companyId,
                capabilityJsonKey: undefined, // 去除无用字段
                capabilityJson: stringIfyAbility(form.value.capabilityJson),
                capabilityName: form.value.capabilityJson.Name,
                identifier: form.value.capabilityJson.Identifier,
                descr: form.value.capabilityJson.Description,
            }
            result = await addIotCategoCapability(params)
        }

        if (result.code === 0) {
            show.value = false;
            message.success(row && row.id ? "编辑能力项成功" : "新增能力项成功")
            emit("success")
        }
    } catch (error) {
        console.error('表单提交失败:', error);
    } finally {
        loading.value = false;
    }
}


</script>

<style lang="scss" scoped></style>
