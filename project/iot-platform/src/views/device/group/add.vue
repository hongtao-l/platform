<template>
    <a-drawer v-model:open="show" title="添加分组" :size="'45%'" placement="right">
        <a-form :model="form" ref="formRef" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }"
            class="pr-50" :rules="rules">
            <a-form-item label="分组名称" name="name">
                <a-input v-model:value="form.name" placeholder="请输入分组名称"></a-input>
            </a-form-item>
            <a-form-item label="分组描述" name="groupDesc">
                <a-textarea v-model:value="form.groupDesc" placeholder="请输入分组描述"></a-textarea>
            </a-form-item>
            <a-form-item label="分组方式" name="importType">
                <a-radio-group v-model:value="form.importType" :options="importTypeOptions" />
            </a-form-item>
            <template v-if="form.importType === 1">
                <a-form-item>
                    <a-button type="primary" @click="showAddFooter = true"><template #icon><PlusOutlined /></template>添加产品</a-button>
                </a-form-item>
                <a-form-item>
                    <a-table :data-source="form.produceOrder" :columns="productColumns" bordered
                        :pagination="false" row-key="productId" :scroll="{ x: 640 }">
                        <template #bodyCell="{ column, row, index }">
                            <template v-if="column.key === 'product'">
                                <div>{{ row.productName }}</div>
                                <div class="text-gray-500 text-sm">ID: {{ row.productId }}</div>
                            </template>
                            <template v-else-if="column.key === 'order'">
                                <div v-for="order in row.list" :key="order.orderId" class="mb-1">
                                    <a-tag color="default" class="mr-1">{{ order.orderName }}</a-tag>
                                </div>
                            </template>
                            <template v-else-if="column.key === 'action'">
                                <a-button type="link" danger size="small" @click="removeProduct(index)"><template #icon><DeleteOutlined /></template>删除</a-button>
                            </template>
                        </template>
                        <template #footer>
                            <div v-if="showAddFooter" class="flex p-12 justify-around">
                                <productSelect v-model="addFooterForm.productId" @change="getOrderList" />
                                <a-select class="ml-16 mr-16" v-model:value="addFooterForm.list" mode="multiple"
                                    style="min-width: 200px" placeholder="请选择工单" :options="orderOptions" />
                                <a-button type="primary" @click="pushList"><template #icon><PlusOutlined /></template>添加</a-button>
                                <a-button @click="showAddFooter = false"><template #icon><CloseOutlined /></template>取消</a-button>
                            </div>
                        </template>
                    </a-table>
                </a-form-item>
                <a-form-item label="授权规则" name="licenseRule">
                    <a-input v-model:value="form.licenseRule" placeholder="此处指授权码的自定义3位"></a-input>
                </a-form-item>
                <a-form-item label="激活状态" name="activateStatus">
                    <a-select v-model:value="form.activateStatus" placeholder="请选择激活状态"
                        :options="activateStatusOptions" />
                </a-form-item>
                <a-form-item label="激活日期" name="activeDate">
                    <a-range-picker value-format="X" v-model:value="form.activeDate" />
                </a-form-item>
                <a-form-item label="激活地区" name="activateArea">
                    <div class="w-full flex flex-col">
                        <a-radio-group v-model:value="form.activeAreaType" :options="activeAreaTypeOptions" />
                        <a-tree-select v-model:value="form.activateArea" placeholder="请选择激活地区" :tree-data="activeAreaData"
                            tree-checkable multiple v-if="form.activeAreaType === 1" />
                    </div>
                </a-form-item>
            </template>
            <template v-else>
                <a-alert type="info" :closable="false" show-icon class="mb-24">
                    <template #title>
                        单次支持最大支持导入5000台，增量添加，License重复会自动过滤。
                    </template>
                </a-alert>
                <a-form-item name="url">
                    <div class="flex flex-col flex-1">
                        <uploadOnceFile accept=".xls,.xlsx" v-model="form.url">
                            <a-button type="link" class="ml-16">
                                <template #icon><DownloadOutlined /></template>
                                下载模板
                            </a-button>
                            <template #tip>
                                <div class="color-#999 text-12">支持扩展名:.xls、xlsx</div>
                            </template>
                        </uploadOnceFile>
                    </div>
                </a-form-item>

            </template>
        </a-form>
        <template #footer>
            <div class="drawer-footer">
                <a-button @click="close">
                    <template #icon><CloseOutlined /></template>
                    取消
                </a-button>
                <a-button class="ml-12" type="primary" @click="submit" :loading="submitLoading">
                    <template #icon><SaveOutlined /></template>
                    保存
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>
<script setup>
import { getProduceOrderAll } from '@/api/production/order'
import { addDeviceGroup } from '@/api/device/group'
import productSelect from '@/components/select/productSelect.vue'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import { ref, watch, nextTick, computed } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, CloseOutlined } from '@antdv-next/icons'
const { message } = App.useApp()
const activeAreaData = ref([
    { title: "中国", value: "china", children: [{ title: "北京", value: "beijing" }] }
])

const importTypeOptions = [
    { label: "按条件导入", value: 1 },
    { label: "自定义导入", value: 2 },
]
const activateStatusOptions = [
    { label: "全部", value: 0 },
    { label: "已激活", value: 1 },
    { label: "未激活", value: 2 },
]
const activeAreaTypeOptions = [
    { label: "国内", value: 0 },
    { label: "设置区域", value: 1 },
]
const productColumns = [
    { key: 'product', title: '选择产品', width: 150 },
    { key: 'order', title: '选择工单', width: 200 },
    { key: 'action', title: '操作', width: 80, align: 'center' },
]
const orderOptions = computed(() => orderList.value.map(item => ({ label: item.orderName, value: item.orderId })))

