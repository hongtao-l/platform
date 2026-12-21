/** 固件测试状态 */
export const FW_STATUS = {
  UNTESTED: 1,  // 未测试
  TESTING: 2,   // 测试中
  PASSED: 3,    // 测试通过
  FINALIZED: 4, // 已定版
}

/** 状态标签配置 */
export const FW_STATUS_TAGS = [
  { value: FW_STATUS.UNTESTED, label: '待测试', color: '#909399' },
  { value: FW_STATUS.TESTING, label: '测试中', color: '#409eff' },
  { value: FW_STATUS.PASSED, label: '测试通过', color: '#67c23a' },
  { value: FW_STATUS.FINALIZED, label: '已定版', color: '#e6a23c' },
]
