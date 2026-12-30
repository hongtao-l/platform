import { createMenu } from "@/api/system/menu.js";
import { dynamicUpdateTitle } from "./index.js";
import { useAppStore } from "@/stores/app.js";
const share = [

]
const application = [
    {
        path: "/applicationService/manage",
        component: () => import("@/views/applicationService/index.vue"),
        meta: {
            key: "applicationService:manage",
            title: "应用管理",
        }
    },
    {
        path: "/applicationService/audit",
        component: () => import("@/views/applicationService/audit/auditApplication.vue"),
        meta: {
            key: "applicationService:audit",
            title: "审核应用",
        }
    },
    {
        path: "/applicationService/manage-app",
        component: () => import("@/views/applicationService/audit/manageApplication.vue"),
        meta: {
            key: "applicationService:manageApp",
            title: "管理应用",
        }
    },
    {
        path: "/applicationService/addAppVersion",
        component: () => import("@/views/applicationService/addAppVersion.vue"),
        beforeEnter: [dynamicUpdateTitle],
        meta: {
            key: "applicationService:addAppVersion",

            title: "创建应用版本",
        }
    },
]
// 物模型管理
const iot = [{
    path: "/thing-model/category",
    component: () => import("@/views/thingModel/category/index.vue"),
    meta: {
        key: "iot:category",
        title: "IOT类目",
    }
},
{
    path: "/thing-model/capability",
    component: () => import("@/views/thingModel/capability/index.vue"),
    meta: {
        key: "iot:capability",
        title: "能力库",
    }
},
{
    path: "/thing-model/category/:id/capabilities",
    component: () => import("@/views/thingModel/category/capabilityDetail.vue"),
    meta: {
        key: "iot:category:capabilityDetail",
        title: "类目能力详情",
        hidden: true
    }
},
{
    path: "/thing-model/algorithm",
    component: () => import("@/views/algorithm/thingModel/index.vue"),
    meta: {
        key: "iot:algorithm",
        title: "算法库",
    }
}]
// 产品管理
const product = [
    {
        path: "/product/audit",
        component: () => import("@/views/productManage/product/audit/index.vue"),
        meta: {
            key: "product:audit",
            title: "产品审核",
        }
    },
    {
        path: "/product/audit/detail",
        component: () => import("@/views/productManage/product/audit/detail/index.vue"),
        meta: {
            key: "product:audit:detail",
            title: "管理产品",
        }
    },
    {
        path: "/product/plan",
        component: () => import("@/views/productManage/plan/index.vue"),
        meta: {
            key: "product:plan",
            title: "方案开发",
        }
    },
    {
        path: "/product",
        component: () => import("@/views/productManage/product/index.vue"),
        meta: {
            key: "product:list",
            title: "整机开发",
        }
    },
    {
        path: "/product/app",
        component: () => import("@/views/productManage/product/appConfig/index.vue"),
        meta: {
            key: "product:app",
            title: "app配置",
        }
    },

    {
        path: "/product/info",
        component: () => import("@/views/productManage/product/info/index.vue"),
        meta: {
            key: "product:info",
            title: "产品详情",
        }
    },

    {
        path: "/product/develop",
        component: () => import("@/views/productManage/product/develop/index.vue"),
        meta: {
            key: "product:develop",
            title: "开发产品",
        }
    },
    {
        path: "/product/network-unit",
        component: () => import("@/views/productManage/networkUnit/index.vue"),
        meta: {
            key: "product:networkUnit",
            title: "配网单元",
        }
    },
    {
        path: "/product/ecosystem",
        component: () => import("@/views/productManage/ecosystem/index.vue"),
        meta: {
            key: "product:ecosystem",
            title: "生态方案库",
        }
    },
    {
        path: "/product/ecosystem/detail",
        component: () => import("@/views/productManage/ecosystem/detail.vue"),
        meta: {
            key: "product:ecosystem:detail",
            title: "方案详情",
        }
    },
    {
        path: "/product/my-solutions",
        component: () => import("@/views/productManage/mySolutions/index.vue"),
        meta: {
            key: "product:mySolutions",
            title: "我的方案",
        }
    },
    {
        path: "/product/ecosystem-audit",
        component: () => import("@/views/productManage/ecosystemAudit/index.vue"),
        meta: {
            key: "product:ecosystemAudit",
            title: "生态方案审核",
        }
    },

]

