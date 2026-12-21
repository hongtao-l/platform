import { useAppStore } from "@/stores/app.js"
import { request } from "@/utils/request.js"

// =============================================================
// 设备SDK云编译 API
// =============================================================

// ---------- 编译链 ----------
export function getToolchainListAPI(data) {
  const app = useAppStore()
  const params = { ...data }
  if (!app.isPlatform) delete params.companyId
  return request.Post("/compile/toolchain/list", params, { meta: {} })
}
export function toolchainMultipartInitAPI(data) {
  return request.Post("/compile/toolchain/multipartInit", data, { meta: {} })
}
export function toolchainPartUrlAPI(data) {
  return request.Post("/compile/toolchain/partUrl", data, { meta: {} })
}
export function toolchainUploadedPartsAPI(data) {
  return request.Post("/compile/toolchain/uploadedParts", data, { meta: {} })
}
export function toolchainMultipartCompleteAPI(data) {
  return request.Post("/compile/toolchain/multipartComplete", data, { meta: {} })
}
export function toolchainMultipartAbortAPI(data) {
  return request.Post("/compile/toolchain/multipartAbort", data, { meta: {} })
}
export function updateToolchainAPI(data) {
  return request.Post("/compile/toolchain/update", data, { meta: {} })
}
export function deleteToolchainAPI(id) {
  return request.Delete("/compile/toolchain/delete", {}, { meta: {}, params: { id } })
}
export function getToolchainDetailAPI(id) {
  return request.Get("/compile/toolchain/get", { meta: {}, params: { id } })
}
export function toolchainOpsReuploadAPI(id) {
  return request.Post("/compile/toolchain/opsReupload", { id }, { meta: {} })
}

// ---------- SDK服务 ----------
export function getSdkCategoryListAPI() {
  return request.Get("/compile/sdkService/categoryList", { meta: {} })
}
export function getSdkServiceListAPI(data) {
  return request.Post("/compile/sdkService/list", data, { meta: {} })
}
export function getSdkServiceOptionsAPI(params) {
  return request.Get("/compile/sdkService/options", { meta: {}, params })
}
export function addSdkServiceAPI(data) {
  return request.Post("/compile/sdkService/add", data, { meta: {} })
}
export function updateSdkServiceAPI(data) {
  return request.Post("/compile/sdkService/update", data, { meta: {} })
}
export function updateSdkServiceStatusAPI(data) {
  return request.Post("/compile/sdkService/status", data, { meta: {} })
}

// ---------- 编译任务 ----------
export function getCompileTaskListAPI(data) {
  const app = useAppStore()
  const params = { ...data }
  if (!app.isPlatform) delete params.companyId
  return request.Post("/compile/task/list", params, { meta: {} })
}
export function createCompileTaskAPI(data) {
  return request.Post("/compile/task/create", data, { meta: {} })
}
export function cancelCompileTaskAPI(data) {
  return request.Post("/compile/task/cancel", data, { meta: {} })
}
export function getCompileTaskLogAPI(params) {
  return request.Get("/compile/task/log", { meta: { notMessage: true }, params })
}
export function downloadCompileArtifactAPI(id) {
  return request.Get("/compile/task/download", { meta: { requestType: "blob", notMessage: true }, params: { id } })
}
export function getCompileTaskDetailAPI(id) {
  return request.Get("/compile/task/get", { meta: {}, params: { id } })
}
export function getCompileTagListAPI(data) {
  return request.Post("/compile/tag/list", data, { meta: { notMessage: true } })
}
