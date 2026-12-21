import { request } from "@/utils/request.js";

/**
 * @description 创建产测工具版本（平台）
 */
export function createProduceTool(data) {
  return request.Post("/produce/tool/create", data, {
    meta: {}
  });
}

/**
 * @description 产测工具版本列表（平台）
 */
export function listProduceTool(data) {
  return request.Post("/produce/tool/list", data, {
    meta: {}
  });
}

/**
 * @description 获取最新产测工具版本
 */
export function getLatestProduceTool() {
  return request.Get("/produce/tool/latest", {
    meta: {}
  });
}

/**
 * @description 删除产测工具版本（平台）
 */
export function deleteProduceTool(id) {
  return request.Delete(`/produce/tool/delete/${id}`, {}, {
    meta: {}
  });
}

/**
 * @description 下载产测工具（返回 Blob）
 */
export function downloadProduceTool(id) {
  return request.Get(`/produce/tool/download/${id}`, {
    meta: { requestType: "blob" }
  });
}
