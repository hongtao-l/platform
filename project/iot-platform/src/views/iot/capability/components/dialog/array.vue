<template>
    <a-form-item label="元素个数" name="ElementCount" :rules="[rules.ElementCount]" required>
        <a-input-number v-model:value="json.ElementCount" :precision="0" :min="1" :max="1000" placeholder="请输入数组元素个数" />
    </a-form-item>
    <a-form-item label="元素类型" :name="[...modelPath, 'ElementType']" :rules="[rules.ElementType]" required>
        <a-select v-model:value="json.ElementType" :options="elementTypeOptions" @change="handleElementTypeChange" />
    </a-form-item>
    <template v-if="json.ElementType === 'object'">
        <a-form-item label="结构体字段" name="Object" :rules="[rules.Object]">
            <a-space direction="vertical" :size="8" style="width: 100%">
                <div v-for="(item, key) in safeObject" class="flex" :key="key">
                    <a-input disabled :value="item.Identifier" style="width:200px">
                        <template #addon-before>{{ item.Name }}</template>
                    </a-input>
                    <span class="pl-14 pr-14">~</span>
                    <a-space>
                        <a-input disabled :value="getDataType(item.capabilityJsonKey)" style="width:200px">
                            <template #addon-before>类型</template>
                        </a-input>
                        <a-button type="link" @click="editRow(item, key)"><template #icon><EditOutlined /></template>编辑</a-button>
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
    </template>
    <a-form-item label="默认值" :name="[...modelPath, 'DefaultValue']" :rules="[rules.DefaultValue]">
        <a-textarea :rows="3" v-model:value="json.DefaultValue" placeholder="请输入默认值" style="width: 400px" />
    </a-form-item>
    <jsonForm
        v-model:show="show"
        :objectKeys="identifierSet"
        :objectIdentifier="nameSet"
        v-model:json="editJSON"
        @success="success"
        :mode="mode"
        :noArray="true"
        :allowEditInEdit="allowEditInEdit"
    />
</template>

<script setup>
import jsonForm from "../jsonForm.vue"
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@antdv-next/icons'
import { getDataType } from "./enmu"
import { computed, ref, inject } from "vue"

const allowEditInEdit = inject('allowEditInEdit', false)

const json = defineModel("json")
const modelPath = inject('modelPath', [])
const editJSON = ref({})
const mode = ref('add')
const show = ref(false)

const elementTypeOptions = [
    { value: 'int', label: 'Int(数字)' },
    { value: 'string', label: 'String(字符串)' },
    { value: 'object', label: 'Object(对象)' },
]

// 内存缓存：切离 object 时保留字段列表，切回来时恢复
const cachedObjectFields = ref([])

// 兼容 Object 为数组或对象的情况
const safeObject = computed(() => {
    const obj = json.value?.Object
    if (!obj) return []
    if (Array.isArray(obj)) return obj
    if (typeof obj === 'object') return Object.entries(obj).map(([k, v]) => ({ ...v, _key: k || v.Identifier }))
    return []
})

const identifierSet = computed(() => {
    const set = new Set()
    const items = safeObject.value
    for (const item of items) {
        if (item.Identifier) set.add(item.Identifier)
    }
    return set
})

const nameSet = computed(() => {
    const set = new Set()
    const items = safeObject.value
    for (const item of items) {
        if (item.Name) set.add(item.Name)
    }
    return set
})

function handleElementTypeChange(newType) {
    if (newType !== 'object') {
        // 离开 object：先缓存当前字段列表，再清空 Object
        const current = json.value.Object
        if (current) {
            if (Array.isArray(current) && current.length > 0) {
                cachedObjectFields.value = JSON.parse(JSON.stringify(current))
            } else if (typeof current === 'object' && Object.keys(current).length > 0) {
                cachedObjectFields.value = Object.values(JSON.parse(JSON.stringify(current)))
            }
        }
        json.value.Object = {}
    } else {
        // 切回 object：恢复缓存的字段列表
        if (cachedObjectFields.value.length > 0) {
            json.value.Object = JSON.parse(JSON.stringify(cachedObjectFields.value))
        } else {
            json.value.Object = []
        }
    }
}

function addChild() {
    mode.value = 'add'
    editJSON.value = {
        Name: "",
        Identifier: "",
        capabilityJsonKey: "int",
        AccessMode: "rw",
        DefaultValue: "0"
    }
    show.value = true
}

function editRow(item) {
    mode.value = 'edit'
    editJSON.value = JSON.parse(JSON.stringify(item))
    show.value = true
}

function deleteRow(key) {
    if (Array.isArray(json.value.Object)) {
        json.value.Object.splice(key, 1)
    } else {
        delete json.value.Object[key]
    }
}

