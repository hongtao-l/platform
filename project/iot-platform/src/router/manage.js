import { createMenu } from "@/api/system/menu.js";
import { dynamicUpdateTitle } from "./index.js";
const dispatch = [

    {
        path: "/dispatch/serviceRegion",
        component: () => import("@/views/dispatch/serviceRegion/index.vue"),
        meta: {
            key: "dispatch:serviceRegion",
            title: "服务区域",
        }
    },
    {
        path: "/dispatch/product",
        component: () => import("@/views/dispatch/product/index.vue"),
        meta: {
            key: "dispatch:product",
            title: "产品调度",
        }
    }, {
        path: "/dispatch/device",
        component: () => import("@/views/dispatch/device/index.vue"),
        meta: {
            key: "dispatch:device",
            title: "设备调度",
        }
    }
]





const company = [
    {
        path: "/company/sub",
        component: () => import("@/views/company/subCompany/index.vue"),
        meta: {
            key: "company:sub",
            title: "平台客户",
        }
    },
]
// 财务
const finance = [
   
    {
        path: "/finance/invoice",
        component: () => import("@/views/finance/invoice/index.vue"),
        meta: {
            key: "finance:invoice",

            title: "发票管理",
        }
    },
    {
        path: "/finance/invoice/header",
        component: () => import("@/views/finance/invoice/header/index.vue"),
        meta: {
            key: "finance:invoice:header",
            title: "发票信息与接收方式",
        }
    },
    {
        path: "/finance/invoice/info",
        component: () => import("@/views/finance/invoice/info/index.vue"),
        meta: {
            key: "finance:invoice:info",

            title: "发票详情",
        }
    },
    {
        path: "/finance/withdrawal/audit",
        component: () => import("@/views/finance/withdrawalAudit/index.vue"),
        meta: {
            key: "finance:withdrawal:audit",
            title: "提现审核",
        }
    },
    {
        path: "/finance/rechargAudit",
        component: () => import("@/views/finance/rechargAudit/index.vue"),
        meta: {
            key: "finance:rechargAudit",
            title: "充值审核",
        }
    },
    {
        path: "/finance/creditLimit",
        component: () => import("@/views/finance/creditLimit/index.vue"),
        meta: {
            key: "finance:creditLimit",
            title: "信用额度",
        }
    }, {
        path: "/finance/exchangeRate",
        component: () => import("@/views/finance/exchangeRate/index.vue"),
        meta: {
            key: "finance:exchangeRate",
            title: "汇率管理",
        }
    }, {
        path: "/finance/commission/order",
        component: () => import("@/views/finance/commission/order/index.vue"),
        meta: {
            key: "finance:commission:order",
            title: "抽佣账单",
        }
    }, {
        path: "/finance/direct-topup",
        component: () => import("@/views/finance/directTopup/index.vue"),
        meta: {
            key: "finance:directTopup",
            title: "生产授权直充",
        },
    },
    {
        path: "/finance/private-deploy-bill",
        component: () => import("@/views/finance/privateDeployBill/index.vue"),
        meta: {
            key: "finance:privateDeployBill",
            title: "私有部署账单",
        },
    },
    {
        path: "/finance/traffic-rule",
        component: () => import("@/views/finance/trafficRule/index.vue"),
        meta: {
            key: "finance:trafficRule",
            title: "设备流量商务",
        },
    },
    {
        // 平台与企业共用同一路由（视角由 appStore.isPlatform 判定）；
        // 平台路由与企业路由在 router/index.js 合并进同一 routerList，
        // 平台端必须在本文件也注册，否则平台侧无法访问
        path: "/cost/traffic-bill",
        component: () => import("@/views/cost/trafficBill/index.vue"),
        meta: {
            key: "cost:trafficBill",
            title: "设备流量账单",
        },
    },
    {
        // 设备流量统计（**仅平台**）：企业端不注册本路由，菜单也仅分配给平台角色。
        // meta.key 必须与后端菜单 perms 逐字一致，否则菜单点击进 404。
        path: "/cost/traffic-stat",
        component: () => import("@/views/cost/trafficStat/index.vue"),
        meta: {
            key: "cost:trafficStat",
            title: "设备流量统计",
        },
    },
]

const share = [
    {
        path: "/share/business-config",
        component: () => import("@/views/share/businessConfig/index.vue"),
        meta: {
            key: "share:profit:businessConfig",
            title: "分润商务配置",
        }
    },
    
]

