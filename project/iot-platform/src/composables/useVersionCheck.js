// 版本感知（基于构建版本号轮询比对，静默强制刷新）
// 原理：
// 1. vite 构建时在 dist 生成 version.json（含 buildTime 时间戳，每次构建必变）
// 2. 前端定期 fetch(version.json, { cache: 'no-store' }) 绕过 HTTP 缓存获取最新版本号
// 3. 与「当前页面运行版本」比对，不一致 -> 静默强制刷新（加载新版本资源，并停留在本次导航的目标路由）
// 触发场景：应用启动、每 30 分钟、页面回到前台、路由切换（导航开始前）。
// 注意：version.json 部署时同样需避免被 CDN 长缓存，否则 fetch 拿到的仍是旧版本号。
// 另注意：本机制依赖页面 JS 已成功运行，故部署侧需保证 index.html 不被长缓存。

const VERSION_CHECK_INTERVAL = 30 * 60 * 1000 // 30 分钟
const MIN_CHECK_GAP = 30 * 1000 // 高频触发场景（路由切换/回前台）的最小检查间隔，避免重复请求

let checking = false // 防并发检查
let reloading = false // 防重复刷新
let lastCheckAt = 0 // 上次检查时间（节流用）

// 最近一次导航的目标路由（由路由守卫在导航开始前写入）。
// 检测到新版本时优先跳转到它：导航尚未确认时地址栏还是旧路由（应用启动时甚至停在 / ，
// reload 后会重新走 / 的 redirect 落到 /index），旧 chunk 404 中断导航时地址栏同样不会更新。
let pendingFullPath = null

let localBuildTime = null // 当前页面运行版本（首次启动时从 version.json 读取并缓存）

// 读取「当前页面运行版本」：首次启动时从 version.json 读取并缓存到内存。
// 读不到（网络异常/非 200/格式不符）返回 null -> 本轮跳过，下一轮会重新尝试。
// 不使用 localStorage 兜底：其值可能来自更早的构建，会与远端比对出「假新版本」而误刷新。
async function getLocalBuildTime() {
  if (localBuildTime != null) return localBuildTime
  try {
    const resp = await fetch(`${import.meta.env.BASE_URL || '/'}version.json`, { cache: 'no-store' })
    if (resp.ok) {
      const data = await resp.json()
      if (data && typeof data.buildTime === 'number') {
        localBuildTime = data.buildTime
        return localBuildTime
      }
    }
  } catch (e) {
    // 网络异常等，本轮跳过
  }
  return null
}

// 拼接部署 base 前缀：BASE_URL 为 '/' 时避免拼出 '//xxx'（协议相对地址）
function buildHref(fullPath) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base.slice(0, -1) : base}${fullPath}`
}

// 强制加载新版本：优先整页跳转到本次导航的目标路由，目标与当前地址一致时退化为重载当前页
function forceReload() {
  if (reloading) return
  reloading = true
  if (pendingFullPath) {
    const href = buildHref(pendingFullPath)
    const current = `${location.pathname}${location.search}${location.hash}`
    if (href !== current) {
      location.replace(href)
      return
    }
  }
  location.reload()
}

// 检查远程版本号是否更新
async function checkVersion() {
  if (checking) return // 上一轮检查未结束，本轮跳过（不刷新节流时间戳，避免吞掉后续触发）
  checking = true
  lastCheckAt = Date.now()
  try {
    const localBuildTime = await getLocalBuildTime()
    if (localBuildTime == null) return // 本地版本未知，跳过本轮

    const resp = await fetch(`${import.meta.env.BASE_URL || '/'}version.json`, { cache: 'no-store' })
    if (!resp.ok) return
    const data = await resp.json()
    const remoteBuildTime = data && data.buildTime

    // 远程版本更新 -> 静默强制刷新（跳转到本次导航目标，无目标时重载当前页）
    if (typeof remoteBuildTime === 'number' && remoteBuildTime !== localBuildTime) {
      console.warn(`[version-check] 检测到新版本 local=${localBuildTime} remote=${remoteBuildTime}，触发刷新 target=${pendingFullPath || `${location.pathname}${location.search}`}`)
      forceReload()
    }
  } catch (e) {
    // 网络异常等静默处理，等待下一轮
  } finally {
    checking = false
  }
}

// 高频触发场景（路由切换/回前台）的检查入口：带最小间隔节流，避免频繁请求 version.json。
// targetFullPath：路由守卫传入的本次导航目标路由，用于刷新时定位。
export function checkVersionNow(targetFullPath) {
  // 先记录目标：即使本轮被节流跳过，进行中的检查也能用它刷到正确路由
  // （应用启动时首轮检查与首次导航并发，此刻地址栏往往还停在 / 上）
  if (targetFullPath) pendingFullPath = targetFullPath
  if (Date.now() - lastCheckAt < MIN_CHECK_GAP) return
  checkVersion()
}

// 启动版本检查：立即检查一次 + 每 30 分钟 + 页面回到前台
export function initVersionCheck() {
  checkVersion()
  setInterval(checkVersion, VERSION_CHECK_INTERVAL)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkVersionNow()
  })
}
