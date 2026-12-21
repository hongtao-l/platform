<template>
    <a-form-item label="JSON对象" :name="[...modelPath, 'Object']" :rules="[rules.Object]">
        <a-space direction="vertical" :size="8" style="width: 100%">
            <div v-for="(item, key) in json.Object" class="flex" :key="key">
                <a-input disabled :value="item.Identifier" style="width:200px">
                    <template #addon-before>{{ item.Name }}</template>
                </a-input>
                <span class="pl-14 pr-14">~</span>
                <a-space>
                    <a-input disabled :value="getDataType(item.capabilityJsonKey)" style="width:200px">
                        <template #addon-before>类型</template>
                    </a-input>
                    <a-button type="link" @click="editRow(item, index)"><template #icon><EditOutlined /></template>编辑</a-button>
                    <a-button type="link" danger @click="deleteRow(key)"><template #icon><DeleteOutlined /></template>删除</a-button>
                </a-space>
            </div>
            <a-button type="link" @click="addChild">
                <template #icon>
                    <PlusOutlined />
                </template>
                新增参数
            </a-button>
        </a-space>
    </a-form-item>
    <jsonForm v-model:show="show" :objectKeys="identifierSet" :objectIdentifier="nameSet" v-model:json="editJSON" @success="success" :mode="mode" :noArray="true" :allowEditInEdit="allowEditInEdit" />
</template>

<script setup>
import jsonForm from "../jsonForm.vue"
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@antdv-next/icons'
import { getDataType } from "./enmu";
import { computed, ref, watch, inject } from "vue";

const allowEditInEdit = inject('allowEditInEdit', false)

const json = defineModel("json");
const modelPath = inject('modelPath', [])
const editJSON = ref({})
let index = 0;
const mode = ref('add')
const show = ref(false)

// 修正历史错误数据：将以 Name 为 key 的 Object 重建为以 Identifier 为 key
watch(() => json.value?.Object, (obj) => {
    if (!obj || typeof obj !== 'object') return;
    let needFix = false;
    for (const key in obj) {
        if (obj[key]?.Identifier && key !== obj[key].Identifier) {
            needFix = true;
            break;
        }
    }
    if (needFix) {
        const fixed = {};
        for (const key in obj) {
            const item = obj[key];
            fixed[item.Identifier || key] = item;
        }
        json.value.Object = fixed;
    }
}, { deep: true })
const rules = {
    Object: {
        required: true,
        validator: (_, value) => {
            if (Object.keys(json.value.Object).length <= 0) {
                return Promise.reject(new Error("请添加json属性值"))
            }
            return Promise.resolve()
        },
        trigger: 'change'
    },
    AccessMode: {
        required: true,
        validator: (_, value) => {
            if (!json.value.AccessMode) return Promise.reject(new Error("请选择读写类型"))
            return Promise.resolve()
        },
        trigger: 'change'
    }
}

function addChild() {
    const edit = {
        Name: "",
        Identifier: "",
        capabilityJsonKey: "int",
        AccessMode: "rw",
        DefaultValue: "0"
    }
    mode.value = 'add'
    editJSON.value = JSON.parse(JSON.stringify(edit));
    show.value = true
}

async function editRow(item, i) {
    mode.value = 'edit'
    index = i
    editJSON.value = JSON.parse(JSON.stringify(item));
    console.log(editJSON.value, '我是item')

    show.value = true
}

const identifierSet = computed(()=> {
    const set = new Set();
    for (const key in json.value.Object) {
        set.add(json.value.Object[key].Identifier);
    }
    return set;
})
const nameSet = computed(()=> {
    const set = new Set();
    for (const key in json.value.Object) {
        set.add(json.value.Object[key].Name);
    }
    return set;
})
function success(e) {
    if (mode.value == 'add') {
        json.value.Object[e.Identifier] = e
    } else {
        // 编辑模式下，如果 Identifier 变更，需要删除旧 key
        const oldItem = Object.entries(json.value.Object).find(([k, v]) => v.Identifier === editJSON.value.Identifier && k !== e.Identifier);
        if (oldItem) {
            delete json.value.Object[oldItem[0]];
        }
        json.value.Object[e.Identifier] = e
    }
}
function deleteRow(e) {
    delete json.value.Object[e]
}
</script>
<style scoped>
.pl-14 { padding-left: 14px; }
.pr-14 { padding-right: 14px; }
</style>
