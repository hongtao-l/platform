<template>
 <div class="app">
        <a-row v-if="key == 0" style="padding: 10px">
            <a-col :span="24">
                <a-form :model="queryParams" layout="inline" class="search-form">
                    <a-form-item>
                        <a-input v-model:value="queryParams.orderId" placeholder="请输入订单编号" allow-clear />
                    </a-form-item>
                    <a-form-item>
                        <a-select placeholder="请选择订单类型" v-model:value="queryParams.exceptionOrder"
                            :options="[{ label: '正常订单', value: '0' }, { label: '异常订单', value: '1' }]" />
                    </a-form-item>
                    <a-form-item>
                        <a-select placeholder="请选择订单状态" v-model:value="queryParams.payState" allow-clear :options="payStateList" />
                    </a-form-item>

                    <a-form-item>
                        <a-input v-model:value="queryParams.payAccount" placeholder="请输入用户ID" allow-clear />
                    </a-form-item>
                    <a-form-item>
                        <a-input v-model:value="queryParams.payOrderId" placeholder="请输入支付单号" allow-clear />
                    </a-form-item>

                    <a-form-item>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <a-select v-model:value="queryParams.payTimeUTC" style="width: 140px;"
                                :options="[{ label: 'UTC', value: 0 }, { label: 'UTC +8:00', value: 8 }]" />
                            <a-range-picker v-model:value="payTime" format="YYYY-MM-DD" separator="-"
                                :placeholder="['支付开始时间', '支付结束时间']"
                                style="width: 240px;" />
                        </div>
                    </a-form-item>
                    <a-form-item>
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <a-select v-model:value="queryParams.productSelectType"
                                @change="queryParams.productSelectValue = null" style="width: 120px;"
                                :options="[{ label: '整机产品', value: 1 }, { label: '产品ID', value: 2 }]" />
                            <a-input v-model:value="queryParams.productSelectValue" v-if="queryParams.productSelectType == 2"
                                placeholder="请输入产品ID" style="width: 200px;" allow-clear />
                            <a-select v-model:value="queryParams.productSelectValue" v-else placeholder="请选择整机产品" show-search
                                allow-clear style="width: 200px;" :options="productList" :option-filter-prop="['label', 'value']" />
                        </div>
                    </a-form-item>
                    <a-form-item>
                        <a-select placeholder="请选择查询周期" v-model:value="queryParams.searchTime" allow-clear
                            :options="[{ label: '昨天', value: '1' }, { label: '过去7天', value: '7' }, { label: '过去14天', value: '14' }]" />
                    </a-form-item>

                </a-form>
            </a-col>
            <a-col :span="24">
                <a-collapse accordion v-model:active-key="activeNames" :bordered="false">
                    <a-collapse-panel key="1">
                        <template #header>
                            <div class="text">
                                {{ judgeActive("1") != -1 ? "收起" : "展开" }}
                                <UpOutlined v-if="judgeActive('1') != -1" />
                                <DownOutlined v-else />
                            </div>
                        </template>
                        <a-form :model="queryParams" layout="inline" :label-col="{ flex: '140px' }"
                            class="advanced-form">
                            <div class="form-item">
                                <div class="form-item-cont">
                                    <a-form-item>
                                        <a-select placeholder="请选择支付通道" v-model:value="queryParams.payType" mode="multiple" :max-tag-count="1"
                                            show-search allow-clear :options="platformList" :option-filter-prop="['label', 'value']" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择支付币种" v-model:value="queryParams.currencyType" mode="multiple" :max-tag-count="1"
                                            allow-clear :options="currencyTypeList" />
                                    </a-form-item>
                                    <a-form-item>
                                        <div style="display: flex; align-items: center; gap: 8px;">
                                            <a-input v-model:value="queryParams.payAmountMin" placeholder="最小金额" allow-clear
                                                @input="validateNumber('payAmountMin')" style="width: 120px;" />
                                            <span>~</span>
                                            <a-input v-model:value="queryParams.payAmountMax" placeholder="最大金额" allow-clear
                                                @input="validateNumber('payAmountMax')" style="width: 120px;" />
                                        </div>
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择所属应用" v-model:value="queryParams.appId" mode="multiple" :max-tag-count="1"
                                            show-search allow-clear :options="AppList" :option-filter-prop="['label', 'value']" />
                                    </a-form-item>

                                </div>
                            </div>
                            <div class="form-item">
                                <div class="form-item-tit">企业信息：</div>
                                <div class="form-item-cont">
                                    <a-form-item>
                                        <a-input v-model:value="queryParams.deptCode" placeholder="请输入企业ID" allow-clear />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择App企业" v-model:value="queryParams.deptId" mode="multiple" :max-tag-count="1"
                                            show-search allow-clear :options="appCorpList" :option-filter-prop="['label', 'value']" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择设备企业" v-model:value="queryParams.deviceDeptId" mode="multiple" :max-tag-count="1"
                                            show-search allow-clear :options="deviceCorpList" :option-filter-prop="['label', 'value']" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择收款方式" v-model:value="queryParams.cashInType" mode="multiple" :max-tag-count="1"
                                            allow-clear
                                            :options="[{ label: '平台收款', value: 'PLATFORM' }, { label: '企业收款', value: 'ENTERPRISE' }]" />
                                    </a-form-item>

                                </div>
                            </div>
                            <div class="form-item">
                                <div class="form-item-tit">商品信息：</div>
                                <div class="form-item-cont">
                                    <a-form-item>
                                        <a-input v-model:value="queryParams.packageId" placeholder="请输入套餐ID" allow-clear />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-input v-model:value="queryParams.packageName" placeholder="请输入套餐名称" allow-clear />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择应用方向" v-model:value="queryParams.orientationType" allow-clear
                                            :options="[{ label: '用户', value: 'USER' }, { label: '设备', value: 'DEVICE' }, { label: '用户&设备', value: 'USERDEVICE' }]" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择是否订阅" v-model:value="queryParams.subscription" allow-clear
                                            :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择是否首次订阅" v-model:value="queryParams.deviceFirstOrder" allow-clear
                                            :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择是否试用" v-model:value="queryParams.trial" allow-clear
                                            :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-select placeholder="请选择是否关联试用" v-model:value="queryParams.linktrial" allow-clear
                                            :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-input v-model:value="queryParams.licence" placeholder="请输入License" allow-clear />
                                    </a-form-item>
                                    <a-form-item>
                                        <a-input v-model:value="queryParams.did" placeholder="请输入设备DID" allow-clear />
                                    </a-form-item>
                                </div>
                            </div>
                            <div class="form-item">
                                <div class="form-item-tit">时间信息：</div>
                                <div class="form-item-time">
                                    <a-form-item>
                                        <div style="display: flex; align-items: center; gap: 8px;">
                                            <a-select v-model:value="queryParams.createTimeUTC" style="width: 140px;"
                                                :options="[{ label: 'UTC', value: 0 }, { label: 'UTC +8:00', value: 8 }]" />
                                            <a-range-picker v-model:value="createTime" format="YYYY-MM-DD" separator="-"
                                                :placeholder="['创建开始时间', '创建结束时间']"
                                                style="width: 240px;" />
                                        </div>
                                    </a-form-item>
                                    <a-form-item>
                                        <div style="display: flex; align-items: center; gap: 8px;">
                                            <a-select v-model:value="queryParams.thirdPayTimeUTC" style="width: 140px;"
                                                :options="[{ label: 'UTC', value: 0 }, { label: 'UTC +8:00', value: 8 }]" />
                                            <a-range-picker v-model:value="thirdPayTime" format="YYYY-MM-DD" separator="-"
                                                :placeholder="['三方支付开始时间', '三方支付结束时间']"
                                                style="width: 240px;" />
                                        </div>
                                    </a-form-item>
                                    <a-form-item>
                                        <div style="display: flex; align-items: center; gap: 8px;">
                                            <a-select v-model:value="queryParams.refundTimeUTC" style="width: 140px;"
                                                :options="[{ label: 'UTC', value: 0 }, { label: 'UTC +8:00', value: 8 }]" />
                                            <a-range-picker v-model:value="refundTime" format="YYYY-MM-DD" separator="-"
                                                :placeholder="['退款开始时间', '退款结束时间']"
                                                style="width: 240px;" />
                                        </div>
                                    </a-form-item>
                                </div>
                            </div>
                        </a-form>
                    </a-collapse-panel>
                </a-collapse>
            </a-col>
            <a-col :span="24">
                <a-form :model="queryParams" layout="inline" class="export">
                    <a-form-item>
                        <a-button type="primary" @click="handleQuery"><template #icon><SearchOutlined /></template>查询</a-button>
                        <a-button @click="resetQuery" class="ml-8"><template #icon><ReloadOutlined /></template>重置</a-button>
                    </a-form-item>
                    <a-form-item>
                        <a-button type="primary" @click="exportData"><template #icon><DownloadOutlined /></template>导出</a-button>
                    </a-form-item>
                </a-form>
            </a-col>
            <a-col :span="24">
                <div style="
            display: flex;
            align-items: center;
            justify-content: flex-end;
            margin: 0 20px 20px 0;
          ">
                    <RightToolbar :columns="columns"></RightToolbar>
                </div>
            </a-col>
            <a-table v-if="columns.length > 0" :data-source="tableData" :columns="tableColumns" :loading="loading"
                bordered row-key="orderId" :scroll="{ x: 4010 }" :pagination="tablePagination" @change="handleTableChange">
                <template #bodyCell="{ column, record, index }">
                    <template v-if="column.key === 'index'">
                        {{
                            (queryParams.pageNum - 1) * queryParams.pageSize +
                            index +
                            1
                        }}
                    </template>
                    <template v-else-if="column.key === 23">
                        {{ record.deviceFirstOrder == 1 ? "是" : "否" }}
                    </template>
                    <template v-else-if="column.key === 'action'">
                        <a-button type="link" size="small" class="p-0" @click="more(record)"><template #icon><EyeOutlined /></template>详细信息</a-button>
                    </template>
                </template>
            </a-table>
        </a-row>
        <order-detail v-if="key == 1" @close="close" :row="row" />
    </div>