const firmware = [
    {
        path: "/firmware",
        component: () => import("@/views/firmware/index.vue"),
        meta: {
            key: "firmware",
            title: "固件管理",
        }
    },
    {
        path: "/firmware/version",
        component: () => import("@/views/firmware/version/index.vue"),
        meta: {
            key: "firmware:version",
            title: "固件版本",
        }
    },
    {
        path: "/firmware/develop",
        component: () => import("@/views/firmware/develop/index.vue"),
        meta: {
            key: "firmware:develop",
            title: "开发固件",
        }
    },
    {
        path: "/firmware/modelConfig",
        component: () => import("@/views/firmware/modelConfig/index.vue"),
        meta: {
            key: "firmware:modelConfig",
            title: "物模型配置",
        }
    },
]
const device = [

    {
        path: "/device/list",
        component: () => import("@/views/device/list/index.vue"),
        meta: {
            key: "device:list",
            title: "设备管理",
        }
    },

    {
        path: "/device/groupManage",
        component: () => import("@/views/device/group/index.vue"),
        meta: {
            key: "device:groupManage",

            title: "分组管理",
        }
    },
    {
        path: "/device/firmware/ota",
        component: () => import("@/views/device/firmwareOTA/index.vue"),
        meta: {
            key: "device:firmware:ota",

            title: "固件OTA",
        }
    },
    {
        path: "/device/info",
        component: () => import("@/views/device/deviceInfo/index.vue"),
        meta: {
            key: "device:info",

            title: "设备详情",
        }
    },
    {
        path: "/device/firmware/ota/upgradeNum",
        component: () => import("@/views/device/firmwareOTA/upgradeNum.vue"),
        meta: {
            key: "device:firmware:ota:upgradeNum",
            title: "设备升级统计",
        }
    },
    {
        path: "/device/firmware/ota/upgradeInfo",
        component: () => import("@/views/device/firmwareOTA/upgradeInfo.vue"),
        meta: {
            key: "device:firmware:ota:upgradeInfo",

            title: "设备升级明细",
        }
    },
    {
        path: "/device/group/device",
        component: () => import("@/views/device/groupDevice/index.vue"),
        meta: {
            key: "device:group:device",

            title: "查看分组设备",
        }
    },
    {
        path: "/device/transfer",
        component: () => import("@/views/device/transfer/index.vue"),
        meta: {
            key: "device:transfer",

            title: "设备调拨",
        }
    },
    {
        path: "/device/operation",
        component: () => import("@/views/device/operation/index.vue"),
        meta: {
            key: "device:operation",

            title: "设备运维",
        }
    },
    {
        path: "/device/operation/info",
        component: () => import("@/views/device/operation/info/index.vue"),
        meta: {
            key: "device:operation:info",

            title: "运维明细",
        }
    },
    {
        path: "/module-change/order",
        component: () => import("@/views/moduleChange/order/index.vue"),
        meta: {
            key: "moduleChange:order",
            title: "改号工单",
        }
    },
    {
        path: "/module-change/operation",
        component: () => import("@/views/moduleChange/operation/index.vue"),
        meta: {
            key: "moduleChange:operation",
            title: "发起改号",
        }
    },
    {
        path: "/module-change/record",
        component: () => import("@/views/moduleChange/record/index.vue"),
        meta: {
            key: "moduleChange:record",
            title: "变更记录",
        }
    },
]
const company = [


    {
        path: "/company/detail",
        component: () => import("@/views/company/subCompany/details.vue"),
        meta: {
            key: "company:detail",

            title: "企业详情",
        }
    },

]

