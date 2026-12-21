/** 固件类型位掩码 */
export const FW_TYPE = {
  PRODUCTION: 1,
  UPGRADE: 2,
  BOTH: 3,
}

/** 固件类型标签配置 */
export const FW_TYPE_TAGS = [
  { value: FW_TYPE.PRODUCTION, label: '生产固件', color: '#909399', effect: 'plain' },
  { value: FW_TYPE.UPGRADE, label: '升级固件', color: '#67c23a', effect: 'plain' },
]

/** 判断固件是否包含指定类型 */
export function hasFirmwareType(firmwareType, type) {
  return (firmwareType & type) === type
}

/** 解析位掩码为类型数组 */
export function parseFirmwareTypes(firmwareType) {
  const types = []
  if (firmwareType & FW_TYPE.PRODUCTION) types.push(FW_TYPE.PRODUCTION)
  if (firmwareType & FW_TYPE.UPGRADE) types.push(FW_TYPE.UPGRADE)
  return types
}