</template>

<script setup>
import { ref, reactive, watch, onMounted, computed } from 'vue';
import dayjs from "dayjs";
import { App } from 'antdv-next';
import { SearchOutlined, ReloadOutlined, DownloadOutlined, UpOutlined, DownOutlined, EyeOutlined } from '@antdv-next/icons';
import orderDetail from "@/views/order/old/added/detail.vue";
import RightToolbar from "../components/RightToolbar.vue";
import {
    getBenefitsList,
    selectStatusMenu,
    getMenu,
    selectAppMenu,
    selectPlatformMenu,
    getProductList,
    getAppOrderListSum,
} from "../api-vue3/pm/financialform";
import { selectDeviceEntityMenu } from "../api-vue3/pm/pm.js";
import { 
    getAuthOrderListAPI, 
    getDeptList, 
    getAppCorpListAPI, 
    getAppIdsListAPI, 
    getDeviceCorpListAPI, 
    getAuthOrderSettingAPI, 
    updateAuthOrderSettingAPI,
    exportAuthOrderAPI
} from "../api-vue3/authorizationOrder/index.js";
import { isNullValueReplace } from "../utils/index.js";
import { saveAs } from "@/utils/download.js";

// 定义组件名称
defineOptions({
    name: 'AuthViewOrder'
});

