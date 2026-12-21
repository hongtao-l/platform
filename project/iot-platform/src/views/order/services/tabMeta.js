// 订单管理「App订单 / 分成订单」双 tab 的纯口径定义与判定
//
// ⚠️ 本文件**刻意不 import 任何 API 模块**：
// 这里是可单测的纯逻辑，一旦 import `@/api/order/services.js` 就会把 alova / dayjs
// 整条请求链带进测试环境（vitest 下会因子依赖解析问题直接 collect 失败）。
// 接口映射见 `tabsApi.js`（运行时装配），两端通过 tab key 对齐。

/** App订单 tab（仅本企业自有订单）—— 内部 key 仍为 `vas`（接口 /order/vas/*） */
export const ORDER_TAB_VAS = 'vas'
/** 分成订单 tab（仅分入本企业的分成订单，只读）—— 企业账号可见 */
export const ORDER_TAB_SHARE = 'share'
/** 企业分成订单 tab（平台查看全平台分成订单）—— 平台管理员可见 */
export const ORDER_TAB_SHARE_PLATFORM = 'share_platform'

// ⚠️ label 是**用户可见文案**，key 是**内部标识**，两者刻意解耦：
// 2026-09-23 用户要求把「增值服务订单」改名为「App订单」，仅改 label。
// key 保持 `vas` 的原因：接口前缀 /order/vas/*、列配置 type `vas_order_list`（已存库）、
// 后端可见性模式名都以它为准，改 key 会让所有用户已保存的列配置失效。
export const ORDER_TABS = [
    { key: ORDER_TAB_VAS, label: 'App订单' },
    { key: ORDER_TAB_SHARE, label: '分成订单' },
    { key: ORDER_TAB_SHARE_PLATFORM, label: '企业分成订单' },
]

/** 是否属于「分成订单」类 tab（企业端分成订单 / 平台企业分成订单） */
export function isShareMode(mode) {
    return mode === ORDER_TAB_SHARE || mode === ORDER_TAB_SHARE_PLATFORM
}

/**
 * 当前账号**可见**的 tab 列表。
 *
 * 2026-11-12 口径：
 * - 企业账号：App订单 + 分成订单（分入本企业，收益视角）；
 * - 平台管理员：App订单 + **企业分成订单**（全平台，按分成上级/下级筛选）。
 *
 * 身份为 undefined/null（userInfo 未就绪）时按企业账号处理（fail-open，
 * 避免企业账号丢失合法入口）；任何入参下都包含 App订单 tab。
 *
 * @param {boolean} isPlatform 是否平台管理员（`appStore.isPlatform`）
 * @returns {Array<{key: string, label: string}>} 可见 tab（恒非空，且首项恒为 App订单）
 */
export function visibleTabs(isPlatform) {
    if (isPlatform === true) {
        return ORDER_TABS.filter(t => t.key !== ORDER_TAB_SHARE)
    }
    return ORDER_TABS.filter(t => t.key !== ORDER_TAB_SHARE_PLATFORM)
}

/** 收款方式：企业自收款（订单由企业自己收款，退款可由企业发起） */
export const PAYMENT_METHOD_COMPANY = 1
/** 收款方式：平台代收款（钱由平台代收，退款应由平台发起） */
export const PAYMENT_METHOD_PLATFORM = 2

/**
 * 退款弹窗是否需要挂载。
 *
 * 退款弹窗（`refund.vue`）对「App订单」tab 的平台与企业账号**都要挂载** ——
 * 企业自收款订单的退款已对企业开放（后端 `refundVasOrderLogic` 早已按登录角色分流）。
 * 「分成订单」tab 恒不挂载（连弹窗都不应在 DOM 中存在）。
 *
 * @param {string} mode 当前 tab
 */
export function canRefundTab(mode) {
    return mode === ORDER_TAB_VAS
}