const packageManage = [
    {
        path: "/package/transfer",
        component: () => import("@/views/packageManage/transfer/index.vue"),
        meta: {
            key: "package:transfer",
            title: "套餐转移",
        }
    },
]


const saasAudit = [
    {
        path: "/app/saas-audit",
        component: () => import("@/views/saas/saasAudit/index.vue"),
        meta: {
            key: "app:saasAudit",
            title: "SaaS审核",
        }
    },
];

const privateDeployAudit = [
    {
        path: "/app/private-deploy-audit",
        component: () => import("@/views/applicationService/privateDeployAudit/index.vue"),
        meta: {
            key: "app:privateDeployAudit",
            title: "私有部署审核",
        }
    },
];


const auditLog = [
    {
        path: "/audit-log/platform",
        component: () => import("@/views/auditLog/platform/index.vue"),
        meta: {
            key: "auditLog:platform",
            title: "平台日志",
        }
    },
    {
        path: "/audit-log/platform/company/:companyId",
        component: () => import("@/views/auditLog/platform/companyDetail.vue"),
        meta: {
            key: "auditLog:platform:company",
            title: "企业日志明细",
        }
    },
]


const releaseNotes = [
    {
        path: "/release-notes",
        component: () => import("@/views/system/releaseNotes/index.vue"),
        meta: {
            key: "releaseNotes:list",
            title: "发版记录"
        }
    }
];

const agent = [
    {
        path: "/agent/models",
        name: "agentModels",
        component: () => import("@/views/agent/models/index.vue"),
        meta: { key: "agent:models", title: "模型管理" }
    },
    {
        path: "/agent/list",
        name: "agentList",
        component: () => import("@/views/agent/list/index.vue"),
        meta: { key: "agent:list", title: "Agent管理" }
    },
    {
        path: "/agent/events",
        name: "agentEvents",
        component: () => import("@/views/agent/events/index.vue"),
        meta: { key: "agent:events", title: "触发事件管理" }
    },
    {
        path: "/agent/config/:id",
        name: "agentConfig",
        component: () => import("@/views/agent/config/index.vue"),
        meta: { key: "agent:config", title: "Agent配置" }
    }
]

const csRegion = [
    {
        path: "/cs/region",
        name: "csRegion",
        component: () => import("@/views/customer/csRegion/index.vue"),
        meta: { key: "cs:region", title: "区域节点" }
    }
]

const csEnterpriseManage = [
    {
        path: "/cs/enterprise-manage",
        name: "CsEnterpriseManage",
        component: () => import("@/views/customer/csEnterpriseManage/index.vue"),
        meta: { key: "cs:enterpriseManage", title: "企业管理" }
    }
]

const csSeatManage = [
    {
        path: "/cs/session-tags",
        name: "CsSessionTags",
        component: () => import("@/views/customer/csSessionTag/index.vue"),
        meta: { key: "cs:sessionTag", title: "会话标签配置" }
    },
    {
        path: "/cs/alert-config",
        name: "CsAlertConfig",
        component: () => import("@/views/customer/csAlertConfig/index.vue"),
        meta: { key: "cs:alertConfig", title: "客服路由告警配置" }
    }
]

const csStats = [
    {
        path: "/cs/stats",
        name: "CsStats",
        component: () => import("@/views/customer/csStatsAdmin/index.vue"),
        meta: { key: "cs:stats", title: "效能统计" }
    },
    {
        path: "/cs/stats/group",
        name: "CsStatsGroup",
        component: () => import("@/views/customer/csSeatGroupStats/index.vue"),
        meta: { key: "cs:stats:group", title: "客服组进线统计" }
    }
]

const csLicenseMapping = [
    {
        path: "/cs/license-mapping",
        name: "csLicenseMapping",
        component: () => import("@/views/customer/csLicenseMapping/index.vue"),
        meta: { key: "cs:licenseMapping", title: "License 路由" }
    },
    {
        path: "/cs/license-mapping/mapping",
        name: "csLicenseMappingMapping",
        component: () => import("@/views/customer/csLicenseMapping/index.vue"),
        meta: { key: "cs:licenseMapping:mapping", title: "License/产品/企业映射" }
    },
    {
        path: "/cs/license-mapping/audit",
        name: "csLicenseMappingAudit",
        component: () => import("@/views/customer/csRoutingAudit/index.vue"),
        meta: { key: "cs:licenseMapping:audit", title: "配置变更审计" }
    },
    {
        path: "/cs/license-mapping/simulate",
        name: "csLicenseMappingSimulate",
        component: () => import("@/views/customer/csRoutingSimulator/index.vue"),
        meta: { key: "cs:licenseMapping:simulate", title: "路由模拟测试" }
    }
]

