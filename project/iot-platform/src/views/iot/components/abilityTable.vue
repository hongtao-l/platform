<template>
    <div>
        <a-table :data-source="selectedList" :columns="columns" bordered :pagination="false"
            :scroll="{ x: 800 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'capabilityType'">{{ getConfigType(record.capabilityType) }}</template>
                <template v-else-if="column.key === 'dataType'">{{ getDataType(record) }}</template>
                <template v-else-if="column.key === 'definition'">
                    <template v-if="parseAbilityDefinitionStatus(record) === 'tag'">
                        <a-space wrap>
                            <a-tag v-for="item in parseAbilityDefinition(record)" :key="item">{{ item }}</a-tag>
                        </a-space>
                    </template>
                    <template v-if="parseAbilityDefinitionStatus(record) === 'text'">
                        {{ parseAbilityDefinition(record) }}
                    </template>
                </template>
                <template v-else-if="column.key === 'module'">
                    {{ getStandardModuleName(record) }}
                </template>
                <template v-else-if="column.key === 'action' && !preview">
                    <a-space>
                        <a-button type="link" size="small" @click="editRowFn(record)">
                            <template #icon><EditOutlined /></template>编辑
                        </a-button>
                        <a-button type="link" size="small" danger @click="deleteRow(record)">
                            <template #icon><DeleteOutlined /></template>删除
                        </a-button>
                    </a-space>
                </template>
            </template>
        </a-table>
        <editAbility v-model:show="showEditModel" :edit="editData" @success="success" />
    </div>
</template>

<script setup>
import { useIotCategoryNameStore } from '@/stores/IotCategortyNameMap.js'
import { ref, computed } from 'vue'
import { EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { parseAbility, stringIfyAbility } from '../capability/components/dialog/enmu';
import editAbility from '../capability/components/editAbility.vue';
const selectedList = defineModel('selectedList')
const emit = defineEmits(["delete"])
const { categoryId, preview = false } = defineProps(['categoryId', 'preview']);
const categoryStore = useIotCategoryNameStore();
const showEditModel = ref(false);
const editData = ref(null);
const editRow = ref();
function getConfigType(capabilityType) {
    const kv = {
        1: "属性",
        2: "服务",
        3: "事件"
    }
    return kv[capabilityType] || "-"
}

function getDataType(row) {
    const capabilityJson = JSON.parse(row.capabilityJson)
    const kv = {
        int: "Int(数字)",
        // event: "Event(事件)",
        // service: "Service(服务)",
        boolean: "Boolean(布尔)",
        string: "String(字符串)",
        object: "Object(对象)",
        array: "Array(数组)",
        enum: "Enum(枚举)",
    }
    return kv[capabilityJson.DataType] || "-"
}

function getStandardModuleName(row) {
    return categoryStore.getModuleName(categoryId, row.moduleId) || "-"
}


function editRowFn(row) {
    const capabilityJson = parseAbility(row.capabilityJson)
    // 准备完整的 edit 对象传递给 editAbility 组件
    editData.value = {
        ...row,
        capabilityJson
    };
    editRow.value = row
    showEditModel.value = true
}
function success(params) {
    console.log(params, '我是params')
    selectedList.value = selectedList.value.map(item => {
        if (item.capabilityId === editRow.value.capabilityId) {
            const newItem = {
                ...editRow.value,
                capabilityJson: params.capabilityJson,
                capabilityName: params.capabilityName,
                identifier: params.identifier,
                descr: params.descr,
                capabilityType: params.capabilityType
            }
            console.log(newItem)
            return newItem
        }
        return item
    })

}

function deleteRow(row) {
    selectedList.value = selectedList.value.filter(item => item.capabilityId !== row.capabilityId)
    emit("delete", row);
}

function parseAbilityDefinitionStatus(row) {
    const capabilityJson = parseAbility(row.capabilityJson)
    if (["enum", "boolean"].includes(capabilityJson.DataType)) return "tag";
    if (["int", "string", "array"].includes(capabilityJson.DataType)) return "text";
}

function parseAbilityDefinition(row) {
    const capabilityJson = parseAbility(row.capabilityJson);
    if (['enum', "boolean"].includes(capabilityJson.DataType)) {
        return capabilityJson.Enum.map(item => `${item.Name}-${item.Value}`);
    }

    if (capabilityJson.DataType == "int") {
        return `取值范围: ${capabilityJson.Min} - ${capabilityJson.Max}`;
    }
    if (capabilityJson.DataType == "string") {
        return `数据长度: ${capabilityJson.Limit}`;
    }
    if (capabilityJson.DataType == "array") {
        const typeLabel = { int: "Int", string: "String", object: "Object" }[capabilityJson.ElementType] || capabilityJson.ElementType;
        return `元素${typeLabel}, 最大${capabilityJson.ElementCount || "-"}项`;
    }
}

const columns = computed(() => [
    { title: '类型', key: 'capabilityType', dataIndex: 'capabilityType', width: 80 },
    { title: '能力名称', dataIndex: 'capabilityName', key: 'capabilityName', width: 140 },
    { title: '能力标识', dataIndex: 'identifier', key: 'identifier', width: 140 },
    { title: '数据类型', key: 'dataType', width: 120 },
    { title: '数据定义', key: 'definition', width: 160 },
    { title: '描述', dataIndex: 'descr', key: 'descr', width: 120 },
    { title: '所属模块', key: 'module', width: 120 },
    { title: '操作', key: 'action', width: 140 },
])
</script>
