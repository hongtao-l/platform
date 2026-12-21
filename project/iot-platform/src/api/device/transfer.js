import { request } from "@/utils/request.js";

const server = "lanYongQiang";

// 获取可转移设备列表（含冲突检测）
export function getTransferAvailableDevicesAPI(params) {
  return request.Get("/deviceTransfer/availableDevices", {
    params,
    meta: { server },
  });
}

// 获取可转移产品列表（含可用设备数量）
export function getTransferProductsAPI(targetCompanyId) {
  return request.Get("/deviceTransfer/transferProducts", {
    params: { targetCompanyId },
    meta: { server },
  });
}

// 获取生产工单列表（含可用设备数量）
export function getTransferProductionOrdersAPI(productId) {
  return request.Get("/deviceTransfer/productionOrders", {
    params: { productId },
    meta: { server },
  });
}

// 检测设备转移冲突
export function checkTransferConflictAPI(data) {
  return request.Post("/deviceTransfer/checkConflict", data, {
    meta: { server },
  });
}

// 发起设备转移
export function createTransferAPI(data) {
  return request.Post("/deviceTransfer/create", data, {
    meta: { server },
  });
}

// 撤销转移
export function revokeTransferAPI(data) {
  return request.Post("/deviceTransfer/revoke", data, {
    meta: { server },
  });
}

// 确认接收
export function receiveTransferAPI(data) {
  return request.Post("/deviceTransfer/receive", data, {
    meta: { server },
  });
}

// 拒绝接收
export function rejectTransferAPI(data) {
  return request.Post("/deviceTransfer/reject", data, {
    meta: { server },
  });
}

// 转移任务列表
export function listTransfersAPI(params) {
  return request.Get("/deviceTransfer/list", {
    params,
    meta: { server },
  });
}

// 转移明细
export function getTransferDetailAPI(params) {
  return request.Get("/deviceTransfer/detail", {
    params,
    meta: { server },
  });
}

// 转移设备清单（分页）
export function getTransferDevicesAPI(params) {
  return request.Get("/deviceTransfer/devices", {
    params,
    meta: { server },
  });
}

// 导出设备清单
export function exportTransferDevicesAPI(params) {
  return request.Get("/deviceTransfer/export", {
    params,
    meta: { requestType: "blob", server },
  });
}
