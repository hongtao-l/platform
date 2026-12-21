<!--  基本信息卡片 -->
<script setup>
import { EditOutlined, CloseOutlined, CheckOutlined } from "@antdv-next/icons"
import { App } from "antdv-next"
import { ref, computed } from "vue"
import { getProductAudits, updateProduct, updateProductLicensePrice } from "@/api/productManage/product"

const { message } = App.useApp()

const props = defineProps({
    product: { type: Object, default: () => ({}) }
})
const emit = defineEmits(["refresh"])

// 状态配置（状态2"可发布"已废弃）
const statusMap = {
    1: { text: "开发中", color: "default" },
    3: { text: "发布中", color: "warning" },
    4: { text: "已发布", color: "success" },
    5: { text: "发布失败", color: "red" },
}
const getStatusText = (s) => statusMap[s]?.text || "-"
const getStatusColor = (s) => statusMap[s]?.color || "default"

// 修改定价
const editPriceVisible = ref(false)
const editPriceLoading = ref(false)
const newPrice = ref(0)
function openEditPrice() {
    newPrice.value = props.product.licensePrice != null ? parseFloat((props.product.licensePrice / 100).toFixed(2)) : 0
    editPriceVisible.value = true
}
async function submitEditPrice() {
    if (newPrice.value == null) {
        message.warning("请输入授权单价")
        return
    }
    editPriceLoading.value = true
    try {
        await updateProductLicensePrice({
            productId: props.product.productId,
            licensePrice: parseFloat((newPrice.value * 100).toFixed(0))
        })
        message.success("修改成功")
        editPriceVisible.value = false
        emit("refresh")
    } finally {
        editPriceLoading.value = false
    }
}

// 修改备注
const editRemarkVisible = ref(false)
const editRemarkLoading = ref(false)
const newRemark = ref("")
function openEditRemark() {
    newRemark.value = props.product.adminRemark || ""
    editRemarkVisible.value = true
}
async function submitEditRemark() {
    editRemarkLoading.value = true
    try {
        await updateProduct({
            ...props.product,
            adminRemark: newRemark.value
        })
        message.success("修改成功")
        editRemarkVisible.value = false
        emit("refresh")
    } finally {
        editRemarkLoading.value = false
    }
}

// 去审核
const auditVisible = ref(false)
const auditLoading = ref(false)
const auditFormRef = ref()
const auditForm = ref({ auditStatus: 2, licensePrice: 10, auditRemark: "" })
const auditRules = {
    auditStatus: [{ required: true, message: "请选择审核结果", trigger: "change" }],
    licensePrice: [
        { required: true, message: "请输入授权单价", trigger: "blur" },
    ],
    auditRemark: [{ required: true, message: "请输入驳回原因", trigger: "blur" }]
}
function openAudit() {
    auditForm.value = { auditStatus: 2, licensePrice: 10, auditRemark: "" }
    auditVisible.value = true
}
async function submitAudit() {
    await auditFormRef.value.validate()
    auditLoading.value = true
    try {
        const data = {
            productId: props.product.productId,
            auditStatus: auditForm.value.auditStatus
        }
        if (auditForm.value.auditStatus === 2) {
            data.licensePrice = parseFloat((auditForm.value.licensePrice * 100).toFixed(0))
        } else {
            data.auditRemark = auditForm.value.auditRemark
        }
        await getProductAudits(data)
        message.success("审核完成")
        auditVisible.value = false
        emit("refresh")
    } finally {
        auditLoading.value = false
    }
}

// 基本信息描述项
const basicItems = computed(() => {
    const items = [
        { key: 'productName', label: '产品名称', content: props.product.productName || '-' },
        { key: 'productId', label: '产品ID', content: props.product.productId || '-' },
        { key: 'categoryName', label: '产品类目', content: props.product.categoryName || '-' },
        { key: 'companyName', label: '所属企业', content: props.product.companyName || '-' },
        { key: 'companyId', label: '企业ID', content: props.product.companyId || '-' },
        { key: 'productStatus', label: '当前状态', content: getStatusText(props.product.productStatus) },
    ]
    if (props.product.productSourceType === 2) {
        items.push({ key: 'sourceCompany', label: '方案商', content: `${props.product.sourceCompanyName || '—'}(${props.product.sourceCompanyId || '—'})` })
        items.push({ key: 'sourceProduct', label: '方案产品', content: props.product.sourceProductName || '—' })
        items.push({ key: 'sourceProductId', label: '方案产品ID', content: props.product.sourceProductId || '—' })
    }
    items.push(
        {
            key: 'licensePrice',
            label: '授权单价',
            content: props.product.licensePrice != null ? `¥${(props.product.licensePrice / 100).toFixed(2)}` : '-',
        },
        { key: 'adminRemark', label: '管理员备注', content: props.product.adminRemark || '-', span: 2 },
    )
    return items
})

// 修改定价弹窗描述项
const priceItems = computed(() => [
    { key: 'productName', label: '产品名称', content: props.product.productName || '-' },
    { key: 'productId', label: '产品ID', content: props.product.productId || '-' },
    {
        key: 'licensePrice',
        label: '当前定价',
        content: props.product.licensePrice != null ? `¥${(props.product.licensePrice / 100).toFixed(2)}` : '-',
    },
])

