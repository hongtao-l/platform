import { request } from '@/utils/request.js'

/** 创建任务前校验用户 */
export function validateMultiGiftUser(data) {
    return request.Post('/package/multiGift/user/validate', data)
}

/** 多设备套餐选项 */
export function getMultiGiftPackages(params) {
    return request.Get('/package/multiGift/package/list', { params })
}

/** 创建任务（同时生成 0 元订单） */
export function addMultiGiftTask(data) {
    return request.Post('/package/multiGift/task', data)
}

/** 任务列表（分页） */
export function getMultiGiftTaskList(params) {
    return request.Get('/package/multiGift/task/list', { params })
}

/** 任务详情 */
export function getMultiGiftTaskDetail(id) {
    return request.Get(`/package/multiGift/task/${id}`)
}

/** 设备合法性 / 重复赠送校验（stage=1/3） */
export function validateMultiGiftTargets(id, data) {
    return request.Post(`/package/multiGift/task/${id}/validate`, data)
}

/** 提交设备开通 */
export function openMultiGiftTargets(id, data) {
    return request.Post(`/package/multiGift/task/${id}/open`, data)
}

/** 开通记录列表（分页） */
export function getMultiGiftRecordList(id, params) {
    return request.Get(`/package/multiGift/task/${id}/record/list`, { params })
}

/** 开通记录导出（CSV Blob） */
export function exportMultiGiftRecords(id, params) {
    return request.Get(`/package/multiGift/task/${id}/record/export`, {
        params,
        meta: { requestType: 'blob' },
    })
}
