import { createMenu } from "@/api/system/menu.js"
import { dynamicUpdateTitle } from "./index.js"
import { entDataRouters } from "./entData.js"


const production = [
    {
        path: "/production/productionOrder",
        component: () => import("@/views/production/productionOrder/index.vue"),
        meta: {
            key: "production:productionOrder",

            title: "生产工单",
        }
    },
    {
        path: "/production/addProductionOrder",
        component: () => import("@/views/production/productionOrder/addOrder.vue"),
        beforeEnter: [dynamicUpdateTitle],
        meta: {
            key: "production:addProductionOrder",

            title: "创建工单",
        }
    },

    {
        path: "/production/productionOrderDetail",
        component: () => import("@/views/production/productionOrder/orderDetail.vue"),
        meta: {
            key: "production:productionOrderDetail",

            title: "工单详情",
        }
    },
    {
        path: "/production/prodTestAccount",
        component: () => import("@/views/production/testAccount/index.vue"),
        meta: {
            key: "production:prodTestAccount",

            title: "产测账号",
        }
    },

    {
        path: "/production/tag",
        component: () => import("@/views/production/tag/index.vue"),
        meta: {
            key: "production:tag",
            title: "标签管理",
        }
    },
        {
        path: "/production/license-query",
        component: () => import("@/views/production/licenseQuery/index.vue"),
        meta: {
            key: "production:licenseQuery",
            title: "License查询",
        }
    },
    {
        path: "/production/prodTestAfterSales",
        component: () => import("@/views/production/prodTestAfterSales/index.vue"),
        meta: {
            key: "production:prodTestAfterSales",
            title: "产测售后",
        }
    },
    {
        path: "/production/testStatistics",
        component: () => import("@/views/production/testStatistics/index.vue"),
        meta: {
            key: "production:testStatistics",
            title: "产测统计",
        }
    },
    {
        path: "/production/prodTestTool",
        component: () => import("@/views/production/prodTestTool/index.vue"),
        meta: {
            key: "production:prodTestTool",
            title: "产测工具管理",
        }
    },
    {
        path: "/production/uniqueid-license",
        component: () => import("@/views/production/uniqueIdLicense/index.vue"),
        meta: {
            key: "production:uniqueIdLicense",
            title: "外部授权码",
        }
    },

]




const company = [
    {
        path: "/company/list",
        component: () => import("@/views/company/companyList/index.vue"),
        meta: {
            key: "company:list",
            title: "下级企业",
        }
    },
    {
        path: "/company/cooperation",
        component: () => import("@/views/company/cooperationCompany/index.vue"),
        meta: {
            key: "company:cooperation",
            title: "合作企业",
        }
    },
    {
        path: "/company/info",
        component: () => import("@/views/company/companyInfo/index.vue"),
        meta: {
            key: "company:info",
            title: "企业信息",
        }
    },
    {
        path: "/company/brand",
        component: () => import("@/views/company/brand/index.vue"),
        meta: {
            key: "company:brand",
            title: "品牌设置",
        }
    },
    // {
    //     path: "/user/info",
    //     component: () => import("@/views/company/user/info.vue"),
    //     meta: {
    //         key: "user:info",
    //         title: "个人信息",
    //     }
    // },

]


