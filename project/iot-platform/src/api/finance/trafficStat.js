import { request } from "@/utils/request.js";

/* ========== 设备流量统计（平台专属） ==========
 * 按企业维度查看全平台公有云（设备）流量，下钻到企业内产品；只统计、不产生计费。
 * 后端契约见 herness/02-技术设计/golang端/技术方案/设备流量统计-技术方案.md §4。
 */

/** 一级企业流量列表（分页） */
export function getTrafficStatCompanyList(params) {
    return request.Get("/finance/traffic/stat/company/list", {
        params,
        meta: {},
    });
}

/** 企业国内外汇总（流量明细抽屉顶部；时间继承一级列表筛选） */
export function getTrafficStatCompanySummary(params) {
    return request.Get("/finance/traffic/stat/company/summary", {
        params,
        meta: {},
    });
}

/** 产品汇总列表（分页） */
export function getTrafficStatProductList(params) {
    return request.Get("/finance/traffic/stat/product/list", {
        params,
        meta: {},
    });
}

/** 导出企业流量（CSV，blob） */
export function exportTrafficStatCompany(params) {
    return request.Get("/finance/traffic/stat/company/export", {
        params,
        meta: { requestType: "blob" },
    });
}

/** 导出产品流量（多 Sheet Excel，blob；按查询条件） */
export function exportTrafficStatProduct(params) {
    return request.Get("/finance/traffic/stat/product/export", {
        params,
        meta: { requestType: "blob" },
    });
}

/** 导出单产品流量（多 Sheet Excel，blob；scope=1 全部 / 2 按月选择） */
export function exportTrafficStatSingleProduct(params) {
    return request.Get("/finance/traffic/stat/product/single/export", {
        params,
        meta: { requestType: "blob" },
    });
}