const { message } = App.useApp();

// 响应式数据
const key = ref(0);
const activeNames = ref([]);
const createTime = ref([]);
const payTime = ref([]);
const thirdPayTime = ref([]);
const refundTime = ref([]);

const queryParams = reactive({
    createTimeUTC: 0,
    payTimeUTC: 0,
    thirdPayTimeUTC: 0,
    refundTimeUTC: 0,
    pageNum: 1,
    pageSize: 10,
    productSelectType: 1,
    productSelectValue: "",
    exceptionOrder: "0",
    searchTime: "",
    deviceFirstOrder: ""
});

const relType = ref("BENEFITS_PACKAGE_ORDER");
const payStateList = ref([]); // 订单状态
const AppList = ref([]); //所属应用
const currencyTypeList = ref([]); //货币
const platformList = ref([]); //支付渠道
const appCorpList = ref([]); //App企业列表
const deviceCorpList = ref([]); //设备企业列表
const deptList = ref([]); //企业列表
const loading = ref(false);
const total = ref(0);
const tableData = ref([]); //表格数据
const row = ref({});
const settingId = ref("");
const columns = ref([]); // 显隐列
const productList = ref([]); // 整机产品列表
const loadingTableSum = ref(true);
const tableDataSum = ref([{
    "orderCNY": 0,
    "orderUSD": 0,
    "orderHKD": 0,
    "orderCount": 0,
    "shareCNY": 0,
    "shareUSD": 0,
    "shareHKD": 0,
    "refundCount": 0,
    "payCount": 0,
    "refundCNY": 0,
    "refundUSD": 0,
    "refundHKD": 0
}]); // 增值服务订单列表的统计数值

