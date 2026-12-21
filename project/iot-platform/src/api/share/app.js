import { request } from '@/utils/request.js'

/** 覆盖分润license（剔除重复license） */
export function overwriteShareLicense(data) {
  return request.Post('/profitShare/batch/overwrite', data, {
    meta: { notMessage: true },
  })
}

/** 获取App分润列表 */
export function getShareAppList(params) {
  return request.Get('/profitShare/batch/list', {
    params,
  })
}

/** 创建App分润 */
export function createShareApp(data) {
  return request.Post('/profitShare/batch', data, {
    meta: {
      notMessage: true
    }
  })
}

/** 删除App分润 */
export function deleteShareApp(batchId) {
  return request.Delete(`/profitShare/batch/${batchId}`)
}

/** 获取分润详情（管理分润） */
export function getShareAppDetail(batchId) {
  return request.Get(`/profitShare/batch/detail/${batchId}`)
}
/** 新增设备分润（管理分润） */
export function addDeviceShare(data) {
  return request.Post(`/profitShare/batch/deviceShare`, data)
}


/** 添加直接分润 */
export function addDirectShare(data) {
  return request.Post('/profitShare/batch/directShare', data)
}


/** 更新直接分润比例 */
export function updateDirectShareRate(data) {
  return request.Put('/finance/profitShare/app/direct', data)
}


/** 获取设备分销批次列表 */
export function getDeviceDistributionBatchList(params) {
  return request.Get('/profitShare/batch/distributionBatch/list', {
    params,
  })
}

/** 获取生产批次列表（按产品ID） */
export function getProductionBatchList(params) {
  return request.Get('/profitShare/produceOrder/list', {
    params,
  })
}

/** 获取分润子列表（直接分润 + 分销分润） */
export function getShareChildList(params) {
  return request.Get('/profitShare/batch/childList', {
    params,
  })
}

/** 更新分润比例（通用） */
export function updateShareRate(data) {
  return request.Put('/profitShare/batch/shareRate', data)
}

/** 下载可分配设备 */
export function exportAvailableDevice(batchId) {
  return request.Get(`/profitShare/batch/availableDevice/export/${batchId}`, {
    meta: { requestType: 'blob' },
  })
}

/** 获取子批次设备列表 */
export function getChildBatchDeviceList(batchId, params) {
  return request.Get(`/profitShare/batch/device/list/${batchId}`, {
    params,
  })
}

/** 导出子批次设备列表 */
export function exportChildBatchDevice(batchId) {
  return request.Get(`/profitShare/batch/device/export/${batchId}`, {
    meta: { requestType: 'blob' },
  })
}

/** 根据AppID获取应用详情 */
export function getAppInfoByAppIds(data) {
  return request.Post('/app/appInfo', data)
}