const system = [

    {
        path: "/insideAccount",
        component: () => import("@/views/system/insideAccount/index.vue"),
        meta: {
            key: "insideAccount:list",
            title: "内部账号",
        }
    },
    {
        path: "/companyRole",
        component: () => import("@/views/system/companyRole/index.vue"),
        meta: {
            key: "companyRole:list",
            title: "企业角色",
        }
    },
    {
        path: "/companyAdmin",
        component: () => import("@/views/system/companyAdmin/index.vue"),
        meta: {
            key: "companyAdmin:list",
            title: "企业账号管理",
        }
    },
    {
        path: "/insideRole",
        component: () => import("@/views/system/insideRole/index.vue"),
        meta: {
            key: "insideRole:list",
            title: "内部角色",
        }
    }, {
        path: "/root/menu",
        component: () => import("@/views/system/root/menuSetting.vue"),
        meta: {
            key: "root:menu",
            title: "菜单配置",
        }
    }
]

const order = [
    {
        path: "/order/services",
        component: () => import("@/views/order/services/index.vue"),
        meta: {
            key: "order:services",
            title: "增值服务订单",
        }
    }, {
        path: "/order/4g",
        component: () => import("@/views/order/4g/index.vue"),
        meta: {
            key: "order:4g",
            title: "4G流量订单",
        }
    },
    {
        path: "/order/old/services",
        component: () => import("@/views/order/oldSource/added.vue"),
        meta: {
            key: "order:old:services",
            title: "增值服务订单(老)",
        }
    }, {
        path: "/order/old/4g",
        component: () => import("@/views/order/oldSource/flow.vue"),
        meta: {
            key: "order:old:4g",
            title: "4G流量订单(老)",
        }
    },
    {
        path: "/order/old/license",
        component: () => import("@/views/order/oldSource/license.vue"),
        meta: {
            key: "order:old:license",
            title: "授权订单",
        }
    },
    {
        path: "/order/production/auth",
        component: () => import("@/views/order/production/index.vue"),
        meta: {
            key: "order:production:auth",
            title: "生产授权订单",
        }
    },
    {
        path: "/order/company/production",
        component: () => import("@/views/order/company/index.vue"),
        meta: {
            key: "order:company:production",
            title: "企业生产采购",
        }
    }
]

const authorizedSaas = [
    {
        path: "/product/authorized-saas",
        component: () => import("@/views/saas/authorizedSaas/index.vue"),
        meta: {
            key: "product:authorizedSaas",
            title: "授权SaaS",
        }
    },
];
const customer = [
    {
        path: "/customer/order-query",
        component: () => import("@/views/customer/orderQuery/index.vue"),
        meta: {
            key: "customer:orderQuery",
            title: "增值订单查询",
        }
    },
]

// CRM 客户跟踪
const crm = [
    {
        path: "/customer/crm",
        component: () => import("@/views/customer/crm/index.vue"),
        meta: {
            key: "crm:customer",
            title: "客户跟踪",
        }
    },
    {
        path: "/customer/crm/detail/:companyId",
        component: () => import("@/views/customer/crm/detail/index.vue"),
        meta: {
            key: "crm:customer:detail",
            title: "客户跟踪详情",
            hidden: true
        }
    },
    {
        path: "/customer/crm/tags",
        component: () => import("@/views/customer/crm/tags/index.vue"),
        meta: {
            key: "crm:tag",
            title: "客户标签",
        }
    },
]

