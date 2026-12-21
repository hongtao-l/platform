/**
 * 设备配置 — 能力标识符映射与区块定义
 *
 * 标识符对齐 PRD FUNC-001 ~ FUNC-021，以 PaaS 设备影子实际返回为准。
 * 若 PaaS 返回的 identifier 与此处不一致，只需修改此文件即可适配。
 */

// ============================================================================
// 能力标识符常量
// ============================================================================

export const CAPABILITY_IDS = {
  // ── 运行状态（13 项）────────────────────────────────────────────
  NETWORK:       '1041',  // FUNC-001 网络（PaaS 实际为 1041，旧文档为 1003）
  SD_CARD:       '1002',  // FUNC-002 SD卡
  BATTERY:       '1040',  // FUNC-003 电池
  WORK_MODE:     '1054',  // FUNC-004 工作模式
  CLOUD_CAPTURE: '1011',  // FUNC-005 云端抓图
  EVENT_RECORD:  '1013',  // FUNC-006 事件记录
  LOCAL_CAPTURE: '1005',  // FUNC-007 本地抓图
  AUDIO:         '1051',  // FUNC-008 音频
  SPEAKER:       '1009',  // FUNC-009 喇叭
  TWO_WAY_VIDEO: '1064',  // FUNC-010 双向视频
  WEBRTC:        '1063',  // FUNC-011 WebRTC
  UPGRADE:       '1053',  // FUNC-012 升级
  LOG:           '1056',  // FUNC-013 日志

  // ── 灯光管理（3 项，条件展示）────────────────────────────────────
  WHITE_LIGHT:    '1007',  // FUNC-014 白光灯
  INFRARED_LIGHT: '1014',  // FUNC-015 红外灯
  ALARM_LIGHT:    '1030',  // FUNC-016 报警灯（PaaS 实际为 1030，旧文档为 1029）

  // ── 智能检测（3 项，条件展示）────────────────────────────────────
  SOUND_DETECTION: '1004',  // FUNC-017 声音检测
  ONE_KEY_CALL:    '1037',  // FUNC-018 一键呼叫
  GESTURE_CALL:    '1034',  // FUNC-019 手势呼叫

  // ── 外设（2 项，条件展示）────────────────────────────────────────
  LENS: '1012',  // FUNC-020 镜头
  PTZ:  '1006',  // FUNC-021 PTZ
}

// ============================================================================
// 区块定义
// ============================================================================

export const SECTIONS = [
  {
    key: 'runStatus',
    title: '运行状态',
    icon: 'Setting',
    capabilityIds: [
      CAPABILITY_IDS.NETWORK,
      CAPABILITY_IDS.SD_CARD,
      CAPABILITY_IDS.BATTERY,
      CAPABILITY_IDS.WORK_MODE,
      CAPABILITY_IDS.CLOUD_CAPTURE,
      CAPABILITY_IDS.EVENT_RECORD,
      CAPABILITY_IDS.LOCAL_CAPTURE,
      CAPABILITY_IDS.AUDIO,
      CAPABILITY_IDS.SPEAKER,
      CAPABILITY_IDS.TWO_WAY_VIDEO,
      CAPABILITY_IDS.WEBRTC,
      CAPABILITY_IDS.UPGRADE,
      CAPABILITY_IDS.LOG,
    ],
    conditional: false, // 永远展示
  },
  {
    key: 'light',
    title: '灯光管理',
    icon: 'Sunny',
    capabilityIds: [
      CAPABILITY_IDS.WHITE_LIGHT,
      CAPABILITY_IDS.INFRARED_LIGHT,
      CAPABILITY_IDS.ALARM_LIGHT,
    ],
    conditional: true, // 仅任一能力启用时展示
  },
  {
    key: 'detection',
    title: '智能检测',
    icon: 'BellFilled',
    capabilityIds: [
      CAPABILITY_IDS.SOUND_DETECTION,
      CAPABILITY_IDS.ONE_KEY_CALL,
      CAPABILITY_IDS.GESTURE_CALL,
    ],
    conditional: true,
  },
  {
    key: 'peripheral',
    title: '外设',
    icon: 'VideoCamera',
    capabilityIds: [
      CAPABILITY_IDS.LENS,
      CAPABILITY_IDS.PTZ,
    ],
    conditional: true,
  },
]


// ============================================================================
// 中文名称兜底（PaaS 未返回 name 字段时使用）
// ============================================================================

export const CAPABILITY_NAME_MAP = {
  [CAPABILITY_IDS.NETWORK]:       '网络',
  [CAPABILITY_IDS.SD_CARD]:       'SD卡',
  [CAPABILITY_IDS.BATTERY]:       '电池',
  [CAPABILITY_IDS.WORK_MODE]:     '工作模式',
  [CAPABILITY_IDS.CLOUD_CAPTURE]: '云端抓图',
  [CAPABILITY_IDS.EVENT_RECORD]:  '事件记录',
  [CAPABILITY_IDS.LOCAL_CAPTURE]: '本地抓图',
  [CAPABILITY_IDS.AUDIO]:         '音频',
  [CAPABILITY_IDS.SPEAKER]:       '喇叭',
  [CAPABILITY_IDS.TWO_WAY_VIDEO]: '双向视频',
  [CAPABILITY_IDS.WEBRTC]:        'WebRTC',
  [CAPABILITY_IDS.UPGRADE]:       '升级',
  [CAPABILITY_IDS.LOG]:           '日志',
  [CAPABILITY_IDS.WHITE_LIGHT]:    '白光灯',
  [CAPABILITY_IDS.INFRARED_LIGHT]: '红外灯',
  [CAPABILITY_IDS.ALARM_LIGHT]:    '报警灯',
  [CAPABILITY_IDS.SOUND_DETECTION]: '声音检测',
  [CAPABILITY_IDS.ONE_KEY_CALL]:    '一键呼叫',
  [CAPABILITY_IDS.GESTURE_CALL]:    '手势呼叫',
  [CAPABILITY_IDS.LENS]: '镜头',
  [CAPABILITY_IDS.PTZ]:  'PTZ',
}
