/**
 * 企业账号与角色管理 — 展示映射与枚举常量
 *
 * 说明：本目录页面的枚举值统一在此定义，避免各组件内散落魔法数字。
 * 后端字段口径见《企业账号与角色管理-技术方案》2.5 数字枚举定义与术语口径。
 */

/** 账号层级：1-超级管理员，2-企业主账号，3-子账号 */
export const ACCOUNT_LEVEL_MAP = {
    1: { label: '超级管理员', color: 'red' },
    2: { label: '企业主账号', color: 'orange' },
    3: { label: '子账号', color: 'blue' },
}

/** 账号类型：1-平台内置，2-企业内部；仅落库存值/展示，不代表任何角色绑定约束 */
export const ACCOUNT_TYPE_MAP = {
    1: { label: '平台内置', color: 'purple' },
    2: { label: '企业内部', color: 'cyan' },
}

/** 账号类型选项（表单/筛选共用），`a-select` 的 options 格式 */
export const ACCOUNT_TYPE_OPTIONS = [
    { value: 1, label: '平台内置' },
    { value: 2, label: '企业内部' },
]

/**
 * 企业可见：0-隐藏（企业侧列表不可见），1-可见。
 *
 * 默认值由**前端负责**：平台内置账号（accountType=1）默认 0-隐藏，
 * 企业内部账号（accountType=2）默认 1-可见；defaultCompanyVisible 是该默认值的唯一来源。
 * 后端新增漏传统一兜底 1、更新未传原样保留，故平台内置的 0 只能由前端显式提交，漏传会落库为「可见」。
 * 详见技术方案 §8.4.5 / 页面设计 §10.4。
 *
 * 注意：`account_type` 本身只是落库存值，不参与后端的任何判断；
 * 此处「按账号类型给可见性一个初值」是纯前端交互便利，用户可随时手动改，不是业务约束。
 */
export const COMPANY_VISIBLE_MAP = {
    0: { label: '隐藏', color: 'default' },
    1: { label: '可见', color: 'green' },
}

/** 角色类型：1-平台定义角色（平台内置），2-企业内角色（企业内部） */
export const ROLE_TYPE_MAP = {
    1: { label: '平台定义角色', color: 'purple' },
    2: { label: '企业内角色', color: 'cyan' },
}

/** 企业等级：1-一级企业，2-二级企业，3-三级企业 */
export const COMPANY_LEVEL_MAP = {
    1: { label: '一级企业', color: 'purple' },
    2: { label: '二级企业', color: 'blue' },
    3: { label: '三级企业', color: 'cyan' },
}

/**
 * 按账号类型推导「企业可见」默认值。
 * @param {number|undefined} accountType 1-平台内置，2-企业内部
 * @returns {number} 0-隐藏，1-可见
 */
export function defaultCompanyVisible(accountType) {
    return Number(accountType) === 1 ? 0 : 1
}

/**
 * 构建「创建子账号」请求体（**纯函数，便于单测**）。
 *
 * ⚠️ `CreateSubAccountReq.Name` 在后端未标记 `optional`：go-zero 的 mapping 层对
 * 「未标记 optional 且请求体缺失该键」直接报错 `field "name" is not set`
 * （`core/mapping/unmarshaler.go` L966-969 → L1198）。
 *
 * **约定**：`name` 是必填键，**永远下发**（即使为空串也下发，让后端做最终裁决）；
 * 其余无 `optional` 约束的字段同理，仅真正 optional 的字段才条件省略。
 *
 * @param {object} form 表单值
 * @param {object} [opts]
 * @param {string|number} [opts.companyId] 目标企业（仅平台侧生效）
 * @param {number} [opts.parentId] 父账号ID（必填；平台代企业建号时传该企业管理员/主账号的 user id）
 * @param {boolean} [opts.isPlatformAdmin] 平台侧才下发账号类型与企业可见
 * @returns {object} 请求体
 */
export function buildCreateAccountPayload(form, opts = {}) {
    const { companyId = '', parentId = 0, isPlatformAdmin = false } = opts
    const src = form || {}
    const payload = {
        // 必填（后端无 optional）：不可条件省略，否则 go-zero 报 field "name" is not set
        username: src.username,
        password: src.password,
        name: src.name,
        status: src.status,
        // 父账号ID 后端必填（缺失报「父账号ID不能为空」），恒下发
        parent_id: Number(parentId) || 0,
        roleIds: Array.isArray(src.roleIds) ? [...src.roleIds] : [],
    }
    // 以下字段后端标记为 optional，空值省略可避免写入无意义空串
    if (src.phone) payload.phone = src.phone
    if (src.email) payload.email = src.email
    if (src.remark) payload.remark = src.remark
    if (companyId) payload.companyId = companyId
    // 平台侧才下发账号类型与企业可见；显式下发才能把 0 传出去（后端为 *uint8）
    if (isPlatformAdmin) {
        // accountType 仅落库存值：此处下发即最终入库值（后端未传时兜底 2）
        payload.accountType = src.accountType
        // companyVisible 仍是**前端负责**的业务默认值（后端只兜底 1），必须显式下发
        payload.companyVisible = src.companyVisible
    }
    return payload
}
