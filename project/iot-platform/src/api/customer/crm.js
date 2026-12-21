import { request } from '@/utils/request.js'

// ==================== 客户跟踪列表 ====================
export function getCrmCustomerList(data) {
    return request.Post('/crm/customer/list', data, { meta: {} })
}

// ==================== 客户跟踪详情 ====================
export function getCrmCustomerDetail(companyId) {
    return request.Get(`/crm/customer/detail/${companyId}`, { meta: {} })
}

// ==================== 编辑保存 ====================
export function saveCrmCustomer(data) {
    return request.Post('/crm/customer/save', data, { meta: {} })
}

// ==================== 归档/恢复 ====================
export function archiveCrmCustomer(companyId) {
    return request.Post(`/crm/customer/archive/${companyId}`, {}, { meta: {} })
}

export function restoreCrmCustomer(companyId) {
    return request.Post(`/crm/customer/restore/${companyId}`, {}, { meta: {} })
}

// ==================== 批量操作 ====================
export function batchArchiveCrmCustomer(data) {
    return request.Post('/crm/customer/batchArchive', data, { meta: {} })
}

export function batchTransferCrmCustomer(data) {
    return request.Post('/crm/customer/batchTransfer', data, { meta: {} })
}

// ==================== 数据看板 ====================
export function getCrmDashboard(companyId, params) {
    return request.Get(`/crm/customer/dashboard/${companyId}`, { params, meta: {} })
}

// ==================== 项目复盘 ====================
export function getCrmReviewList(companyId, params) {
    return request.Get(`/crm/review/list/${companyId}`, { params, meta: {} })
}

export function saveCrmReview(data) {
    return request.Post('/crm/review/save', data, { meta: {} })
}

export function deleteCrmReview(id) {
    return request.Delete(`/crm/review/delete/${id}`, {}, { meta: {} })
}

// ==================== 标签管理 ====================
export function getCrmTagCategoryList() {
    return request.Get('/crm/tag/categoryList', { meta: {} })
}

export function saveCrmTagCategory(data) {
    return request.Post('/crm/tag/categorySave', data, { meta: {} })
}

export function deleteCrmTagCategory(id) {
    return request.Delete(`/crm/tag/categoryDelete/${id}`, {}, { meta: {} })
}

export function getCrmTagList(params) {
    return request.Get('/crm/tag/list', { params, meta: {} })
}

export function saveCrmTag(data) {
    return request.Post('/crm/tag/save', data, { meta: {} })
}

export function deleteCrmTag(id) {
    return request.Delete(`/crm/tag/delete/${id}`, {}, { meta: {} })
}

export function updateCrmTagCategorySort(data) {
    return request.Post('/crm/tag/categorySort', data, { meta: {} })
}

export function updateCrmTagSort(data) {
    return request.Post('/crm/tag/sort', data, { meta: {} })
}

// ==================== 客服账号数据源（责任人下拉、批量转移） ====================
export function getCsSelectOptions() {
    return request.Get('/csAccount/selectOptions', { meta: {} })
}

// ==================== 视图配置 ====================
export function getCrmViewConfig() {
    return request.Get('/crm/config/viewConfig', { meta: {} })
}

export function saveCrmViewConfig(data) {
    return request.Post('/crm/config/viewConfig', data, { meta: {} })
}

// ==================== 统计 ====================
export function getCrmCustomerStats() {
    return request.Get('/crm/customer/stats', { meta: {} })
}

// ==================== 出货计划 ====================
export function getShipmentPlanList(data) {
    return request.Post('/crm/shipmentPlan/list', data, { meta: {} })
}

export function saveShipmentPlan(data) {
    return request.Post('/crm/shipmentPlan/save', data, { meta: {} })
}

export function deleteShipmentPlan(id) {
    return request.Delete(`/crm/shipmentPlan/delete/${id}`, {}, { meta: {} })
}

// ==================== 服务排期 ====================
export function getServiceScheduleList(data) {
    return request.Post('/crm/serviceSchedule/list', data, { meta: {} })
}

export function saveServiceSchedule(data) {
    return request.Post('/crm/serviceSchedule/save', data, { meta: {} })
}

export function deleteServiceSchedule(id) {
    return request.Delete(`/crm/serviceSchedule/delete/${id}`, {}, { meta: {} })
}