export function aa() {
    const list = cost.map(e => {
        return {
            menuName: e.meta.title,
            icon: '',
            parentId: 157,
            path: '',
            component: '',
            perms: e.meta.key,
            orderNum: 0,
            status: 1,
            menuType: 2,
            remark: '',
            isVisible: 0
        }
    })
    console.log(list)
    list.forEach(e => {
        createMenu(e).then(e => {

        })
    })
}
const cost2 = [

]
const cost = [
    {
        path: "/cost/consumption/account",
        component: () => import("@/views/cost/consumptionAccount/index.vue"),
        meta: {
            key: "cost:consumption:account",
            title: "消费账户",
        }
    },
    {
        path: "/cost/commission/order",
        component: () => import("@/views/cost/commissionOrder/index.vue"),
        meta: {
            key: "cost:commission:order",
            title: "订单抽佣",
        }
    },

    {
        path: "/cost/fundmanage/Income2expenditure",
        component: () => import("@/views/cost/fundmanage/Income2expenditure/index.vue"),
        meta: {
            key: "cost:fundmanage:Income2expenditure",
            title: "收支明细",
        }
    },
    {
        path: "/cost/invoice",
        component: () => import("@/views/cost/invoice/index.vue"),
        meta: {
            key: "cost:invoice",

            title: "发票管理",
        }
    },
    {
        path: "/cost/income",
        component: () => import("@/views/cost/income/index.vue"),
        meta: {
            key: "cost:income",
            title: "收益账户",
        }
    },
    {
        path: "/cost/withdrawalIncome",
        component: () => import("@/views/cost/withdrawalIncome/index.vue"),
        meta: {
            key: "cost:withdrawalIncome",
            title: "收益提现",
        }
    },

    {
        path: "/cost/invoice/manage",
        component: () => import("@/views/cost/invoice/manage/index.vue"),
        meta: {
            key: "cost:invoice:manage",

            title: "管理发票信息和接收方式",
        }
    },
    {
        path: "/cost/invoice/apply",
        component: () => import("@/views/cost/invoice/apply/index.vue"),
        meta: {
            key: "cost:invoice:apply",

            title: "申请开票",
        }
    },
    {
        path: "/cost/invoice/info",
        component: () => import("@/views/cost/invoice/info/index.vue"),
        meta: {
            key: "cost:invoice:info",
            title: "开票详情",
        }
    },
    {
        // 企业端设备流量账单（平台端同路由另注册在 router/manage.js，key 保持一致）
        path: "/cost/traffic-bill",
        component: () => import("@/views/cost/trafficBill/index.vue"),
        meta: {
            key: "cost:trafficBill",
            title: "设备流量账单",
        }
    }
]



const packageManage = [
    {
        path: "/package/config",
        component: () => import("@/views/packageManage/packageConfig/index.vue"),
        meta: {
            key: "package:config",
            title: "套餐配置",
        }
    },
    {
        path: "/package/gift",
        component: () => import("@/views/packageManage/gift/index.vue"),
        meta: {
            key: "package:gift",
            title: "赠送套餐",
        }
    },
    {
        path: "/package/multi-gift",
        component: () => import("@/views/packageManage/multiGift/index.vue"),
        meta: {
            key: "package:multiGift",
            title: "多设备套餐开通",
        }
    },
    {
        path: "/package/admin",
        component: () => import("@/views/packageManage/admin/index.vue"),
        meta: {
            key: "package:admin",
            title: "超管开关套餐",
        }
    },
    {
        path: "/package/service",
        component: () => import("@/views/packageManage/service/index.vue"),
        meta: {
            key: "package:service",
            title: "套餐服务管理",
        }
    },
    {
        path: "/package/template",
        component: () => import("@/views/packageManage/template/index.vue"),
        meta: {
            key: "package:template",
            title: "套餐模板管理",
        }
    },
    {
        path: "/package/transfer",
        component: () => import("@/views/packageManage/transfer/index.vue"),
        meta: {
            key: "package:transfer",
            title: "套餐转移",
        }
    },
]


const application = [
    {
        path: "/applicationService/merchant/platform",
        component: () => import("@/views/applicationService/merchant/platform/index.vue"),
        meta: {
            key: "applicationService:merchant:platform",
            title: "平台商户号",
        }
    },
    {
        path: "/applicationService/merchant/enterprise",
        component: () => import("@/views/applicationService/merchant/enterprise/index.vue"),
        meta: {
            key: "applicationService:merchant:enterprise",
            title: "企业商户号",
        }
    },
    {
        path: "/applicationService/config",
        component: () => import("@/views/applicationService/config/index.vue"),
        meta: {
            key: "applicationService:config",
            title: "应用配置",
        }
    },
    {
        path: "/applicationService/oemDev",
        component: () => import("@/views/applicationService/oemDev/index.vue"),
        meta: {
            key: "applicationService:oemDev",
            title: "AI开发任务",
        }
    }
]
const fourGCard = [
    {
        path: "/4g/cardDefinition",
        component: () => import("@/views/4G/cardDefinition/index.vue"),
        meta: {
            key: "4g:cardDefinition",
            title: "卡商定义",
        }
    },
    {
        path: "/4g/cardDealerConfig",
        component: () => import("@/views/4G/cardConfig/index.vue"),
        meta: {
            key: "4g:cardDealerConfig",
            title: "卡商管理",
        }
    },
    {
        path: "/4g/cardConfig",
        component: () => import("@/views/4G/4GCardManage/index.vue"),
        meta: {
            key: "4g:cardConfig",
            title: "4G卡管理",
        }
    },
    {
        path: "/4g/allocation/history",
        component: () => import("@/views/4G/4GCardManage/viewHistory.vue"),
        meta: {
            key: "4g:allocation:history",
            title: "查看调拨记录",
        }
    },
]