// 表格列（按显隐设置动态过滤）
const tableColumns = computed(() => {
    const settingMap = Object.fromEntries(columns.value.map(c => [c.key, c]));
    const cols = [
        { title: '序号', key: 'index', width: 80, fixed: 'left', align: 'center' },
        { key: 0, dataIndex: 'orderId', title: '订单编号', width: 220, fixed: 'left', ellipsis: true },
        { key: 22, dataIndex: 'appDeptName', title: 'APP(授权)企业', width: 220, ellipsis: true },
        { key: 1, dataIndex: 'serviceType', title: '购买服务', width: 120 },
        { key: 2, dataIndex: 'packageName', title: '套餐名称', width: 160 },
        { key: 3, dataIndex: 'packageId', title: '套餐ID', width: 120 },
        { key: 4, dataIndex: 'packageTemplateId', title: '套餐模板ID', width: 120 },
        { key: 5, dataIndex: 'payAccount', title: '用户ID', width: 160, ellipsis: true },
        { key: 6, dataIndex: 'orientationType', title: '应用方向', width: 120 },
        { key: 7, dataIndex: 'licence', title: 'License', width: 200 },
        { key: 8, dataIndex: 'did', title: '设备DID', width: 200 },
        { key: 23, dataIndex: 'deviceFirstOrder', title: '是否首次订阅', width: 200 },
        { key: 9, dataIndex: 'appName', title: '所属应用', width: 200 },
        { key: 10, dataIndex: 'appId', title: 'APPID', width: 200 },
        { key: 11, dataIndex: 'orderPrice', title: '订单金额', width: 120 },
        { key: 12, dataIndex: 'currencyType', title: '支付币种', width: 120, ellipsis: true },
        { key: 13, dataIndex: 'payAmount', title: '支付金额', width: 120, ellipsis: true },
        { key: 14, dataIndex: 'payStateLabel', title: '订单状态', width: 120, ellipsis: true },
        { key: 15, dataIndex: 'payOrderId', title: '支付单号', width: 200 },
        { key: 16, dataIndex: 'payTime', title: '支付时间', width: 160, ellipsis: true },
        { key: 17, dataIndex: 'directIncomePlatformName', title: '支付通道', width: 140, ellipsis: true },
        { key: 18, dataIndex: 'refundTime', title: '退款时间', width: 160, ellipsis: true },
        { key: 19, dataIndex: 'createTime', title: '创建时间', width: 160, ellipsis: true },
        { key: 20, dataIndex: 'productName', title: '整机产品', width: 160, ellipsis: true },
        { key: 21, dataIndex: 'productId', title: '产品ID', width: 160, ellipsis: true },
        { title: '操作', key: 'action', width: 150, fixed: 'right', align: 'center' },
    ];
    // 固定列（序号/操作）与动态显隐列（按设置排序）分开处理
    const fixedCols = cols.filter(c => c.key === 'index' || c.key === 'action');
    const dynamicCols = cols
        .filter(c => c.key !== 'index' && c.key !== 'action' && settingMap[c.key] && settingMap[c.key].visible !== false)
        .sort((a, b) => a.key - b.key);
    return [...fixedCols, ...dynamicCols];
});