const ticket = [
    {
        path: "/customer/ticket/create",
        component: () => import("@/views/customer/ticket/create.vue"),
        meta: {
            key: "customer:ticket:create",
            title: "提交工单",
        }
    },
    {
        path: "/customer/ticket/list",
        component: () => import("@/views/customer/ticket/list.vue"),
        meta: {
            key: "customer:ticket:list",
            title: "我的工单",
        }
    },
    {
        path: "/customer/ticket/detail/:ticketNo",
        component: () => import("@/views/customer/ticket/detail.vue"),
        meta: {
            key: "customer:ticket:detail",
            title: "工单详情",
            hidden: true
        }
    },
]

const ticketManage = [
    {
        path: "/customer/ticket-manage",
        component: () => import("@/views/customer/ticketManage/index.vue"),
        meta: {
            key: "customer:ticketManage",
            title: "工单管理",
        }
    },
    {
        path: "/customer/ticket-manage/detail/:ticketNo",
        component: () => import("@/views/customer/ticketManage/detail.vue"),
        meta: {
            key: "customer:ticketManage:detail",
            title: "工单处理详情",
            hidden: true
        }
    },
]

const csManage = [
    {
        path: "/customer/cs-manage",
        component: () => import("@/views/customer/csManage/index.vue"),
        meta: {
            key: "customer:cs",
            title: "客服账号",
        }
    },
    {
        path: "/customer/cs-agent",
        component: () => import("@/views/customer/csAgent/index.vue"),
        meta: {
            key: "customer:cs:agent",
            title: "客服智能体",
        }
    },
    {
        // 智能体配置详情页：与列表页共用 meta.key，静态注册保证可直接访问
        path: "/customer/cs-agent-config/:id",
        component: () => import("@/views/customer/csAgentConfig/index.vue"),
        meta: {
            key: "customer:cs:agent",
            title: "智能体配置",
        }
    },
    {
        path: "/customer/cs-knowledge",
        component: () => import("@/views/customer/csKnowledge/index.vue"),
        meta: {
            key: "customer:cs:knowledge",
            title: "客服知识库",
        }
    },
    {
        path: "/customer/cs-help-center",
        component: () => import("@/views/customer/csHelpCenter/index.vue"),
        meta: {
            key: "customer:cs:helpCenter",
            title: "帮助中心",
        }
    },
    {
        path: "/customer/cs-quick-reply",
        component: () => import("@/views/customer/csQuickReply/index.vue"),
        meta: {
            key: "customer:cs:quickReply",
            title: "客服话术库",
        }
    },
    {
        path: "/customer/cs-stats",
        component: () => import("@/views/customer/csStats/index.vue"),
        meta: {
            key: "customer:cs:stats",
            title: "客服数据统计",
        }
    },
    {
        path: "/customer/cs-seat-config",
        component: () => import("@/views/customer/csSeatConfig/index.vue"),
        meta: {
            key: "customer:cs:seatConfig",
            title: "客服坐席配置",
        }
    },
    {
        path: "/customer/cs-session-monitor",
        component: () => import("@/views/customer/csSessionMonitorEnt/index.vue"),
        meta: {
            key: "customer:cs:sessionMonitor",
            title: "会话监控",
        }
    },
    {
        path: "/customer/cs-staff",
        component: () => import("@/views/customer/csStaffManage/index.vue"),
        meta: {
            key: "customer:cs:staff",
            title: "客服人员",
        }
    },
    {
        path: "/customer/cs-seat-group",
        component: () => import("@/views/customer/csSeatGroupManage/index.vue"),
        meta: {
            key: "customer:cs:seatGroup",
            title: "客服组管理",
        }
    },
    {
        path: "/customer/cs-seat-group-stats",
        component: () => import("@/views/customer/csSeatGroupStatsEnt/index.vue"),
        meta: {
            key: "customer:cs:seatGroupStats",
            title: "客服组进线统计",
        }
    },
    {
        path: "/customer/cs-session-tags",
        component: () => import("@/views/customer/csSessionTagEnt/index.vue"),
        meta: {
            key: "customer:cs:sessionTag",
            title: "会话标签配置",
        }
    },
    {
        path: "/customer/cs-usage",
        component: () => import("@/views/customer/csUsage/index.vue"),
        meta: {
            key: "customer:cs:usage",
            title: "客服用量",
        }
    },
    {
        path: "/customer/cs-billing",
        component: () => import("@/views/customer/csBilling/index.vue"),
        meta: {
            key: "customer:cs:billing",
            title: "客服账单",
        }
    },
]