const share = [
    {
        path: "/share/profit/app",
        component: () => import("@/views/share/app/index.vue"),
        meta: {
            key: "share:profit:app",
            title: "App分润",
        }
    },
    {
        path: "/share/profit/again",
        component: () => import("@/views/share/again/index.vue"),
        meta: {
            key: "share:profit:again",
            title: "分润再分配",
        }
    },
    {
        path: "/share/profit/expend",
        component: () => import("@/views/share/expend/index.vue"),
        meta: {
            key: "share:profit:expend",
            title: "分润支出",
        }
    },
    {
        path: "/share/profit/income",
        component: () => import("@/views/share/income/index.vue"),
        meta: {
            key: "share:profit:income",
            title: "分润收益",
        }
    },
    {
        path: "/share/business-config",
        component: () => import("@/views/share/businessConfig/index.vue"),
        meta: {
            key: "share:profit:businessConfig",
            title: "分润商务配置",
        }
    },






]
const adProfitShare = [
    {
        path: "/share/ad-profit/config",
        component: () => import("@/views/share/adProfit/config/index.vue"),
        meta: {
            key: "share:adProfit:config",
            title: "分润配置",
        }
    },
    {
        path: "/share/ad-profit/expend",
        component: () => import("@/views/share/adProfit/expend/index.vue"),
        meta: {
            key: "share:adProfit:expend",
            title: "分润支出",
        }
    },
    {
        path: "/share/ad-profit/income",
        component: () => import("@/views/share/adProfit/income/index.vue"),
        meta: {
            key: "share:adProfit:income",
            title: "分润收益",
        }
    },
]

// 企业端数据模块：菜单「数据 → 经营看板」下（perms 与后端 menu 下发一致）
const entDataBoard = [
    {
        path: "/ent-data/ad-revenue",
        component: () => import("@/views/entData/adRevenue/index.vue"),
        meta: {
            key: "data:operationBoard:adRevenue",
            title: "App广告收益",
        }
    },
]
const distribution = [
    {
        path: "/distribution/my",
        component: () => import("@/views/distribution/my/index.vue"),
        meta: {
            key: "distribution:my",
            title: "我的设备分销",
        }
    },
    {
        path: "/distribution/proxy",
        component: () => import("@/views/distribution/proxy/index.vue"),
        meta: {
            key: "distribution:proxy",
            title: "代理设备分销",
        }
    },
]