/**
 * 行级退款入口可见性 —— 退款按钮 `v-if` 的**唯一判据**。
 *
 * 判据（2026-09-29 用户口径，与后端 `refundVasOrderLogic.go:53-59` 的授权判断严格对齐）：
 * 1. **tab 归属**：只有「App订单」（`vas`）tab 渲染；分成订单 tab 一律不渲染
 *    （分成企业不得对他企业订单发起退款）；
 * 2. **平台账号**：可退全部订单（沿用既有行为，本次不收紧）；
 * 3. **企业账号**：需**同时**满足
 *    - 订单归属本企业：`row.appCompanyId === 当前登录企业ID`（`row.appCompanyId` 取自
 *      `order.app_company_id`，与企业可见范围同源；需求：当前登录企业 = appCompanyId）；
 *    - 收款方式为**企业自收款**：`row.paymentMethod === 1`
 *      （平台代收款订单的钱由平台代收，退款应由平台发起；典型的「平台分成本企业」场景订单即属此类）。
 *
 * ⚠️ **这两条判据是前端可见性镜像，不是安全边界**：真正的授权守在后端
 * `refundVasOrderLogic.go:53-59`（越权调用会被拒）。**改这里必须同步改后端**，否则会出现
 * 「按钮可见但提交报权限不足」（漏开入口则相反）。语义由本文件与后端两侧的护栏用例共同锁死。
 *
 * ⚠️ 数据源取**订单行字段**而非实时回查 App 配置：`paymentMethod` 是下单时的收款方式快照，
 * 与后端退款校验读取的正是同一列（`order.payment_method`），故「按钮可见」与「接口放行」始终同源。
 *
 * ⚠️ 企业账号缺少登录企业ID（上下文异常）时一律不放行：失败关闭。
 *
 * @param {object} opts
 * @param {string} opts.mode 当前 tab
 * @param {object} opts.row 列表行（需 `appCompanyId`【来源 order.app_company_id】、`paymentMethod`）
 * @param {boolean} opts.isPlatform 是否平台管理员
 * @param {string} [opts.currentCompanyId] 当前登录企业ID（企业账号时必传）
 * @returns {boolean} 是否渲染退款按钮
 */
export function canRefundRow({ mode, row, isPlatform, currentCompanyId } = {}) {
    // 1. 分成订单 tab 一律不渲染（企业不得对非自有订单发起退款）
    if (mode !== ORDER_TAB_VAS) return false
    // 2. 平台账号：不受企业与收款方式限制
    if (isPlatform) return true
    // 3. 企业账号：登录企业ID缺失或为平台占位值（账号上下文异常）→ 失败关闭，绝不放行
    //    注：`'0'` 在本系统表示平台账号（见 stores/app.js 的 companyId），
    //    走到这里说明 isPlatform 与 companyId 不自洽 —— 宁可不出入口，也不能越权放行。
    const me = String(currentCompanyId ?? '')
    if (me === '' || me === '0') return false
    if (!row) return false
    // 4. 订单归属本企业（`appCompanyId` 来源 order.app_company_id，与可见范围同源）
    if (String(row.appCompanyId || '') !== me) return false
    // 5. 收款方式须为企业自收款
    return Number(row.paymentMethod) === PAYMENT_METHOD_COMPANY
}

/**
 * 表格空态文案。
 *
 * 分成订单数据天然不完整：profit_share_batch_order 仅在订单消费时匹配到生效的
 * 分成批次才写入（赠送 / 零金额 / 无支付渠道 / 应用方向为用户 / 单次解锁一律不写）。
 * 若不说明，用户会误判为「系统漏单」。
 *
 * @param {string} mode 当前 tab
 */
export function emptyText(mode) {
    if (isShareMode(mode)) {
        return '暂无数据。分成订单仅包含已匹配到生效分成批次的订单，若确认存在分成关系但此处无数据，请检查分成批次配置'
    }
    return '暂无数据'
}

/**
 * 「选择下单应用」多选值归一化：任意输入 → string[]（剔除空值、去重）。
 *
 * 为什么要单独抽一个纯函数（而不是在组件里 `?? []`）：
 * 1. 多选组件的 `v-model:identifier` 契约是 `string[]`，但**清空/重置/组件内部归一化**
 *    都可能把值变成 `''`、`undefined`、甚至单个标量（见 appPlatformCascader 的 handleChange
 *    注释：antdv 在取消最后一个勾选时可能退化为标量）。这里统一收口，让下游只面对数组；
 * 2. 空数组语义 = 「未筛选」，请求层（`serializeQueryParams`）会把空数组整参数丢弃，
 *    不会发出 `appIds=`；后端亦按「空 → 不追加 app_id 条件」处理，两端一致；
 * 3. 空串必须剔除：后端 `appIDsWhere` 同样剔除（历史订单存在 `app_id = ''`），
 *    若放行会命中「无应用」的订单 —— 表现为「勾了 A 却多出一批无关订单」。
 *
 * @param {unknown} value 数组 / 标量 / null / undefined
 * @returns {string[]} 归一化后的应用标识数组（可能为空数组）
 */