// 表格内置分页
const tablePagination = computed(() => ({
    current: queryParams.pageNum,
    pageSize: queryParams.pageSize,
    total: total.value,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '50', '100'],
    showTotal: (t) => `共 ${t} 条`,
}));

const handleTableChange = (pager) => {
    queryParams.pageNum = pager.current;
    queryParams.pageSize = pager.pageSize;
    getList();
};

// 监听器
watch(key, (val) => {
    if (val === 0) {
        getList();
    }
});

watch(columns, (n) => {
    if (n && n.length > 0) {
        saveSettingList();
    }
}, { deep: true, immediate: true });

// 方法
const getProductListData = async () => {
    const res = await getProductList();
    if (res.code !== 200) return;
    productList.value = res.data;
};

// 获取企业列表
const getDeptListData = async () => {
    try {
        const res = await getDeptList();
        if (res.code === 200 && res.data) {
            deptList.value = res.data;
        }
    } catch (e) {
        console.log(e, '获取企业列表失败');
    }
};

// 获取App企业下拉框
const getAppCorpListData = async () => {
    try {
        const res = await getAppCorpListAPI();
        if (res.code === 200 && res.data) {
            appCorpList.value = res.data;
        }
    } catch (e) {
        console.log(e, '获取App企业列表失败');
    }
};

// 获取所属应用下拉框
const getAppIdsListData = async () => {
    try {
        const res = await getAppIdsListAPI();
        if (res.code === 200 && res.data) {
            AppList.value = res.data;
        }
    } catch (e) {
        console.log(e, '获取所属应用列表失败');
    }
};

// 获取设备企业下拉框
const getDeviceCorpListData = async () => {
    try {
        const res = await getDeviceCorpListAPI();
        if (res.code === 200 && res.data) {
            deviceCorpList.value = res.data;
        }
    } catch (e) {
        console.log(e, '获取设备企业列表失败');
    }
};

// 设置时间选择 默认 本月一号到今天
const setSelectTime = () => {
    const date = new Date();
    const y = date.getFullYear();
    const m = date.getMonth() + 1 < 10 ? "0" + (date.getMonth() + 1) : date.getMonth() + 1;
    const d = date.getDate() < 10 ? "0" + date.getDate() : date.getDate();

    const start_day = y + "-" + m + "-" + "01"; //开始日期： 本月第一天
    const end_day = `${y}-${m}-${d}`; //结束日期： 本月今天

    payTime.value = [dayjs(start_day), dayjs(end_day)]; //默认日期区间  页面显示的（a-range-picker 绑 dayjs）

    queryParams.payTimeMin = start_day; // 传入后台的 开始时间
    queryParams.payTimeMax = end_day; // 传入后台的 结束时间
};

const validateNumber = (formName) => {
    // 使用正则表达式验证输入是否为0-999999的数字
    const regex = /^\d{1,6}(\.\d{0,2})?$/;
    if (!regex.test(queryParams[formName])) {
        // 如果输入不符合要求，则进行修正
        queryParams[formName] = queryParams[formName].replace(/[^\d.]/g, ""); // 移除非数字和小数点
        const parts = queryParams[formName].split(".");
        if (parts.length > 1) {
            // 只保留两位小数
            queryParams[formName] = `${parts[0]}.${parts[1].slice(0, 2)}`;
        }
    }
};

// 修改字段显示列表
const saveSettingList = () => {
    updateAuthOrderSettingAPI({
        setting: columns.value,
        id: settingId.value,
    }).then((res) => { });
};