const show = defineModel('show')
const { region = { region: "1", name: "国内" } } = defineProps(['region']);

const emit = defineEmits(['success'])

const submitLoading = ref(false)
const addFooterForm = ref({
    product: null,
    productId: "",
    list: [],
})
watch(() => region, initRegionList, { immediate: true })
const showAddFooter = ref(false)
const submit = async () => {
    try {
        // 表单验证
        await formRef.value.validate()

        submitLoading.value = true

        // 准备提交数据
        const submitData = {
            name: form.value.name,
            desc: form.value.groupDesc,
            importType: form.value.importType
        }

        // 根据分组方式添加不同的参数
        if (form.value.importType === 1) {
            // 自定义导入
            submitData.produceOrder = JSON.stringify(form.value.produceOrder);
            submitData.licenseRule = form.value.licenseRule
            submitData.activateStatus = form.value.activateStatus
            submitData.activateStartTime = form.value.activeDate?.[0]
            submitData.activateEndTime = form.value.activeDate?.[1]
            submitData.activateArea = JSON.stringify(form.value.activateArea)
            submitData.activateAreaType = form.value.activeAreaType
        } else {
            // 按条件导入
            submitData.url = form.value.url
        }
        submitData.region = region.region
        const result = await addDeviceGroup(submitData)

        if (result.code === 0) {
            message.success('添加分组成功')
            close()
            emit('success')
        } else {
            message.error(result.message || '添加分组失败')
        }
    } catch (error) {
        console.error('添加分组失败:', error)
    } finally {
        submitLoading.value = false
    }
}
async function initRegionList() {

}
const loadingOrder = ref(false)
const orderList = ref([]);
async function getOrderList(productId, row) {
    try {
        loadingOrder.value = true
        addFooterForm.value.product = {
            productName: row.productName,
            productId: row.productId
        }
        // 分组只能按真实工单绑定，默认排除虚拟工单（is_virtual=1 的历史迁移虚拟工单）
        const result = await getProduceOrderAll({ productId })
        if (result.code === 0) {
            orderList.value = result.data || [];
        }
    } finally {
        loadingOrder.value = false
    }
}

function pushList() {
    // 验证是否选择了产品和工单
    if (!addFooterForm.value.productId) {
        message.warning('请选择产品')
        return
    }

    if (!addFooterForm.value.list || addFooterForm.value.list.length === 0) {
        message.warning('请选择工单')
        return
    }

    // 构建数据格式
    const newItem = {
        productId: addFooterForm.value.productId,
        productName: addFooterForm.value.product?.productName || '',
        list: orderList.value.filter(e=>{
            return addFooterForm.value.list.includes(e.orderId)
        })
    }

    // 检查是否已存在相同产品
    const existingIndex = form.value.produceOrder.findIndex(item => item.productId === newItem.productId)

    if (existingIndex !== -1) {
        // 如果产品已存在，合并工单列表
        const existingOrderIds = form.value.produceOrder[existingIndex].list.map(item => item.orderId)
        const newOrders = newItem.list.filter(order => !existingOrderIds.includes(order.orderId))

        if (newOrders.length > 0) {
            form.value.produceOrder[existingIndex].list.push(...newOrders)
            message.success('工单添加成功')
        } else {
            message.warning('选择的工单已存在')
        }
    } else {
        // 添加新产品和工单
        form.value.produceOrder.push(newItem)
        message.success('产品和工单添加成功')
    }

    // 重置添加表单
    addFooterForm.value = {
        product: null,
        productId: "",
        list: [],
    }

    // 隐藏添加区域
    showAddFooter.value = false
}

// 删除产品
function removeProduct(index) {
    form.value.produceOrder.splice(index, 1)
    message.success('删除成功')
}
const rules = {
    name: [{ required: true, message: '请输入分组名称', trigger: 'blur' }],
    importType: [{ required: true, message: '请选择分组方式', trigger: 'change' }],

    url: [{
        required: true,
        message: '请上传文件',
        trigger: 'change',
        validator: (rule, value) => {
            if (form.value.importType === 1 && !value) {
                return Promise.reject(new Error('请上传文件'))
            }
            return Promise.resolve()
        }
    }]
}


const formRef = ref(null)
const form = ref({
    name: '',
    groupCode: '',
    importType: 2,
    produceOrder: [],
    licenseRule: '',
    activateStatus: 0,
    activeDate: [],
    activateArea: [],
    activeAreaType: 1,
    groupDesc: '',
    url: ''
})

watch(show, (newVal) => {
    if (newVal) {
        nextTick(() => {
            formRef.value?.resetFields()
            // 重置表单数据到初始状态
            Object.assign(form.value, {
                name: '',
                groupCode: '',
                importType: 2,
                produceOrder: [],
                licenseRule: '',
                activateStatus: 0,
                activeDate: [],
                activateArea: [],
                activeAreaType: 1,
                groupDesc: '',
                url: ''
            })
        })
    }
})

const close = () => {
    show.value = false
}
</script>
<style scoped>
.text-gray-500 {
    color: #6b7280;
}

.text-sm {
    font-size: 12px;
}

.drawer-footer {
    display: flex;
    justify-content: flex-end;
}
</style>