export function toAppIds(value) {
    const raw = Array.isArray(value)
        ? value
        : (value === undefined || value === null || value === '' ? [] : [value])

    const ids = []
    for (const item of raw) {
        if (item === undefined || item === null || item === '') continue
        const id = String(item)
        if (id === '' || ids.includes(id)) continue
        ids.push(id)
    }
    return ids
}

/**
 * 序列化搜索表单为请求参数（剔除仅前端使用的字段）。
 *
 * @param {object} searchForm 搜索表单（内含 payTime / lastRefundTime / timezoneMode）
 * @param {object} timeParams { paymentStartTime, paymentEndTime, lastRefundStartTime, lastRefundEndTime }
 * @param {string} mode 当前 tab；分成订单 tab 无「设备企业」搜索项，须强制剔除该参数
 */
export function buildQueryParams(searchForm, timeParams = {}, mode) {
    // ⚠️ 这里刻意把遗留的单选键 `appId` 一并解构丢弃：多选改造后**只允许** `appIds` 出现，
    // 若两个键同时发出，后端只认 appIds，`appId` 会变成「看起来传了筛选、实际没生效」的
    // 静默误导（排查时最耗时的一类）。
    const { payTime, syncTime, lastRefundTime, timezoneMode, appId, ...rest } = searchForm || {}
    const params = { ...rest, ...timeParams }
    // 归一化为数组（string[]）：单选残留的标量值在这里被纠正，避免请求层按标量原样发出
    if ('appIds' in params) {
        params.appIds = toAppIds(params.appIds)
    }
    // ⚠️ 不能只靠「隐藏输入框」：model 里的残留值仍会随请求发出，
    // 后端把它当作真实筛选条件，结果是「搜索后没数据」且毫无提示。
    // 这里做**结构性剔除**，使分成类 tab 的请求里不可能出现 deviceCompanyId。
    if (isShareMode(mode)) {
        delete params.deviceCompanyId
    }
    // 企业端「分成订单」不传分成上下级：口径恒为「分入本企业」，
    // 后端非平台分支也会强制清空，双保险避免「前端默认值」被当成筛选条件。
    if (mode === ORDER_TAB_SHARE) {
        delete params.fromCompanyId
        delete params.toCompanyId
    }
    return params
}

/**
 * 分成订单 tab 的「套餐」是否放在常显区。
 *
 * 分成订单没有「设备企业」搜索项，套餐固定在常显区（非平台第 3 行末列 / 平台第 4 行首列）；
 * App订单的套餐保持在可展开区。本函数同时用于决定「进页面即预加载套餐选项」。
 *
 * @param {string} mode 当前 tab
 */
export function packageInRow3(mode) {
    return isShareMode(mode)
}

/**
 * 展开区第 1 行（套餐? / 应用方向 / 用户ID / 是否订阅）中「应用方向 / 用户ID / 是否订阅」的 span。
 *
 * 末列 6 为查询/重置/收起按钮（模板中固定 `:span="6"`）。
 *
 * | 场景 | 该行完整 span | 合计 |
 * |------|--------------|------|
 * | VAS（套餐在此行） | 套餐6 + 4 + 4 + 4 + 按钮6 | 24 |
 * | 分成（套餐已移到第 3 行） | 6 + 6 + 6 + 按钮6 | 24 |
 *
 * ⚠️ 两个方向都踩过坑，故这里显式锁死：
 * - 分成 tab 若沿用 `[4, 4, 4]`，整行只有 **18**，左侧挤成一块、右侧空 6 列；
 * - 若为了「补满」直接写 `[8, 8, 8]`，整行变成 **30 > 24**，末列（按钮）会被挤到下一行。
 *   按钮位固定 6，故补满值是 **6**（`[6, 6, 6]`）。
 *
 * @param {string} mode 当前 tab
 */
export function expandedRowCols(mode) {
    return packageInRow3(mode) ? [6, 6, 6] : [4, 4, 4]
}