// 获取字段显示列表
const getSettingList = () => {
    getAuthOrderSettingAPI().then((res) => {
        if (res.code === 200 && res.data.setting && res.data.setting.length > 0) {
            columns.value = res.data.setting;
            settingId.value = res.data.id;
        } else {
            columns.value = [
                { key: 0, label: `订单编号`, visible: true, disabled: true },
                { key: 1, label: `购买服务`, visible: true },
                { key: 2, label: `套餐名称`, visible: true },
                { key: 3, label: `套餐ID`, visible: true },
                { key: 4, label: `套餐模板ID`, visible: true },
                { key: 5, label: `用户ID`, visible: true },
                { key: 6, label: `应用方向`, visible: true },
                { key: 7, label: `License`, visible: true },
                { key: 8, label: `设备DID`, visible: true },
                { key: 9, label: `所属应用`, visible: true },
                { key: 10, label: `APPID`, visible: true },
                { key: 11, label: `订单金额`, visible: true },
                { key: 12, label: `支付币种`, visible: true },
                { key: 13, label: `支付金额`, visible: true },
                { key: 14, label: `订单状态`, visible: true },
                { key: 15, label: `支付单号`, visible: true },
                { key: 16, label: `支付时间`, visible: true },
                { key: 17, label: `支付通道`, visible: true },
                { key: 18, label: `退款时间`, visible: true },
                { key: 19, label: `创建时间`, visible: true },
                { key: 20, label: `整机产品`, visible: true },
                { key: 21, label: `产品ID`, visible: true },
                { key: 22, label: `APP(授权)企业`, visible: true },
                { key: 23, label: `是否首次订阅`, visible: true },
            ];
        }
    });
};

//判断是否打开
const judgeActive = (data) => {
    return activeNames.value.indexOf(data);
};

const close = () => {
    key.value = 0;
    getList();
};

const convertArrayParam = (arr) => {
    return arr && arr.length > 0 ? arr.join(",") : "";
};

const setDateRange = (propertyName, params) => {
    const dateRangeMap = {
        createTime: createTime.value,
        thirdPayTime: thirdPayTime.value,
        payTime: payTime.value,
        refundTime: refundTime.value
    };
    const dateRange = dateRangeMap[propertyName];
    
    if (Array.isArray(dateRange) && dateRange.length === 2) {
        // a-range-picker 绑定 dayjs 对象，提交时统一格式化为 YYYY-MM-DD（保持原输出格式）
        params[`${propertyName}Min`] = dayjs(dateRange[0]).format("YYYY-MM-DD");
        params[`${propertyName}Max`] = dayjs(dateRange[1]).format("YYYY-MM-DD");
    } else {
        params[`${propertyName}Min`] = "";
        params[`${propertyName}Max`] = "";
    }
};

const setSearchTime = (params) => {
    if (!params.searchTime) {
        return { beginTime: "", endTime: "" };
    }

    // 获取今天的日期
    const today = dayjs();
    // 计算开始时间：今天减去params天数
    const beginTime = today.subtract(parseInt(params.searchTime), 'days').format("YYYY-MM-DD");
    // 结束时间：今天
    const endTime = dayjs().subtract(1, 'days').format("YYYY-MM-DD");

    return { beginTime, endTime };
};

const getList = () => {
    loading.value = true;
    let params = JSON.parse(JSON.stringify(queryParams));
    params.payType = convertArrayParam(params.payType);
    params.currencyType = convertArrayParam(params.currencyType);
    params.appId = convertArrayParam(params.appId);
    const { beginTime, endTime } = setSearchTime(params);
    console.log(beginTime, endTime, '俩时间');
    params.searchTime = undefined;
    params.beginTime = beginTime;
    params.endTime = endTime;

    // 提取公共方法处理日期范围
    setDateRange("createTime", params);
    setDateRange("thirdPayTime", params);
    setDateRange("payTime", params);
    setDateRange("refundTime", params);
    
    if (!params.exceptionOrder) { // 兜底策略必须有一个值
        params.exceptionOrder = "0";
    }
    
    getAuthOrderListAPI(params).then((res) => {
        tableData.value = isNullValueReplace(res.rows);
        total.value = res.total;
        loading.value = false;
    }).catch((e) => {
        loading.value = false;
    });
};

const getAuthMenu = () => {
    selectStatusMenu().then((res) => {
        payStateList.value = res.data;
    });
};

const handleQuery = () => {
    queryParams.pageNum = 1;
    getList();
};

