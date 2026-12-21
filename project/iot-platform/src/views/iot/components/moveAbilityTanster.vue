<template>
    <a-modal v-model:open="show" title="添加能力" :width="1000">
        <slot name="header"></slot>
        <a-transfer :titles="['未添加能力', '已添加能力']" v-model:target-keys="selectValue" show-search
            :filter-option="filterOption" :data-source="data" :row-key="(record) => record.capabilityId"
            :styles="{ section: { width: '430px', minHeight: '380px' } }"
            class="transfer-table">
            <template #render="record">
                <div class="flex flex-col checkItem">
                    <div class="flex items-center h-30">
                        <span class="mr-8">{{ record.capabilityName }}</span>
                        <a-tag>{{ getConfigType(record.capabilityType) }}</a-tag>
                    </div>
                    <div class="flex items-center gap-12 h-30">
                        <div class="text-12">能力标识:{{ record.identifier }}</div>
                        <div class="text-12">数据类型:{{ getDataType(record) }}</div>
                    </div>
                </div>
            </template>
        </a-transfer>
        <template #footer>
            <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" @click="confirm"><template #icon><CheckOutlined /></template>确定</a-button>
        </template>
    </a-modal>
</template>

<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

const show = defineModel("show", { default: false });
const props = defineProps({ noSelectData: { type: Array, default: () => [] } });
const selectData = defineModel("selectData", { default: () => [] });
const data = computed(() => {
    // 合并后去重，保证id唯一
    const map = new Map();
    [...props.noSelectData, ...selectData.value].forEach(item => {
        map.set(item.capabilityId, item);
    });
    return Array.from(map.values());
});
const selectValue = ref([]);
watch(() => show.value, (newVal) => {
    if (newVal) {
        selectValue.value = selectData.value.map(e => e.capabilityId);
    }
});
function filterOption(inputValue, option) {
    return option.capabilityName.includes(inputValue);
}
function confirm() {
    selectData.value = data.value.filter(e => {
        return selectValue.value.includes(e.capabilityId)
    });
    show.value = false;
}

function getDataType(row) {
    let capabilityJson
    try { capabilityJson = JSON.parse(row.capabilityJson) } catch { return '-' }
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
function getConfigType(capabilityType) {
    const kv = {
        1: "属性",
        2: "服务",
        3: "事件"
    }
    return kv[capabilityType] || "-"
}

</script>

<style scoped lang="scss">
.transfer-table {
    width: 100%;
    display: flex;
    justify-content: center;

    :deep(.ant-transfer-section) {
        flex: none;
        border-radius: 8px;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
        transition: box-shadow 0.2s;
    }

    :deep(.ant-transfer-list-header) {
        background: #fafafa;
        font-weight: 500;
    }

    :deep(.ant-transfer-list-search) {
        margin: 12px 12px 4px;
    }

    :deep(.ant-transfer-list-body) {
        padding-bottom: 4px;
    }

    :deep(.ant-transfer-content-item) {
        padding: 10px 12px;
        border-bottom: 1px solid #f0f0f0;
        transition: background 0.15s;

        &:hover {
            background: #f5f5f5;
        }
    }

    :deep(.ant-transfer-content-item-checked) {
        background: #e6f4ff;

        &:hover {
            background: #bae0ff;
        }
    }

    :deep(.checkItem) {
        width: 100%;

        .h-30 {
            line-height: 30px;
        }

        .text-12 {
            font-size: 12px;
            color: #909399;
        }
    }
}
</style>
