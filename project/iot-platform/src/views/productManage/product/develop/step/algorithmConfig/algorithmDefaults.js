/**
 * 算法配置兜底逻辑
 * 在 handleSave 提交前，对 configJson 中每个算法条目执行默认值下发
 *
 * 约定：
 *  - key: AlgorithmType (number)
 *  - value: (entry, ctx) => void
 *    - entry: { AlgorithmType, AIIoTTypeSwitch, EventDescriptions, ServiceIDs, Config }
 *    - ctx: { cloudStorageRef } 等运行时依赖
 *  - 直接修改 entry.Config 即可
 */

export const algorithmDefaults = {
  /**
   * 1010 云存：码流默认 -1（不指定）
   */
  1010: (entry, ctx) => {
    entry.Config = entry.Config || {}
    entry.Config.ForceStreamID = entry.Config.ForceStreamID ?? -1
    entry.Config.StreamID = entry.Config.ForceStreamID
    entry.Config.Duration = entry.Config.Duration ?? 30
    entry.Config.StorageAbility = entry.Config.StorageAbility ?? 0
    entry.Config.StorageList = entry.Config.StorageList ?? []
  },

  /**
   * 1013 循环检测：存储天数默认 1
   */
  1013: (entry, ctx) => {
    entry.Config = entry.Config || {}
    entry.Config.LoopDays = entry.Config.LoopDays ?? 1
  },
}

/**
 * 对 mergedList 依次执行所有已注册的兜底逻辑
 * @param {Array} mergedList - 最终提交的算法列表
 * @param {Object} ctx - 运行时上下文
 */
export function applyAlgorithmDefaults(mergedList, ctx = {}) {
  if (!Array.isArray(mergedList)) return

  mergedList.forEach(entry => {
    const fn = algorithmDefaults[entry.AlgorithmType]
    if (typeof fn === 'function') {
      fn(entry, ctx)
    }
  })
}

/**
 * 11个算法配置的完整默认 Config
 * 用于外层"是否支持"开关打开时，补全 Config 中缺失的 key（不覆盖已有值）
 * 关闭时，将 Config 置空 {}
 */
export const algorithmSupportDefaults = {
  1003: {
    Status: "0",
    Sensitive: "100",
    Trace: "0",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
      { AIIoTType: "1030", Output: { CtrlType: "0", Duration: "5" } },
    ],
    ReletEvent: [
      { EventID: "100001", OpenFlag: "0" },
      { EventID: "108300", OpenFlag: "0" },
      { EventID: "102900", OpenFlag: "0" },
      { EventID: "100000", OpenFlag: "0" },
    ],
    Schedule: [],
    DetectAreaStatus: "0",
    DetectAreaList: [{ RegionID: "1", RegionPoints: [{ x: "0.00", y: "0.00" }] }],
  },
  1004: {
    Interval: "30",
    Sensitive: "50",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
      { AIIoTType: "1030", Output: { CtrlType: "0", Duration: "5" } },
    ],
    Schedule: [],
  },
  1028: {
    Interval: "30",
    Sensitive: "50",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
      { AIIoTType: "1030", Output: { CtrlType: "0", Duration: "5" } },
    ],
    Schedule: [],
  },
  1029: {
    Interval: "60",
    Sensitive: "50",
    Trace: "0",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
      { AIIoTType: "1030", Output: { CtrlType: "0", Duration: "5" } },
    ],
    Schedule: [],
    DetectAreaStatus: "0",
    DetectAreaList: [],
  },
  1070: {
    Interval: "30",
    OnDutyCount: "1",
    LeaveAlarmTimeout: "30",
    Sensitive: "50",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
    ],
    Schedule: [],
    DetectAreaStatus: "0",
    DetectAreaList: [{ RegionID: "1", RegionPoints: [{ x: "0", y: "0" }] }],
  },
  1082: {
    Interval: "30",
    Sensitive: "50",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
      { AIIoTType: "1030", Output: { CtrlType: "0", Duration: "5" } },
    ],
    Schedule: [],
  },
  1083: {
    Interval: "30",
    Sensitive: "50",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "1", SoundName: "" } },
      { AIIoTType: "1030", Output: { CtrlType: "0", Duration: "30" } },
    ],
  },
  1086: {
    Sensitive: "50",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
      { AIIoTType: "1030", Output: { CtrlType: 0, Duration: "30" } },
    ],
    ReletEvent: [
      { EventID: "108600", OpenFlag: "0" },
      { EventID: "108601", OpenFlag: "0" },
      { EventID: "108602", OpenFlag: "0" },
    ],
    Schedule: [],
    DetectAreaStatus: "0",
    DetectAreaList: [],
  },
  1109: {
    Interval: "30",
    Sensitive: "50",
    Action: [
      { AIIoTType: "1009", Output: { LoopCnt: "1", CtrlType: "0", SoundName: "" } },
    ],
    Schedule: [],
    DetectAreaStatus: 0,
    DetectAreaList: [],
  },
  1111: {
    FishStatus: "0",
    WaterTemperatureStatus: "0",
    WaterQualityStatus: "0",
    Sensitive: "50",
    FishSpecies: "0",
    ShowUnit: "1",
    FeedSchedule: [],
    DetectAreaStatus: "0",
    DetectAreaList: [],
  },
  1112: {
    Mode: "1",
    Confidence: "3",
    Sensitive: "50",
    Schedule: [],
    DetectAreaStatus: "0",
    DetectAreaList: [],
  },
}

/** 需要联动 Config 的算法 ID 集合 */
export const supportLinkedAlgorithms = new Set(Object.keys(algorithmSupportDefaults).map(Number))

/**
 * 外层"是否支持"开关打开时，补全 Config 中缺失的 key
 * 不覆盖已有值，只补全不存在的 key
 * @param {number} algorithmType
 * @param {object} config - row.Config，直接修改
 */
export function fillAlgorithmConfig(algorithmType, config) {
  const defaults = algorithmSupportDefaults[algorithmType]
  if (!defaults) return
  for (const key of Object.keys(defaults)) {
    if (!(key in config)) {
      config[key] = JSON.parse(JSON.stringify(defaults[key]))
    }
  }
}