const operation = [
       {
        path: "/operation/userGroup",
        component: () => import("@/views/operation/userGroup/index.vue"),
        meta: {
            key: "operation:userGroup",
            title: "用户分群",
        }
    },
       {
        path: "/operation/mall",
        component: () => import("@/views/operation/mall/index.vue"),
        meta: {
            key: "operation:mall",
            title: "商城位运营",
        }
    },
           {
        path: "/operation/mall/packageConfig",
        component: () => import("@/views/operation/mall/packageConfig.vue"),
        meta: {
            key: "operation:mall:packageConfig",
            title: "商城位套餐配置",
        }
    },
       {
        path: "/operation/recommended",
        component: () => import("@/views/operation/recommended/index.vue"),
        meta: {
            key: "operation:recommended",
            title: "推荐位运营",
        }
    },
       {
        path: "/operation/activity",
        component: () => import("@/views/operation/activity/index.vue"),
        meta: {
            key: "operation:activity",
            title: "活动位运营",
        }
    },
       {
        path: "/operation/activity/address",
        component: () => import("@/views/operation/activity/address.vue"),
        meta: {
            key: "operation:activity:address",
            title: "活动地址配置",
        }
    },
       {
        path: "/operation/activity/packageConfig/:strategyId",
        component: () => import("@/views/operation/activity/packageConfig.vue"),
        meta: {
            key: "operation:activity:packageConfig",
            title: "活动套餐配置",
        }
    },
       {
        path: "/operation/custom-sale",
        component: () => import("@/views/operation/customSale/index.vue"),
        meta: {
            key: "operation:customSale",
            title: "自定义售卖",
        }
    },
       {
        path: "/operation/custom-sale/config",
        component: () => import("@/views/operation/customSale/packageConfig.vue"),
        meta: {
            key: "operation:customSale:config",
            title: "功能入口套餐配置",
        }
    },
       {
        path: "/operation/adWhitelist",
        component: () => import("@/views/ad/whitelist/index.vue"),
        meta: {
            key: "ad:whitelist",
            title: "广告白名单",
        }
    },
       {
        path: "/operation/adSlot",
        component: () => import("@/views/ad/slot/global/index.vue"),
        meta: {
            key: "ad:slot",
            title: "广告配置管理",
        }
    },
       {
        path: "/operation/adStrategy",
        component: () => import("@/views/ad/strategy/global/index.vue"),
        meta: {
            key: "ad:strategy",
            title: "广告投放策略",
        }
    },
       {
        path: "/operation/vasConvert",
        component: () => import("@/views/operation/vasConvert/index.vue"),
        meta: {
            key: "operation:vasConvert:trialStrategy",
            title: "试用转化策略",
        }
    },
    {
        path: "/operation/cloudAd",
        component: () => import("@/views/operation/cloudAd/index.vue"),
        meta: {
            key: "operation:cloudAd",
            title: "VG定制广告规则",
        }
    },
    {
        path: "/operation/coupon",
        component: () => import("@/views/operation/coupon/index.vue"),
        meta: {
            key: "operation:coupon",
            title: "卡券列表",
        }
    },
    {
        path: "/operation/coupon/issue",
        component: () => import("@/views/operation/coupon/issueRecord.vue"),
        meta: {
            key: "operation:coupon:issue",
            title: "发放记录",
        }
    },
    {
        path: "/operation/coupon/records",
        component: () => import("@/views/operation/coupon/records.vue"),
        meta: {
            key: "operation:coupon:records",
            title: "核销记录",
        }
    },
    {
        path: "/operation/service-sku",
        component: () => import("@/views/operation/serviceSku/index.vue"),
        meta: {
            key: "operation:serviceSku",
            title: "服务SKU",
        }
    },
    {
        path: "/operation/mall-order",
        component: () => import("@/views/operation/mallOrder/index.vue"),
        meta: {
            key: "operation:mallOrder",
            title: "商城订单",
        }
    },
    {
        path: "/operation/mall-service-open",
        component: () => import("@/views/operation/mallServiceOpen/index.vue"),
        meta: {
            key: "operation:mallServiceOpen",
            title: "商城服务开通",
        }
    },
    {
        path: "/operation/promo/packageConfig",
        component: () => import("@/views/operation/promo/packageConfig.vue"),
        meta: {
            key: "operation:promo:packageConfig",
            title: "套餐配置(new)",
        }
    },
    {
        path: "/operation/promo/combo",
        component: () => import("@/views/operation/promo/combo.vue"),
        meta: {
            key: "operation:promo:combo",
            title: "套餐组合",
        }
    },
    {
        path: "/operation/promo/mall",
        component: () => import("@/views/operation/promo/mall.vue"),
        meta: {
            key: "operation:promo:mall",
            title: "商城位运营(new)",
        }
    },
    {
        path: "/operation/promo/activity",
        component: () => import("@/views/operation/promo/activity.vue"),
        meta: {
            key: "operation:promo:activity",
            title: "活动位运营(new)",
        }
    },
];
const saas = [
    {
        path: "/app/self-saas",
        component: () => import("@/views/saas/selfSaas/index.vue"),
        meta: {
            key: "app:selfSaas",
            title: "SaaS应用",
        }
    }
];

const privateDeploy = [
    {
        path: "/app/private-deploy",
        component: () => import("@/views/applicationService/privateDeploy/index.vue"),
        meta: {
            key: "app:privateDeploy",
            title: "私有部署",
        }
    }
];

const auditLog = [
    {
        path: "/audit-log",
        component: () => import("@/views/auditLog/company/index.vue"),
        meta: {
            key: "auditLog:log",
            title: "操作日志",
        }
    },
]

const serviceTracking = [
    {
        path: "/customer/service-tracking",
        component: () => import("@/views/customer/serviceTracking/index.vue"),
        meta: {
            key: "customer:serviceTrack",
            title: "服务跟踪",
        }
    },
]

export const userRouters = [
    ...entDataRouters,
    ...operation,
    ...production,
    ...company,
    ...cost,
    ...fourGCard,
    ...share,
    ...adProfitShare,
    ...entDataBoard,
    ...distribution,
    ...packageManage,
    ...application,
    ...saas,
    ...privateDeploy,
    ...auditLog,
    ...serviceTracking
]

/** 企业停用时仅展示的费用中心菜单树，直接替换 accountRouters */
export const costOnlyMenuTree = [
  {
    menuName: "费用中心",
    icon: "",
    path: "/cost",
    perms: "",
    menuType: 1,
    isVisible: 0,
    children: [
      { menuName: "消费账户", path: "/cost/consumption/account", perms: "cost:consumption:account", menuType: 2, isVisible: 0, children: [] },
    ]
  }
]