const announcement = [
    {
        path: "/announcement",
        component: () => import("@/views/announcement/index.vue"),
        meta: {
            key: "announcement:view",
            title: "更新日志"
        }
    }
];



// 算法管理（独立菜单入口）
const algorithm = [
    {
        path: "/algorithm/manage",
        component: () => import("@/views/algorithm/manage/index.vue"),
        meta: {
            key: "algorithm:manage",
            title: "算法库",
        }
    },
    {
        path: "/algorithm/event",
        component: () => import("@/views/algorithm/event/index.vue"),
        meta: {
            key: "event:manage",
            title: "事件库",
        }
    },
    {
        path: "/algorithm/capability/:aiiotType",
        component: () => import("@/views/algorithm/capability/index.vue"),
        meta: {
            key: "algorithm:capability",
            title: "算法能力详情",
            hidden: true
        }
    }
];


const deviceSdk = [
    {
        path: "/compile/toolchain",
        component: () => import("@/views/productManage/deviceSdk/toolchain/index.vue"),
        meta: { key: "device:sdk:toolchain", title: "编译链管理" }
    },
    {
        path: "/compile/task",
        component: () => import("@/views/productManage/deviceSdk/task/index.vue"),
        meta: { key: "device:sdk:task", title: "编译任务" }
    },
    {
        path: "/compile/sdk-version",
        component: () => import("@/views/productManage/deviceSdk/sdkVersion/index.vue"),
        meta: { key: "device:sdk:sdkVersion", title: "SDK版本管理" }
    }
];

// 流量池（平台 / 企业共用页面，视角由 appStore.isPlatform 判定）
// 列表页 key 与后端菜单一致：列表 traffic:package / traffic:pool；
// 创建、编辑页使用独立 key（traffic:package:create / traffic:package:edit），
// 与生产菜单 384/385 对齐；6 条路由仍统一静态注册在 publicRouters 中，保证列表与子页面均可达。
const flowPool = [
    {
        path: "/traffic/pool",
        component: () => import("@/views/flowPool/pool/index.vue"),
        meta: {
            key: "traffic:pool",
            title: "流量池管理",
        }
    },
    {
        path: "/traffic/package",
        component: () => import("@/views/flowPool/package/index.vue"),
        meta: {
            key: "traffic:package",
            title: "流量套餐",
        }
    },
    {
        path: "/traffic/package/create",
        component: () => import("@/views/flowPool/package/page.vue"),
        meta: {
            key: "traffic:package:create",
            title: "创建套餐",
        }
    },
    {
        path: "/traffic/package/detail/:id",
        component: () => import("@/views/flowPool/package/page.vue"),
        meta: {
            key: "traffic:package:edit",
            title: "套餐详情",
        }
    },
    {
        path: "/traffic/order",
        component: () => import("@/views/flowPool/order/index.vue"),
        meta: {
            key: "traffic:order",
            title: "流量订单",
        }
    },
    {
        path: "/traffic/gift",
        component: () => import("@/views/flowPool/gift/index.vue"),
        meta: {
            key: "traffic:gift",
            title: "赠送套餐",
        }
    },
]

export const publicRouters = [
    ...authorizedSaas,
    ...iot,
    ...algorithm,
    ...product,
    ...device,
    ...company,
    ...system,
    ...share,
    ...firmware,
    ...application,
    ...order,
    ...customer,
    ...crm,
    ...ticket,
    ...ticketManage,
    ...csManage,
    ...announcement,
    ...deviceSdk,
    ...flowPool
];