const csAgentTemplate = [
    {
        path: "/cs/agent-template",
        name: "csAgentTemplate",
        component: () => import("@/views/customer/csAgentTemplate/index.vue"),
        meta: { key: "cs:agentTemplate", title: "智能体模板" }
    }
]

const csAgentMonitor = [
    {
        path: "/cs/agent-monitor",
        name: "CsAgentMonitor",
        component: () => import("@/views/customer/csAgentMonitor/index.vue"),
        meta: { key: "cs:agentMonitor", title: "智能体监控" }
    }
]

const csBilling = [
    {
        path: "/cs/token-bill",
        name: "CsTokenBill",
        component: () => import("@/views/customer/csTokenBill/index.vue"),
        meta: { key: "cs:tokenBill", title: "Token日账单" }
    },
    {
        path: "/cs/seat-order",
        name: "CsSeatOrder",
        component: () => import("@/views/customer/csSeatOrder/index.vue"),
        meta: { key: "cs:seatOrder", title: "坐席购买订单" }
    }
]

const csSystemConfig = [
    {
        path: "/cs/system-config",
        name: "CsSystemConfig",
        component: () => import("@/views/customer/csSystemConfig/index.vue"),
        meta: { key: "cs:systemConfig", title: "系统配置" }
    }
]

const csSettings = [    {
        path: "/cs/settings",
        name: "csSettings",
        component: () => import("@/views/customer/csSettings/index.vue"),
        meta: { key: "cs:settings", title: "客服系统配置" }
    },
    {
        path: "/cs/settings/llm",
        name: "csSettingsLlm",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "llm" },
        meta: { key: "cs:settings:llm", title: "大模型配置", tab: "llm" }
    },
    {
        path: "/cs/settings/vector",
        name: "csSettingsVector",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "vector" },
        meta: { key: "cs:settings:vector", title: "向量数据库", tab: "vector" }
    },
    {
        path: "/cs/settings/s3",
        name: "csSettingsS3",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "s3" },
        meta: { key: "cs:settings:s3", title: "S3 存储", tab: "s3" }
    },
    {
        path: "/cs/settings/translation",
        name: "csSettingsTranslation",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "translation" },
        meta: { key: "cs:settings:translation", title: "翻译配置", tab: "translation" }
    },
    {
        path: "/cs/settings/word",
        name: "csSettingsWord",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "word" },
        meta: { key: "cs:settings:word", title: "敏感词管理", tab: "word" }
    },
    {
        path: "/cs/settings/system",
        name: "csSettingsSystem",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "system" },
        meta: { key: "cs:settings:system", title: "系统配置", tab: "system" }
    },
    {
        path: "/cs/settings/smtp",
        name: "csSettingsSmtp",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "smtp" },
        meta: { key: "cs:settings:smtp", title: "邮件发件人配置", tab: "smtp" }
    },
    {
        path: "/cs/settings/alert",
        name: "csSettingsAlert",
        component: () => import("@/views/customer/csSettings/index.vue"),
        props: { onlyTab: "system" },
        meta: { key: "cs:settings:alert", title: "客服路由告警配置", tab: "system" }
    }
]

const csAdmin = [
    {
        path: "/cs/admin/groups",
        name: "csAdminGroups",
        component: () => import("@/views/customer/csAdmin/index.vue"),
        props: { onlyTab: "groups" },
        meta: { key: "cs:admin:groups", title: "客服组管理", tab: "groups" }
    }
]

export const manageRouters = [
    ...saasAudit,
    ...privateDeployAudit,
    ...company,
    ...finance,
    ...share,
    ...packageManage,
    ...dispatch,
    ...auditLog,
    ...releaseNotes,
    ...agent,
    ...csRegion,
    ...csEnterpriseManage,
    ...csSeatManage,
    ...csLicenseMapping,
    ...csAgentTemplate,
    ...csAgentMonitor,
    ...csSettings,
    ...csBilling,
    ...csSystemConfig,
    ...csStats,
    ...csAdmin,
];
