import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

dayjs.extend(utc)

// 记录/任务状态
export const RECORD_STATUS = {
    1: { text: '开通成功', color: 'success' },
    2: { text: '开通失败', color: 'error' },
}

// 用户标识类型
export const IDENTITY_TYPE = {
    1: 'UID',
    2: '手机号',
    3: '邮箱',
}

// 设备标识类型
export const TARGET_TYPE = {
    1: 'License',
    2: 'DID',
}

// 区域
export const REGION = {
    0: '未知',
    1: '国内',
    2: '海外',
}

// 服务时长单位
export const DURATION_UNIT = {
    1: '天',
    2: '个月',
    3: '年',
}

/** 东八区时间格式化（秒级时间戳） */
export function fmtCST(ts) {
    if (!ts) return '-'
    return dayjs.unix(ts).utcOffset(8).format('YYYY-MM-DD HH:mm:ss')
}

/** 用户标识展示：手机号带 +区号 */
export function formatUserIdentity(row) {
    if (!row) return '-'
    if (row.userIdentityType === 2 && row.userCountryCode) {
        return `+${row.userCountryCode} ${row.userIdentity}`
    }
    return row.userIdentity || '-'
}

/** 金额（分）格式化 */
export function formatCents(cents) {
    return (Number(cents || 0) / 100).toFixed(2)
}