function success(e) {
    if (!json.value.Object || typeof json.value.Object !== 'object' || json.value.Object instanceof Array === false) {
        // 确保 Object 是数组格式（前端编辑器用数组展示）
        if (!Array.isArray(json.value.Object)) {
            const arr = []
            if (typeof json.value.Object === 'object' && json.value.Object) {
                for (const k in json.value.Object) {
                    if (Object.prototype.hasOwnProperty.call(json.value.Object, k)) {
                        arr.push(json.value.Object[k])
                    }
                }
            }
            json.value.Object = arr
        }
    }
    if (mode.value === 'add') {
        if (!Array.isArray(json.value.Object)) json.value.Object = []
        json.value.Object.push(e)
    } else {
        const arr = Array.isArray(json.value.Object) ? json.value.Object : []
        const idx = arr.findIndex(v => v.Identifier === editJSON.value.Identifier)
        if (idx >= 0) {
            arr[idx] = e
        } else {
            arr.push(e)
        }
        json.value.Object = arr
    }
    // 同步更新缓存
    if (Array.isArray(json.value.Object)) {
        cachedObjectFields.value = JSON.parse(JSON.stringify(json.value.Object))
    }
}

const rules = {
    ElementCount: {
        required: true,
        validator: (_, value) => {
            if (json.value.ElementCount === null || json.value.ElementCount === undefined) {
                return Promise.reject(new Error("请输入元素个数"))
            }
            return Promise.resolve()
        },
        trigger: 'blur'
    },
    ElementType: {
        required: true,
        validator: (_, value) => {
            if (!json.value.ElementType) {
                return Promise.reject(new Error("请选择元素类型"))
            }
            return Promise.resolve()
        },
        trigger: 'change'
    },
    Object: {
        required: true,
        validator: (_, value) => {
            if (json.value.ElementType === 'object') {
                const obj = json.value.Object
                if (!obj || (Array.isArray(obj) ? obj.length === 0 : Object.keys(obj).length === 0)) {
                    return Promise.reject(new Error("请至少添加一个结构体字段"))
                }
            }
            return Promise.resolve()
        },
        trigger: 'change'
    },
    DefaultValue: {
        validator: (_, value) => {
            const raw = json.value.DefaultValue
            // 空值不校验
            if (!raw && raw !== 0) return Promise.resolve()
            // 解析 JSON
            let parsed
            try {
                parsed = JSON.parse(raw)
            } catch {
                return Promise.reject(new Error("默认值必须是合法的 JSON 数组，例如 []"))
            }
            if (!Array.isArray(parsed)) {
                return Promise.reject(new Error("默认值必须是数组格式，例如 []"))
            }
            const count = json.value.ElementCount
            const type = json.value.ElementType
            // 校验元素个数：ElementCount 为上限，默认值元素数量不能超过该上限
            if (count != null && parsed.length > count) {
                return Promise.reject(new Error(`元素个数不能超过 ${count}，当前为 ${parsed.length}`))
            }
            // 校验元素类型
            if (type === 'int') {
                const bad = parsed.find(el => typeof el !== 'number')
                if (bad !== undefined) {
                    return Promise.reject(new Error("元素类型为 Int，数组每个元素必须是数值，例如 [1, 2]"))
                }
            } else if (type === 'string') {
                const bad = parsed.find(el => typeof el !== 'string')
                if (bad !== undefined) {
                    return Promise.reject(new Error("元素类型为 String，数组每个元素必须是字符串，例如 [\"a\", \"b\"]"))
                }
            } else if (type === 'object') {
                const bad = parsed.find(el => typeof el !== 'object' || el === null || Array.isArray(el))
                if (bad !== undefined) {
                    return Promise.reject(new Error("元素类型为 Object，数组每个元素必须是对象，例如 [{\"key\":\"value\"}]"))
                }
                // 校验每个元素的 key 必须与 Object 字段定义完全一致（不多不少，一一对应）
                const validKeys = identifierSet.value
                if (validKeys.size > 0) {
                    for (let i = 0; i < parsed.length; i++) {
                        const el = parsed[i]
                        const elKeys = Object.keys(el)
                        // 检查是否有未定义的 key
                        const invalidKey = elKeys.find(k => !validKeys.has(k))
                        if (invalidKey !== undefined) {
                            return Promise.reject(new Error(`第 ${i + 1} 个元素存在未定义的字段 "${invalidKey}"，合法字段为：${[...validKeys].join('、')}`))
                        }
                        // 检查是否缺少必须的 key
                        const missingKey = [...validKeys].find(k => !Object.prototype.hasOwnProperty.call(el, k))
                        if (missingKey !== undefined) {
                            return Promise.reject(new Error(`第 ${i + 1} 个元素缺少必须字段 "${missingKey}"，所有字段为：${[...validKeys].join('、')}`))
                        }
                    }
                }
            }
            return Promise.resolve()
        },
        trigger: 'blur'
    }
}
</script>
<style scoped>
.pl-14 { padding-left: 14px; }
.pr-14 { padding-right: 14px; }
</style>
