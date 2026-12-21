<template>
    <div>
        <a-table bordered :data-source="selectedList" :columns="columns" row-key="id" :pagination="false">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'capabilityType'">
                    {{ getConfigType(record.capabilityType) }}
                </template>
                <template v-else-if="column.key === 'dataType'">
                    {{ (record && getDataType(record)) || '-' }}
                </template>
                <template v-else-if="column.key === 'definition'">
                    <template v-if="parseAbilityDefinitionStatus(record) === 'tag'">
                        <a-space wrap>
                            <a-tag v-for="item in parseAbilityDefinition(record)" :key="item" color="default">{{ item }}</a-tag>
                        </a-space>
                    </template>
                    <template v-else-if="parseAbilityDefinitionStatus(record) === 'text'">
                        {{ parseAbilityDefinition(record) }}
                    </template>
                </template>
                <template v-else-if="column.key === 'moduleName'">
                    {{ getStandardModuleName(record) }}
                </template>
                <template v-else-if="column.key === 'action'">
                    <slot name="action" :record="record"></slot>
                </template>
            </template>
        </a-table>
    </div>
</template>

<script setup>
import { useIotCategoryNameStore } from '@/stores/IotCategortyNameMap.js';
import { parseAbility } from '../capability/components/dialog/enmu';
const selectedList = defineModel('selectedList')
const { categoryId } = defineProps(['categoryId']);

const categoryStore = useIotCategoryNameStore();

const columns = [
    { key: 'capabilityType', title: '类型', dataIndex: 'capabilityType', width: 60 },
    { key: 'capabilityName', title: '能力名称', dataIndex: 'capabilityName' },
    { key: 'identifier', title: '能力标识', dataIndex: 'identifier' },
    { key: 'dataType', title: '数据类型' },
    { key: 'definition', title: '数据定义' },
    { key: 'descr', title: '描述', dataIndex: 'descr' },
    { key: 'moduleName', title: '所属模块' },
    { key: 'action', title: '操作' },
];

function getConfigType(capabilityType) {
    const kv = {
        1: "属性",
        2: "服务",
        3: "事件"
    }
    return kv[capabilityType] || "-"
}

function getDataType(row) {
    try {
        if (!row.capabilityJson) return "-"
        const capabilityJson = JSON.parse(row.capabilityJson)
        const kv = {
            int: "Int(数字)",
            boolean: "Boolean(布尔)",
            string: "String(字符串)",
            object: "Object(对象)",
            array: "Array(数组)",
            enum: "Enum(枚举)",
        }
        return kv[capabilityJson.DataType] || "-"
    } catch (e) {
        console.log("json解析失败", e)
        return "-"
    }

}

function getStandardModuleName(row) {
    return categoryStore.getModuleName(categoryId, row.moduleId) || "-"
}


function parseAbilityDefinitionStatus(row) {
    const capabilityJson = parseAbility(row.capabilityJson)
    if (["boolean", "enum"].includes(capabilityJson.DataType)) return "tag";
    if (["object", "string", "int", "array"].includes(capabilityJson.DataType)) return "text";
}

function parseAbilityDefinition(row) {
    const capabilityJson = parseAbility(row.capabilityJson);
    if (["boolean", "enum"].includes(capabilityJson.DataType)) {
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

</script>
