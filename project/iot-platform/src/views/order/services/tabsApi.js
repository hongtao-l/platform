// 双 tab 的接口装配（运行时）
//
// 两 tab 的查询 / 统计 / 导出 / 套餐下拉 / 列配置接口一一对应，
// （导出文件名由后端 Logic 决定，前端不参与，故不在此配置）
// 唯一差异是后端注入的可见范围（自有订单 vs 分入本企业的分成订单）。
// 集中在此，避免在组件里散落 if/else 选错接口。
//
// 纯判定逻辑（canRefund / emptyText / buildQueryParams）在 tabMeta.js —— 那边不引 API，便于单测。

import {
    getServicesOrderList,
    getServicesOrderSummary,
    exportServicesOrder,
    getVasOrderPackageOptions,
    getServicesTableViewConfig,
    setServicesTableViewConfig,
    getShareOrderList,
    getShareOrderStatistics,
    exportShareOrderList,
    getShareOrderPackageOptions,
    getShareOrderListViewConfig,
    setShareOrderListViewConfig,
} from '@/api/order/services.js'

import { ORDER_TAB_VAS, ORDER_TAB_SHARE, ORDER_TAB_SHARE_PLATFORM } from './tabMeta.js'

export const ORDER_TAB_API = {
    [ORDER_TAB_VAS]: {
        list: getServicesOrderList,
        statistics: getServicesOrderSummary,
        export: exportServicesOrder,
        packageOptions: getVasOrderPackageOptions,
        getViewConfig: getServicesTableViewConfig,
        setViewConfig: setServicesTableViewConfig,
    },
    [ORDER_TAB_SHARE]: {
        list: getShareOrderList,
        statistics: getShareOrderStatistics,
        export: exportShareOrderList,
        packageOptions: getShareOrderPackageOptions,
        getViewConfig: getShareOrderListViewConfig,
        setViewConfig: setShareOrderListViewConfig,
    },
    // 平台「企业分成订单」：与企业分成订单共用接口，由后端按角色返回全平台 pair 数据
    [ORDER_TAB_SHARE_PLATFORM]: {
        list: getShareOrderList,
        statistics: getShareOrderStatistics,
        export: exportShareOrderList,
        packageOptions: getShareOrderPackageOptions,
        getViewConfig: getShareOrderListViewConfig,
        setViewConfig: setShareOrderListViewConfig,
    },
}

/**
 * 取指定 tab 的接口集合；未知 key 回退到 App订单 tab（key=vas，接口前缀 /order/vas/*）。
 * @param {string} mode
 */
export function getTabApi(mode) {
    return ORDER_TAB_API[mode] || ORDER_TAB_API[ORDER_TAB_VAS]
}
