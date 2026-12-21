<template>
    <a-drawer v-model:open="show" title="查看分组" :size="'40%'" placement="right">
        <a-spin :spinning="loading">
            <a-descriptions :column="1" bordered size="small" :items="descriptionsItems">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'productList'">
                        <a-table :data-source="info.productList || []" :columns="productColumns" bordered
                            :pagination="false" row-key="productId" size="small" />
                    </template>
                    <template v-else-if="item.key === 'produceOrderList'">
                        <a-table :data-source="info.produceOrderList || []" :columns="orderColumns" bordered
                            :pagination="false" row-key="produceOrderId" size="small" />
                    </template>
                    <template v-else-if="item.key === 'activateStatus'">
                        {{ info.activateStatus == 1 ? "已激活" : "未激活" }}
                    </template>
                    <template v-else-if="item.key === 'activeDate'">
                        {{ info.activateStartTime }} ~ {{ info.activateEndTime }}
                    </template>
                    <template v-else-if="item.key === 'activeArea'">
                        <a-tree class="w-full" :tree-data="activeAreaData" />
                    </template>
                    <template v-else>
                        {{ item.key === 'licenseRule' ? row.licenseRule : (item.key === 'desc' ? (row.desc || "-") : '') }}
                    </template>
                </template>
            </a-descriptions>
        </a-spin>
    </a-drawer>
</template>
<script setup>
// import productSelect from '@/components/select/productSelect.vue'
import { getDeviceGroupInfo } from '@/api/device/group';
import { ref, watch } from 'vue'
const activeAreaData = ref([
    { title: "中国", key: "china", children: [{ title: "北京", key: "beijing" }] }
])
const productColumns = [
    { key: 'productName', title: '产品名称', dataIndex: 'productName' },
    { key: 'productId', title: '产品ID', dataIndex: 'productId' },
]
const orderColumns = [
    { key: 'produceOrderName', title: '工单名称', dataIndex: 'produceOrderName' },
    { key: 'produceOrderId', title: '工单ID', dataIndex: 'produceOrderId' },
]
const descriptionsItems = [
    { key: 'productList', label: '已选产品' },
    { key: 'produceOrderList', label: '已选工单' },
    { key: 'licenseRule', label: '授权规则' },
    { key: 'activateStatus', label: '激活状态' },
    { key: 'activeDate', label: '激活日期' },
    { key: 'activeArea', label: '激活地区' },
    { key: 'desc', label: '分组描述' },
]
const show = defineModel('show')
const { row = {} } = defineProps(['row']);
const info = ref({})
const loading = ref(true);
watch(show, (newval) => {
    if (newval) {
        getInfo();
    }
})
const submit = () => {
    console.log(row.value)
}
const rules = {
    groupName: [{ required: true, message: '请输入分组名称', trigger: 'blur' }],
    // groupCode: [{ required: true, message: '请输入分组编码', trigger: 'blur' }],
    // groupMethod: [{ required: true, message: '请选择分组方式', trigger: 'blur' }],
    // productId: [{ required: true, message: '请选择产品', trigger: 'blur' }],
    // orderId: [{ required: true, message: '请选择工单', trigger: 'blur' }],
    // licenseRule: [{ required: true, message: '请输入授权规则', trigger: 'blur' }],
    // activeStatus: [{ required: true, message: '请选择激活状态', trigger: 'blur' }],
}


const formRef = ref(null)
async function getInfo() {
    try {
        loading.value = true
        const result = await getDeviceGroupInfo(row.id)
        if (result.code == 0) {
            info.value = result.data || {};
        }
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
}
</script>
<style scoped></style>
