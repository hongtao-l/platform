import { request } from "@/utils/request.js"

const BASE = "/audit-log"

/** 平台内部操作日志列表 */
export function getPlatformLogListAPI(data) {
    return request.Post(`${BASE}/platform/list`, data, {
        meta: {  }
    })
}

/** 企业汇总列表 */
export function getCompanySummaryAPI(data) {
    return request.Post(`${BASE}/company-summary`, data, {
        meta: {  }
    })
}

/** 指定企业日志明细 */
export function getCompanyLogListAPI(data) {
    return request.Post(`${BASE}/company-logs`, data, {
        meta: {  }
    })
}

/** 本企业操作日志列表（企业侧） */
export function getOpLogListAPI(data) {
    return request.Post(`${BASE}/list`, data, {
        meta: {  }
    })
}

/** 操作日志详情 */
export function getOpLogDetailAPI(data) {
    return request.Post(`${BASE}/detail`, data, {
        meta: {  }
    })
}

/** 获取操作模块树（级联筛选器选项） */
export function getModuleTreeAPI() {
    return request.Post(`${BASE}/module-tree`, {}, {
        meta: {  }
    })
}
