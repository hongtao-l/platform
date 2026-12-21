/**
 * 企业账号批量修改角色 — 纯函数工具
 *
 * 账号类型缺失时按「企业内部(2)」兜底，与后端 resolveAccountType 的未传兜底口径一致。
 */

/** 归一化账号类型：1-平台内置，2-企业内部 */
export function normalizeAccountType(value) {
    return Number(value ?? 2)
}

/** 判断某账号是否与批量操作基准账号类型一致（accountType 为 null/undefined 表示尚未选择） */
export function isSameAccountType(accountType, account) {
    if (accountType === null || accountType === undefined) return true
    return normalizeAccountType(accountType) === normalizeAccountType(account?.accountType)
}

/** 构建批量修改角色请求体：ids 来自所选账号，roleIds 去重 */
export function buildBatchRolePayload(accounts, roleIds) {
    const ids = (accounts || []).map((account) => account?.id).filter((id) => id !== undefined && id !== null)
    const uniqueRoleIds = [...new Set((roleIds || []).filter((id) => id !== undefined && id !== null))]
    return { ids, roleIds: uniqueRoleIds }
}