// 审核弹窗描述项
const auditItems = computed(() => [
    { key: 'productName', label: '产品名称', content: props.product.productName || '-' },
    { key: 'productId', label: '产品ID', content: props.product.productId || '-' },
])
</script>

<template>
    <a-card>
        <h3 class="mb-16 text-16 font-medium">基本信息</h3>
        <a-descriptions :column="3" bordered :items="basicItems" :styles="{ label: { width: '150px' } }">
            <template #contentRender="{ item }">
                <template v-if="item.key === 'productStatus'">
                    <div class="flex items-center gap-8">
                        <a-tag :color="getStatusColor(product.productStatus)">
                            {{ getStatusText(product.productStatus) }}
                        </a-tag>
                        <a-button v-if="product.productStatus === 3" type="link" size="small" class="p-0"
                            @click="openAudit">
                            <template #icon><EditOutlined /></template>
                            去审核
                        </a-button>
                    </div>
                </template>
                <template v-else-if="item.key === 'licensePrice'">
                    <div class="flex items-center gap-8">
                        <span class="text-red-500 font-bold" v-if="product.licensePrice != null">
                            ¥{{ (product.licensePrice / 100).toFixed(2) }}
                        </span>
                        <span v-else class="text-gray-400">-</span>
                        <a-button type="link" size="small" class="p-0" @click="openEditPrice">
                            <template #icon><EditOutlined /></template>
                            修改定价
                        </a-button>
                    </div>
                </template>
                <template v-else-if="item.key === 'adminRemark'">
                    <div class="flex items-center gap-8">
                        <span>{{ product.adminRemark || '-' }}</span>
                        <a-button type="link" size="small" class="p-0" @click="openEditRemark">
                            <template #icon><EditOutlined /></template>
                            修改备注
                        </a-button>
                    </div>
                </template>
                <template v-else>{{ item.content }}</template>
            </template>
        </a-descriptions>
    </a-card>

    <!-- 修改定价 dialog -->
    <a-modal v-model:open="editPriceVisible" title="修改产品授权定价" :width="480" :mask="{ closable: false }">
        <a-descriptions :column="1" bordered :items="priceItems" class="mb-20" />
        <a-form :label-col="{ span: 5 }">
            <a-form-item required label="新授权单价">
                <a-input-number v-model:value="newPrice" :precision="2" :min="0" :controls="false"
                    placeholder="1.00" style="width: 100%;" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="editPriceVisible = false">
                <template #icon><CloseOutlined /></template>取 消
            </a-button>
            <a-button type="primary" :loading="editPriceLoading" @click="submitEditPrice">
                <template #icon><CheckOutlined /></template>确认修改
            </a-button>
        </template>
    </a-modal>

    <!-- 修改备注 dialog -->
    <a-modal v-model:open="editRemarkVisible" title="修改管理员备注" :width="460" :mask="{ closable: false }">
        <a-form :label-col="{ span: 5 }">
            <a-form-item label="管理员备注:">
                <a-textarea v-model:value="newRemark" :rows="4" :maxlength="200" show-count
                    placeholder="请输入备注内容" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="editRemarkVisible = false">
                <template #icon><CloseOutlined /></template>取消
            </a-button>
            <a-button type="primary" :loading="editRemarkLoading" @click="submitEditRemark">
                <template #icon><CheckOutlined /></template>确定
            </a-button>
        </template>
    </a-modal>

    <!-- 审核 dialog -->
    <a-modal v-model:open="auditVisible" title="产品审核" :width="500" :mask="{ closable: false }">
        <a-descriptions :column="1" bordered :items="auditItems" class="mb-20" />
        <a-form :model="auditForm" :rules="auditRules" ref="auditFormRef" :label-col="{ span: 7 }">
            <a-form-item label="审核结果" name="auditStatus">
                <a-radio-group v-model:value="auditForm.auditStatus">
                    <a-radio :value="2">通过</a-radio>
                    <a-radio :value="3">驳回</a-radio>
                </a-radio-group>
            </a-form-item>
            <a-form-item v-if="auditForm.auditStatus === 2" label="授权单价 (元/个)" name="licensePrice">
                <a-input-number v-model:value="auditForm.licensePrice" :precision="2" :min="0"
                    :controls="false" placeholder="1.00" style="width: 100%;" />
            </a-form-item>
            <a-form-item v-if="auditForm.auditStatus === 3" label="驳回原因" name="auditRemark">
                <a-textarea v-model:value="auditForm.auditRemark" :rows="4" placeholder="请输入驳回原因"
                    :maxlength="200" show-count />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-button @click="auditVisible = false">
                <template #icon><CloseOutlined /></template>取 消
            </a-button>
            <a-button type="primary" :loading="auditLoading" @click="submitAudit">
                <template #icon><CheckOutlined /></template>确认审核
            </a-button>
        </template>
    </a-modal>
</template>
