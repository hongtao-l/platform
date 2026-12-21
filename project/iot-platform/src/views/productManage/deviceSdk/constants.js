// 设备SDK云编译 常量

// 编译链状态（OSS/运维两阶段合并为单一 status）
export const TOOLCHAIN_STATUS = { OSS_UPLOADING: 1, OSS_FAILED: 2, OPS_UPLOADING: 3, OPS_FAILED: 4, AVAILABLE: 10 }
export const TOOLCHAIN_STATUS_MAP = {
  1: { label: "上传OSS中", color: "processing" },
  2: { label: "上传OSS失败", color: "error" },
  3: { label: "上传运维系统中", color: "processing" },
  4: { label: "上传运维系统失败", color: "error" },
  10: { label: "可用", color: "success" },
}

// 编译任务状态
export const TASK_STATUS = { QUEUED: 1, RUNNING: 2, SUCCESS: 3, FAILED: 4, CANCELLED: 5 }
export const TASK_STATUS_MAP = {
  1: { label: "排队中", color: "default" },
  2: { label: "编译中", color: "processing" },
  3: { label: "已完成", color: "success" },
  4: { label: "失败", color: "error" },
  5: { label: "已取消", color: "default" },
}

// SDK服务状态
export const SDK_SERVICE_STATUS = { ONLINE: 1, OFFLINE: 2 }

// 文件大小上限（不校验后缀）
export const TOOLCHAIN_MAX_SIZE = 2 * 1024 * 1024 * 1024 // 2GB

// 默认功能开关（OFF=0）
export function defaultSwitches() {
  return { enableMbedtls: 0, enableWebrtc: 0, enableGb28181: 0, enableOnvif: 0, enableRtsp: 0, enableRf: 0 }
}

// 编译日志下载文件名：编译任务日志-{流水号}.log
// 流水号为雪花 ID（业务约定，见页面设计 §5.2），缺失时退回任务 ID，避免出现无意义/空文件名
export function buildCompileLogFileName(row) {
  const serial = row?.serialNumber || row?.id || "compile"
  return `编译任务日志-${serial}.log`
}

// 编译链目录结构 demo：纯前端静态资源，随 front/public/ 一起发布（无后端接口）
// 资源名固定为 demo.zip，与 public 下的文件名严格一致；此处只定义路径，避免调用处散落硬编码
export const TOOLCHAIN_DEMO_SOURCE = "demo.zip"

// demo 静态资源访问地址。base 由调用处传 import.meta.env.BASE_URL（构建期注入），
// 这里做成纯函数以便单测：拼接时必须补上中间的 "/"，并兜底误传的空值（如 undefined/null/""）
export function buildToolchainDemoUrl(base) {
  const b = String(base ?? "")
  const prefix = b === "" || b.endsWith("/") ? b : `${b}/`
  return `${prefix}${TOOLCHAIN_DEMO_SOURCE}`
}

// 下载文件名与静态资源名解耦：不改动 public 下的原始文件，仅重命名"下载后保存"的名字，
// 让用户在本地一眼看出用途（裸 demo.zip 无法辨识）。文件名不额外加 .zip 后缀（源名已带）
export function buildToolchainDemoFileName() {
  return "编译链目录结构demo.zip"
}

// 文件大小格式化
export function formatFileSize(size) {
  if (!size || size <= 0) return "-"
  const units = ["B", "KB", "MB", "GB", "TB"]
  let i = 0
  let n = Number(size)
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(i === 0 ? 0 : 2)}${units[i]}`
}