const resetQuery = () => {
    createTime.value = [];
    payTime.value = [];
    refundTime.value = [];
    thirdPayTime.value = [];
    
    // 重置查询参数
    Object.assign(queryParams, {
        createTimeUTC: 0,
        payTimeUTC: 0,
        thirdPayTimeUTC: 0,
        refundTimeUTC: 0,
        pageNum: 1,
        pageSize: 10,
        productSelectType: 1,
        productSelectValue: "",
        exceptionOrder: "0",
        searchTime: "",
        deviceFirstOrder: ""
    });

    // 调用获取列表的方法
    getList();
};

const more = (rowData) => {
    key.value = 1;
    row.value = rowData;
};

const getMenuList = () => {
    selectAppMenu(Object.assign({ relType: relType.value })).then((res) => {
        AppList.value = res.data;
    });

    getMenu(Object.assign({ relType: relType.value })).then((res) => {
        currencyTypeList.value = res.data;
    });

    selectPlatformMenu(Object.assign({ relType: relType.value })).then((res) => {
        platformList.value = res.data;
    });
};

const exportData = async () => {
    try {
        let params = JSON.parse(JSON.stringify(queryParams));
        params.payType = convertArrayParam(params.payType);
        params.currencyType = convertArrayParam(params.currencyType);
        params.appId = convertArrayParam(params.appId);
        params.deptId = convertArrayParam(params.deptId);
        params.deviceDeptId = convertArrayParam(params.deviceDeptId);
        params.cashInType = convertArrayParam(params.cashInType);
        const { beginTime, endTime } = setSearchTime(params);
        params.searchTime = undefined;
        params.beginTime = beginTime;
        params.endTime = endTime;
        
        // 提取公共方法处理日期范围
        setDateRange("createTime", params);
        setDateRange("thirdPayTime", params);
        setDateRange("payTime", params);
        setDateRange("refundTime", params);

        const blob = await exportAuthOrderAPI(params);
        
        if (blob instanceof Blob) {
            saveAs(blob, `被授权增值服务订单.xlsx`);
        } else {
            message.error('导出失败，返回数据格式错误');
        }
    } catch (error) {
        console.error('导出失败:', error);
        message.error('导出失败，请稍后重试');
    }
};

// 生命周期
onMounted(() => {
    setSelectTime();
    getList();
    getAuthMenu();
    getMenuList();
    getSettingList();
    getProductListData();
    getDeptListData();
    getAppCorpListData();
    getAppIdsListData();
    getDeviceCorpListData();
});
</script>

<style lang="scss" scoped>
.app {
    height: 100%;
    overflow: auto;
}

.search-form {
    :deep(.ant-form-item) {
        margin-bottom: 12px;
        margin-right: 16px;
    }
    
    :deep(.ant-input),
    :deep(.ant-select) {
        width: 180px;
    }
    
    :deep(.ant-picker) {
        width: 240px;
    }
}

.advanced-form {
    display: block;
    
    :deep(.ant-form-item) {
        margin-bottom: 16px;
        margin-right: 24px;
    }

    :deep(.ant-form-item-label) {
        width: 140px;
        flex: none;
        text-align: right;
        padding-right: 8px;
    }
    
    :deep(.ant-input),
    :deep(.ant-select) {
        width: 200px;
    }
    
    :deep(.ant-picker) {
        width: 240px;
    }
}

.form-item {
    width: 100%;

    &-tit {
        font-size: 14px;
        font-weight: 600;
        color: #303133;
        margin-bottom: 12px;
        padding-left: 12px;
        border-left: 3px solid #409eff;
    }

    &-cont {
        padding-bottom: 12px;
        display: flex;
        align-items: flex-start;
        flex-wrap: wrap;
        width: 100%;

        :deep(.ant-form-item) {
            margin-bottom: 16px;
            margin-right: 24px;
        }
    }

    &-time {
        padding: 0 0 12px;
        display: flex;
        align-items: flex-start;
        flex-wrap: wrap;
        width: 100%;

        :deep(.ant-form-item) {
            margin-bottom: 16px;
            margin-right: 24px;
        }
    }
}

.text {
    color: #3da2ff;
    user-select: none;
    font-size: 16px;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    position: absolute;
    right: 20px;
    top: 0;
}

.export {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 20px 0 20px;
}

.textbtn {
    color: #0f40f5 !important;
    cursor: pointer;
}
</style>