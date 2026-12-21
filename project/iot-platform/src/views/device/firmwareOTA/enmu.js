export const firmwareUpgradeStatus = {
    1: { label: '待发布', color: 'warning' },
    2: { label: '发布中', color: 'processing' },
    3: { label: '已暂停', color: 'warning' },
    4: { label: '已终止', color: 'default' },
}

/** 升级方式 */
export const upgradeTypeMap = {
    1: 'App提醒升级',
    2: '静默升级',
}

/** 待升级设备范围 */
export const upgradeScopeTypeMap = {
    1: '全部设备',
    2: '指定区域',
    3: '指定设备',
}