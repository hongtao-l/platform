import { reactive } from 'vue'

let _id = 100
const nextId = () => ++_id

// ===== 类目（树形，parentId=null 即顶级类目）=====
const _catAroma = nextId()
const _catIpc = nextId()
const _catBell = nextId()
const _catSensor = nextId()
const _catLowCam = nextId()
const _catPtz = nextId()
const _catMeter = nextId()
const _catGpsTracker = nextId()

// 香薰机放最前（演示主设备）
const initialCategories = [
  { id: _catAroma, parentId: null, name: '香薰机', identifier: 'AromaDiffuser', descr: '香薰机设备类目，包含喷雾控制、定时、档位相关能力' },
  { id: _catIpc, parentId: null, name: 'IPC摄像机', identifier: 'IpcCamera', descr: 'IPC摄像机设备类目，包含视频监控、事件侦测相关能力' },
  { id: _catBell, parentId: null, name: '智能门铃', identifier: 'SmartDoorbell', descr: '智能门铃设备类目，包含门铃呼叫、门锁联动相关能力' },
  { id: _catSensor, parentId: null, name: '传感安防', identifier: 'SensorSecurity', descr: '传感器和安防设备类目，包含环境监测和安防告警能力' },
  { id: _catMeter, parentId: null, name: '智能电表', identifier: 'SmartMeter', descr: '电能计量类目，包含实时电气量、分时电量、预付费与拉合闸能力' },
  { id: _catGpsTracker, parentId: null, name: 'GPS定位器', identifier: 'GpsTracker', descr: 'GPS定位器设备类目，包含定位、基站/WIFI定位信息、设备信息、报警标志与TTS播报能力' },
  { id: _catLowCam, parentId: _catIpc, name: '低功耗摄像机', identifier: 'LowPowerCamera', descr: '电池供电的低功耗摄像机' },
  { id: _catPtz, parentId: _catIpc, name: '长电球机', identifier: 'LongPowerPtzCamera', descr: '长电供电的云台球机' }
]

// ===== 能力模块（由 v4.3 物模型章节划分）=====
const MOD_DEV = { id: nextId(), name: '设备模块', identifier: 'DeviceModule' }
const MOD_IMAGE = { id: nextId(), name: '图像模块', identifier: 'ImageModule' }
const MOD_AUDIO = { id: nextId(), name: '声音模块', identifier: 'AudioModule' }
const MOD_DISPLAY = { id: nextId(), name: '屏幕模块', identifier: 'DisplayModule' }
const MOD_IOT = { id: nextId(), name: 'IoT子设备模块', identifier: 'IotModule' }
const MOD_TIME = { id: nextId(), name: '时间模块', identifier: 'TimeModule' }
const MOD_STORAGE = { id: nextId(), name: '存储模块', identifier: 'StorageModule' }
const MOD_OTA = { id: nextId(), name: 'OTA模块', identifier: 'OtaModule' }
const MOD_POWER = { id: nextId(), name: '电源模块', identifier: 'PowerModule' }
const MOD_NETWORK = { id: nextId(), name: '网络模块', identifier: 'NetworkModule' }
const MOD_RECORD = { id: nextId(), name: '录像模块', identifier: 'RecordModule' }
const MOD_WORKMODE = { id: nextId(), name: '工作模式模块', identifier: 'WorkModeModule' }
const MOD_LIGHT = { id: nextId(), name: '灯光模块', identifier: 'LightModule' }
const MOD_ALGO = { id: nextId(), name: '算法模块', identifier: 'AlgoModule' }
const MOD_GPS = { id: nextId(), name: '定位模块', identifier: 'GpsModule' }
const MOD_SENSOR = { id: nextId(), name: '传感模块', identifier: 'SensorModule' }
const MOD_CALL = { id: nextId(), name: '呼叫模块', identifier: 'CallModule' }
const MOD_AROMA = { id: nextId(), name: '香薰模块', identifier: 'AromaModule' }
const MOD_METER = { id: nextId(), name: '电能计量模块', identifier: 'MeterModule' }
const MOD_GPSTRACKER = { id: nextId(), name: 'GPS定位器模块', identifier: 'GpsTrackerModule' }

const initialModules = [
  MOD_DEV, MOD_IMAGE, MOD_AUDIO, MOD_DISPLAY, MOD_IOT, MOD_TIME, MOD_STORAGE, MOD_OTA, MOD_POWER, MOD_NETWORK, MOD_RECORD, MOD_WORKMODE, MOD_LIGHT, MOD_ALGO, MOD_GPS, MOD_SENSOR, MOD_CALL, MOD_AROMA, MOD_METER, MOD_GPSTRACKER
]

// ===== 能力项与参数（由 docs/draft/物模型定义_v4.3（ZZ）.md 生成）=====
const V43_MODEL = [
  {
    module: MOD_DEV, capType: 'prop', identifier: "DeviceProperty", name: "设备属性能力项",
    params: [
      {"identifier": "company_id", "name": "企业ID", "descr": "企业ID", "dataType": "string"},
      {"identifier": "product_id", "name": "产品ID", "descr": "产品ID", "dataType": "string"},
      {"identifier": "ctei", "name": "设备授权ID", "descr": "设备授权ID", "dataType": "string"},
      {"identifier": "did", "name": "设备DID", "descr": "设备DID", "dataType": "string"},
      {"identifier": "gid", "name": "设备GID", "descr": "设备GID，设备绑定组ID", "dataType": "string"},
      {"identifier": "device_model", "name": "设备型号", "descr": "设备型号", "dataType": "string"},
      {"identifier": "device_type", "name": "设备类型", "descr": "设备类型", "dataType": "string"},
      {"identifier": "device_name", "name": "设备名称", "descr": "设备名称", "dataType": "string"},
      {"identifier": "device_language", "name": "设备语言", "descr": "设备语言", "dataType": "string"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'ability', identifier: "CaptureStreamAbilityProperty", name: "设备码流能力属性定义能力项",
    params: [
      {"identifier": "capture_stream_count", "name": "设备支持采集码流数量", "descr": "设备支持采集码流数量", "dataType": "int"},
      {"identifier": "capture_stream_param", "name": "capture_stream_param", "descr": "capture_stream_param", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "capture_stream_id", "name": "采集码流ID", "descr": "采集码流ID，从0开始编号", "dataType": "int"}, {"identifier": "support_flip_type", "name": "支持的翻转类型", "descr": "支持的翻转类型（数组枚举）：1.水平翻转；2.垂直翻转", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "水平翻转", "val": 1}, {"name": "垂直翻转", "val": 2}]}, {"identifier": "support_focal_type", "name": "支持的电子焦距类型", "descr": "支持的电子焦距类型（数组枚举）：1.电子变焦（设备侧）；2.电子变焦（APP侧）", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "电子变焦", "val": 1}, {"name": "电子变焦", "val": 2}]}, {"identifier": "support_focal_length_min", "name": "支持的最小焦距", "descr": "支持的最小焦距", "dataType": "int"}, {"identifier": "support_focal_length_max", "name": "支持的最大焦距", "descr": "支持的最大焦距", "dataType": "int"}, {"identifier": "support_encode_stream_count", "name": "支持的编码码流数量", "descr": "支持的编码码流数量", "dataType": "int"}, {"identifier": "support_encode_stream_param", "name": "支持的编码码流分辨率", "descr": "支持的编码码流分辨率", "dataType": "array", "elementType": "string", "maxLength": 16}, {"identifier": "support_ptz_ability", "name": "支持的PTZ能力", "descr": "支持的PTZ能力（数组枚举）：1.P；2.T；3.Z；4.自检；5.预置位；6.巡航；7.电子追踪；8.转速；3D定位建议独立枚举（待评审）", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "P", "val": 1}, {"name": "T", "val": 2}, {"name": "Z", "val": 3}, {"name": "自检", "val": 4}, {"name": "预置位", "val": 5}, {"name": "巡航", "val": 6}, {"name": "电子追踪", "val": 7}, {"name": "转速", "val": 8}]}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'ability', identifier: "ImageCommonAbilityProperty", name: "设备图片采集通用能力属性能力项设计",
    params: [
      {"identifier": "support_snap_ability", "name": "是否支持抓图", "descr": "是否支持抓图，0:不支持，1:支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "support_wdr_ability", "name": "是否支持WDR", "descr": "是否支持WDR，0:不支持，1:支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "support_hdr_ability", "name": "是否支持HDR", "descr": "是否支持HDR，0:不支持，1:支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "support_anti_flicker_ability", "name": "是否支持防闪", "descr": "是否支持防闪，0:不支持，1:支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "support_region_sign_ability", "name": "区域标记能力", "descr": "区域标记能力，0:不支持，1:支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "support_privacy_mask_ability", "name": "隐私遮挡能力", "descr": "隐私遮挡能力，0:不支持，1:支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "support_region_sign_count", "name": "支持区域标记数量", "descr": "支持区域标记数量", "dataType": "int"},
      {"identifier": "support_privacy_mask_count", "name": "支持隐私遮挡数量", "descr": "支持隐私遮挡数量", "dataType": "int"},
      {"identifier": "support_osd_ability", "name": "支持的OSD模式", "descr": "支持的OSD模式，0:不支持；1.时间水印能力；2.文字自定义水印能力；3.图标自定义水印能力；", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "不支持", "val": 0}, {"name": "时间水印能力", "val": 1}, {"name": "文字自定义水印能力", "val": 2}, {"name": "图标自定义水印能力", "val": 3}]},
      {"identifier": "support_human_region_ability", "name": "是否支持人形区域能力", "descr": "[建议新增] 是否支持人形区域能力：0.不支持；1.支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "support_human_frame_ability", "name": "是否支持人形画框能力", "descr": "[建议新增] 是否支持人形画框能力：0.不支持；1.支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'ability', identifier: "LensAbilityProperty", name: "镜头能力属性定义能力项",
    params: [
      {"identifier": "lens_count", "name": "镜头数量", "descr": "镜头数量", "dataType": "int"},
      {"identifier": "lens_param", "name": "lens_param", "descr": "lens_param", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "lens_id", "name": "镜头ID", "descr": "[建议新增] 镜头ID，从0开始编号", "dataType": "int"}, {"identifier": "lens_name", "name": "镜头名称", "descr": "[建议新增] 镜头名称", "dataType": "string"}, {"identifier": "lens_type", "name": "镜头类型", "descr": "[建议新增] 镜头类型：0.普通；1.360；2.720；3.无裁剪360；4.易瞳全景", "dataType": "enum", "enumValues": [{"name": "360", "val": 1}, {"name": "720", "val": 2}, {"name": "无裁剪360", "val": 3}, {"name": "易瞳全景", "val": 4}]}, {"identifier": "lens_focal_length_min", "name": "支持的最小焦距", "descr": "[建议新增] 支持的最小焦距", "dataType": "int"}, {"identifier": "lens_focal_length_max", "name": "支持的最大焦距", "descr": "[建议新增] 支持的最大焦距", "dataType": "int"}, {"identifier": "lens_corrent_type", "name": "镜头矫正类型", "descr": "镜头矫正类型，0:不需要矫正；1.需要矫正；", "dataType": "enum", "enumValues": [{"name": "不需要矫正", "val": 0}, {"name": "需要矫正", "val": 1}]}, {"identifier": "correct_algorithm_id", "name": "算法ID标记", "descr": "算法ID标记，不同厂商不同矫正算法标记不一致", "dataType": "string"}, {"identifier": "correct_algorithm_param", "name": "矫正算法参数", "descr": "矫正算法参数", "dataType": "string"}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "CaptureStreamProperty", name: "采集流业务属性定义能力项",
    params: [
      {"identifier": "capture_stream_count", "name": "设备支持采集码流数量", "descr": "设备支持采集码流数量", "dataType": "int"},
      {"identifier": "capture_stream_param", "name": "capture_stream_param", "descr": "capture_stream_param", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "capture_stream_id", "name": "采集码流ID", "descr": "采集码流ID，从0开始编号", "dataType": "int"}, {"identifier": "lens_id", "name": "采集流对应的镜头id", "descr": "采集流对应的镜头id", "dataType": "int"}, {"identifier": "capture_stream_enable", "name": "采集码流开关", "descr": "采集码流开关：0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]}, {"identifier": "current_focal_length", "name": "当前图像电子焦距长度", "descr": "当前图像电子焦距长度", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "EncodeStreamProperty", name: "编码码流业务属性定义能力项",
    params: [
      {"identifier": "encode_stream_count", "name": "编码流id", "descr": "编码流id", "dataType": "int"},
      {"identifier": "encode_stream_param", "name": "encode_stream_param", "descr": "encode_stream_param", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "capture_stream_id", "name": "采集码流ID", "descr": "采集码流ID，从0开始编号", "dataType": "int"}, {"identifier": "encode_stream_id", "name": "编码码流ID", "descr": "编码码流ID，从0开始编号", "dataType": "int"}, {"identifier": "width", "name": "宽度", "descr": "宽度", "dataType": "int"}, {"identifier": "height", "name": "高度", "descr": "高度", "dataType": "int"}, {"identifier": "video_encode_type", "name": "视频编码类型", "descr": "视频编码类型,1:mJpg,2:H264,4:H265,8:SVAC,16:SVAC3", "dataType": "enum", "enumValues": [{"name": "mJpg", "val": 1}, {"name": "H264", "val": 2}, {"name": "H265", "val": 4}, {"name": "SVAC", "val": 8}, {"name": "SVAC3", "val": 16}]}, {"identifier": "frame_rate", "name": "帧率", "descr": "帧率", "dataType": "int"}, {"identifier": "bitrate", "name": "码率", "descr": "码率，Kbps，可选", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "PTZCoordinateProperty", name: "PTZ 坐标属性定义能力项",
    params: [
      {"identifier": "coordinate", "name": "当前逻辑坐标", "descr": "当前逻辑坐标，0～100", "dataType": "struct", "fields": [{"identifier": "x", "name": "水平逻辑坐标", "descr": "水平逻辑坐标，中心50", "dataType": "int"}, {"identifier": "y", "name": "垂直逻辑坐标", "descr": "垂直逻辑坐标，中心50", "dataType": "int"}, {"identifier": "z", "name": "变焦逻辑坐标", "descr": "变焦逻辑坐标，无变焦固定50", "dataType": "int"}]},
      {"identifier": "step_range", "name": "各轴物理步长总数", "descr": "各轴物理步长总数（固件上报，SDK 换算用）", "dataType": "struct", "fields": [{"identifier": "x", "name": "水平轴步长总数", "descr": "水平轴步长总数", "dataType": "int"}, {"identifier": "y", "name": "垂直轴步长总数", "descr": "垂直轴步长总数", "dataType": "int"}, {"identifier": "z", "name": "变焦轴步长总数", "descr": "变焦轴步长总数，0 表示无变焦", "dataType": "int"}]},
      {"identifier": "speed_range", "name": "速度范围", "descr": "速度范围（固件上报，SDK 转动时校验）", "dataType": "struct", "fields": [{"identifier": "min", "name": "最小速度", "descr": "最小速度", "dataType": "int"}, {"identifier": "max", "name": "最大速度", "descr": "最大速度", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "PTZGotoPositionService", name: "PTZ 移动到坐标/预置位 业务定义能力项",
    params: [
      {"identifier": "preset_id", "name": "预置位编号", "descr": "预置位编号，携带时按预置位调用（与 x/y 二选一）", "dataType": "int"},
      {"identifier": "capture_stream_id", "name": "采集流ID 0xFFFF表示全部", "descr": "采集流ID 0xFFFF表示全部", "dataType": "int"},
      {"identifier": "x", "name": "目标相对于视频图像的左上角水平位置", "descr": "目标相对于视频图像的左上角水平位置，0～100（按坐标移动时与 y 必填）", "dataType": "int"},
      {"identifier": "y", "name": "目标相对于视频图像的左上角垂直位置", "descr": "目标相对于视频图像的左上角垂直位置，0～100（按坐标移动时与 x 必填）", "dataType": "int"},
      {"identifier": "speed", "name": "速度", "descr": "速度，可选；取值 0～speed_range.max（默认 0～52），缺省取 speed_range.max", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "PTZControlService", name: "PTZ 转动控制业务定义能力项",
    params: [
      {"identifier": "direction", "name": "转动方向", "descr": "转动方向，字符串：stop/up/down/left/right/zoom_in/zoom_out/left_up/left_down/right_up/right_down", "dataType": "string"},
      {"identifier": "capture_stream_id", "name": "采集流ID 0xFFFF表示全部", "descr": "采集流ID 0xFFFF表示全部", "dataType": "int"},
      {"identifier": "speed", "name": "速度", "descr": "速度，可选；取值 0～speed_range.max（默认 0～52），缺省取 speed_range.max", "dataType": "int"},
      {"identifier": "steps_x", "name": "水平步长", "descr": "水平步长，可选；纯水平/斜向转动时非0", "dataType": "int"},
      {"identifier": "steps_y", "name": "垂直步长", "descr": "垂直步长，可选；纯垂直/斜向转动时非0", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "PTZPresetManageService", name: "PTZ 预置位管理业务定义能力项",
    params: [
      {"identifier": "op", "name": "操作类型", "descr": "操作类型：add/del/goto/query", "dataType": "string"},
      {"identifier": "preset_id", "name": "预置位编号", "descr": "预置位编号（1~16）", "dataType": "int"},
      {"identifier": "capture_stream_id", "name": "采集流ID 0xFFFF表示全部", "descr": "采集流ID 0xFFFF表示全部", "dataType": "int"},
      {"identifier": "name", "name": "预置位名称", "descr": "预置位名称，add 时有效", "dataType": "string"},
      {"identifier": "speed", "name": "速度", "descr": "速度，可选，goto 时有效；取值 0～speed_range.max（默认 0～52），缺省取 speed_range.max", "dataType": "int"},
      {"identifier": "image_file_id", "name": "预置文件id", "descr": "预置文件id", "dataType": "string"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "PTZGuardManageService", name: "PTZ 看守位管理业务定义能力项",
    params: [
      {"identifier": "op", "name": "操作类型", "descr": "操作类型：set/cancel", "dataType": "string"},
      {"identifier": "preset_id", "name": "看守预置位编号", "descr": "看守预置位编号，set 时必填", "dataType": "int"},
      {"identifier": "return_delay", "name": "空闲返回延时", "descr": "空闲返回延时，单位秒，0=立即返回", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "PTZCruiseManageService", name: "PTZ 巡航位管理业务定义能力项",
    params: [
      {"identifier": "op", "name": "操作类型", "descr": "操作类型：set/start/stop", "dataType": "string"},
      {"identifier": "cruise_preset_count", "name": "巡航预置位数量", "descr": "巡航预置位数量", "dataType": "int"},
      {"identifier": "cruise_preset_ids", "name": "巡航路线预置位ID数组", "descr": "巡航路线预置位ID数组", "dataType": "array", "elementType": "int", "maxLength": 16},
      {"identifier": "cruise_dwell_time", "name": "巡航路线停留时间", "descr": "巡航路线停留时间，单位秒", "dataType": "int"},
      {"identifier": "cruise_id", "name": "巡航轨迹ID", "descr": "巡航轨迹ID", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "PTZResetService", name: "PTZ 坐标系重置业务定义能力项",
    params: [
      {"identifier": "lens_id", "name": "镜头ID", "descr": "镜头ID，-1 表示全部镜头（设备级）", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "CruiseService", name: "巡航服务定义业务定义能力项",
    params: [
      {"identifier": "cruise_interval", "name": "巡航间隔", "descr": "巡航间隔，单位秒;若为0，表示只执行一次；", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'evt', identifier: "PTZStateEvent", name: "PTZ 状态事件",
    params: [
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型ID，平台统一定义，推送查询描述", "dataType": "int"},
      {"identifier": "state", "name": "状态", "descr": "状态：motion_start/motion_done/preset_arrived/guard_returned", "dataType": "string"},
      {"identifier": "preset_id", "name": "预置位编号", "descr": "预置位编号，到达预置位时携带", "dataType": "int"},
      {"identifier": "capture_stream_id", "name": "采集流ID", "descr": "采集流ID", "dataType": "int"},
      {"identifier": "x", "name": "当前水平逻辑坐标", "descr": "当前水平逻辑坐标", "dataType": "int"},
      {"identifier": "y", "name": "当前垂直逻辑坐标", "descr": "当前垂直逻辑坐标", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "PTZPresetProperty", name: "PTZ 预置位、看守位、巡航位属性能力项",
    params: [
      {"identifier": "preset_count", "name": "预置位数量", "descr": "预置位数量", "dataType": "int"},
      {"identifier": "preset_list", "name": "preset_list", "descr": "preset_list", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "preset_id", "name": "预置位编号", "descr": "预置位编号（1~16）", "dataType": "int"}, {"identifier": "capture_stream_id", "name": "采集流ID", "descr": "采集流ID", "dataType": "int"}, {"identifier": "name", "name": "预置位名称", "descr": "预置位名称，add 时有效", "dataType": "string"}, {"identifier": "x", "name": "预置位水平逻辑坐标", "descr": "预置位水平逻辑坐标，add 时有效", "dataType": "int"}, {"identifier": "y", "name": "预置位垂直逻辑坐标", "descr": "预置位垂直逻辑坐标，add 时有效", "dataType": "int"}, {"identifier": "speed", "name": "速度", "descr": "速度，可选，goto 时有效；取值 0～speed_range.max（默认 0～52），缺省取 speed_range.max", "dataType": "int"}]},
      {"identifier": "cruise_list", "name": "cruise_list", "descr": "cruise_list", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "cruise_id", "name": "巡航轨迹ID", "descr": "巡航轨迹ID", "dataType": "int"}, {"identifier": "cruise_preset_count", "name": "巡航路线预置位数量", "descr": "巡航路线预置位数量", "dataType": "int"}, {"identifier": "cruise_preset_ids", "name": "巡航路线预置位ID数组", "descr": "巡航路线预置位ID数组", "dataType": "array", "elementType": "int", "maxLength": 16}, {"identifier": "cruise_dwell_time", "name": "巡航路线停留时间", "descr": "巡航路线停留时间，单位秒", "dataType": "int"}]},
      {"identifier": "cruise_current_id", "name": "cruise_current_id", "descr": "cruise_current_id", "dataType": "int"},
      {"identifier": "guard_preset_id", "name": "默认看守位的预置位ID", "descr": "默认看守位的预置位ID，", "dataType": "int"},
      {"identifier": "guard_return_delay", "name": "空闲返回延时", "descr": "空闲返回延时，单位秒，0=立即返回", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "ImageCommonProperty", name: "图片采集业务配置属性能力项设计",
    params: [
      {"identifier": "wdr_mode", "name": "WDR模式", "descr": "WDR模式，0:关闭，1:打开", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "打开", "val": 1}]},
      {"identifier": "hdr_mode", "name": "HDR模式", "descr": "HDR模式，0:关闭，1:打开", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "打开", "val": 1}]},
      {"identifier": "anti_flicker_mode", "name": "防闪模式", "descr": "防闪模式，0:关闭，1:打开", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "打开", "val": 1}]},
      {"identifier": "scan_frequery", "name": "扫描频率", "descr": "扫描频率，单位Hz", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "OSDProperty", name: "OSD水印属性配置属性能力项设计",
    params: [
      {"identifier": "osd_enable", "name": "OSD是否开启", "descr": "OSD是否开启，0:关闭，1:开启", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "osd_count", "name": "OSD数量", "descr": "OSD数量", "dataType": "int"},
      {"identifier": "osd_list", "name": "osd_list", "descr": "osd_list", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "osd_id", "name": "OSD ID", "descr": "OSD ID，从1开始编号", "dataType": "int"}, {"identifier": "capture_stream_id", "name": "采集码流ID", "descr": "采集码流ID，从0开始编号  0xFFFF或者没有表示全部采集流", "dataType": "int"}, {"identifier": "osd_content", "name": "OSD内容", "descr": "OSD内容", "dataType": "string"}, {"identifier": "osd_position", "name": "OSD位置", "descr": "OSD位置，0:左上角，1:右上角，2:左下角，3:右下角", "dataType": "enum", "enumValues": [{"name": "左上角", "val": 0}, {"name": "右上角", "val": 1}, {"name": "左下角", "val": 2}, {"name": "右下角", "val": 3}]}, {"identifier": "osd_size", "name": "OSD大小", "descr": "OSD大小，1～100，百分比", "dataType": "int"}, {"identifier": "osd_transparency", "name": "OSD透明度", "descr": "OSD透明度，0～100，百分比", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "PrivacyMaskProperty", name: "隐私区域属性配置属性能力项设计",
    params: [
      {"identifier": "privacy_mask_count", "name": "隐私区域设置数量", "descr": "隐私区域设置数量", "dataType": "int"},
      {"identifier": "privacy_mask_list", "name": "privacy_mask_list", "descr": "privacy_mask_list", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "privacy_mask_id", "name": "隐私区域ID", "descr": "隐私区域ID，从1开始编号", "dataType": "int"}, {"identifier": "capture_stream_id", "name": "采集流ID 0xFFFF表示全部", "descr": "采集流ID 0xFFFF表示全部", "dataType": "int"}, {"identifier": "privacy_mask_name", "name": "隐私区域名称", "descr": "隐私区域名称", "dataType": "string"}, {"identifier": "privacy_mask_enable", "name": "隐私区域是否开启", "descr": "隐私区域是否开启，0:关闭，1:开启", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]}, {"identifier": "privacy_mask_x", "name": "隐私区域x坐标", "descr": "隐私区域x坐标，坐标系百分比，取值0～100；", "dataType": "int"}, {"identifier": "privacy_mask_y", "name": "隐私区域y坐标", "descr": "隐私区域y坐标，坐标系百分比，取值0～100；", "dataType": "int"}, {"identifier": "privacy_mask_width", "name": "隐私区域宽度", "descr": "隐私区域宽度，坐标系百分比，取值0～100；", "dataType": "int"}, {"identifier": "privacy_mask_height", "name": "隐私区域高度", "descr": "隐私区域高度", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "RecordSnapshotService", name: "抓图业务",
    params: [
      {"identifier": "nvr_channel_num", "name": "码流路号", "descr": "码流路号，0 开始编号（0～7），映射采集流下标；缺省 0", "dataType": "int"},
      {"identifier": "snap_type", "name": "抓图类型", "descr": "抓图类型：1.手动；2.定时；3.事件；4.手动(兼容)；缺省 1", "dataType": "enum", "enumValues": [{"name": "定时", "val": 2}, {"name": "事件", "val": 3}, {"name": "手动", "val": 4}]},
      {"identifier": "picture_format", "name": "图片存储格式", "descr": "图片存储格式：\"jpeg\".独立.jpg文件；\"hmp\".聚合.hmp大文件(500张滚动)；缺省按模块默认", "dataType": "string"},
      {"identifier": "picture_count", "name": "抓图张数", "descr": "抓图张数，1～10；缺省 1（0 按 1）", "dataType": "int"},
      {"identifier": "picture_interval", "name": "抓图间隔", "descr": "抓图间隔，单位毫秒，0～60000；缺省 0（连拍）", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "CaptureStreamSwitchService", name: "采集码流开关设置业务能力项",
    params: [
      {"identifier": "capture_stream_id", "name": "采集码流ID", "descr": "采集码流ID，从0开始编号", "dataType": "int"},
      {"identifier": "capture_stream_enable", "name": "采集码流开关", "descr": "采集码流开关：0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'prop', identifier: "AlarmRegionProperty", name: "图像告警区域属性能力项",
    params: [
      {"identifier": "alarm_region_count", "name": "告警区域数量", "descr": "告警区域数量", "dataType": "int"},
      {"identifier": "alarm_region_list", "name": "alarm_region_list", "descr": "alarm_region_list", "dataType": "array", "elementType": "struct", "maxLength": 17, "fields": [{"identifier": "region_id", "name": "告警区域ID", "descr": "告警区域ID，从1开始编号，同一能力项内唯一", "dataType": "int"}, {"identifier": "direction_flag", "name": "方向标记", "descr": "方向标记：1.进入；2.离开", "dataType": "enum", "enumValues": [{"name": "进入", "val": 1}, {"name": "离开", "val": 2}]}, {"identifier": "point_list", "name": "区域顶点列表", "descr": "区域顶点列表，至少3个；按顺序首尾相连成闭合多边形", "dataType": "array", "elementType": "struct", "maxLength": 12, "fields": [{"identifier": "x", "name": "区域顶点列表", "descr": "区域顶点列表，至少3个；按顺序首尾相连成闭合多边形", "dataType": "double"}, {"identifier": "y", "name": "区域顶点列表", "descr": "区域顶点列表，至少3个；按顺序首尾相连成闭合多边形", "dataType": "double"}]}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "PrivacyMaskService", name: "配置设备隐私区域服务能力项设置",
    params: [
      {"identifier": "op", "name": "操作类型", "descr": "操作类型：add/del/modify", "dataType": "string"},
      {"identifier": "privacy_mask_id", "name": "隐私区域ID", "descr": "隐私区域ID，从1开始编号 add没有这个，由系统自增；删除只有这个参数；", "dataType": "int"},
      {"identifier": "capture_stream_id", "name": "采集流ID 0xFFFF表示全部", "descr": "采集流ID 0xFFFF表示全部", "dataType": "int"},
      {"identifier": "privacy_mask_name", "name": "隐私区域名称", "descr": "隐私区域名称", "dataType": "string"},
      {"identifier": "privacy_mask_enable", "name": "隐私区域是否开启", "descr": "隐私区域是否开启，0:关闭，1:开启", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "privacy_mask_x", "name": "隐私区域x坐标", "descr": "隐私区域x坐标，坐标系百分比，取值0～100；", "dataType": "int"},
      {"identifier": "privacy_mask_y", "name": "隐私区域y坐标", "descr": "隐私区域y坐标，坐标系百分比，取值0～100；", "dataType": "int"},
      {"identifier": "privacy_mask_width", "name": "隐私区域宽度", "descr": "隐私区域宽度，坐标系百分比，取值0～100；", "dataType": "int"},
      {"identifier": "privacy_mask_height", "name": "隐私区域高度", "descr": "隐私区域高度", "dataType": "int"},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "AlarmRegionService", name: "配置设备告警区域服务能力项设置",
    params: [
      {"identifier": "op", "name": "操作类型", "descr": "操作类型：add/del/modify", "dataType": "string"},
      {"identifier": "region_id", "name": "告警区域ID", "descr": "告警区域ID，从1开始编号 add没有这个，由系统自增；删除只有这个参数；", "dataType": "int"},
      {"identifier": "direction_flag", "name": "方向标记", "descr": "方向标记：1.进入；2.离开", "dataType": "enum", "enumValues": [{"name": "进入", "val": 1}, {"name": "离开", "val": 2}]},
      {"identifier": "point_list", "name": "区域顶点列表", "descr": "区域顶点列表，至少3个；按顺序首尾相连成闭合多边形", "dataType": "array", "elementType": "struct", "maxLength": 12, "fields": [{"identifier": "x", "name": "区域顶点列表", "descr": "区域顶点列表，至少3个；按顺序首尾相连成闭合多边形", "dataType": "double"}, {"identifier": "y", "name": "区域顶点列表", "descr": "区域顶点列表，至少3个；按顺序首尾相连成闭合多边形", "dataType": "double"}]},
    ]
  },
  {
    module: MOD_IMAGE, capType: 'svc', identifier: "OSDService", name: "配置设备水印服务能力项设置",
    params: [
      {"identifier": "op", "name": "操作类型", "descr": "操作类型：add/del/modify", "dataType": "string"},
      {"identifier": "osd_id", "name": "OSD ID", "descr": "OSD ID，从1开始编号 add没有这个，由系统自增；删除只有这个参数；", "dataType": "int"},
      {"identifier": "capture_stream_id", "name": "采集流ID 0xFFFF表示全部", "descr": "采集流ID 0xFFFF表示全部", "dataType": "int"},
      {"identifier": "osd_content", "name": "OSD内容", "descr": "OSD内容", "dataType": "string"},
      {"identifier": "osd_position", "name": "OSD位置", "descr": "OSD位置，0:左上角，1:右上角，2:左下角，3:右下角", "dataType": "enum", "enumValues": [{"name": "左上角", "val": 0}, {"name": "右上角", "val": 1}, {"name": "左下角", "val": 2}, {"name": "右下角", "val": 3}]},
      {"identifier": "osd_size", "name": "OSD大小", "descr": "OSD大小，1～100，百分比", "dataType": "int"},
      {"identifier": "osd_transparency", "name": "OSD透明度", "descr": "OSD透明度，0～100，百分比", "dataType": "int"},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'ability', identifier: "AudioAbilityProperty", name: "声音能力属性能力项设置",
    params: [
      {"identifier": "micphone_ability", "name": "麦克风能力", "descr": "麦克风能力，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "speaker_ability", "name": "扬声器能力", "descr": "扬声器能力，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "audio_encode_ability", "name": "音频编码能力", "descr": "音频编码能力（数组枚举），1:pcm,2:G711A,4:G711U,8:AAC,16:MP3,32:OPUS", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "pcm", "val": 1}, {"name": "G711A", "val": 2}, {"name": "G711U", "val": 4}, {"name": "AAC", "val": 8}, {"name": "MP3", "val": 16}, {"name": "OPUS", "val": 32}]},
      {"identifier": "audio_decode_ability", "name": "音频解码支持能力", "descr": "音频解码支持能力（数组枚举），1:pcm,2:G711A,4:G711U,8:AAC,16:MP3,32:OPUS", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "pcm", "val": 1}, {"name": "G711A", "val": 2}, {"name": "G711U", "val": 4}, {"name": "AAC", "val": 8}, {"name": "MP3", "val": 16}, {"name": "OPUS", "val": 32}]},
      {"identifier": "nr_ability", "name": "降噪能力", "descr": "降噪能力，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "aec_ability", "name": "回音消除能力", "descr": "回音消除能力，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "audio_custom_ability", "name": "支持自定义音频上传能力", "descr": "支持自定义音频上传能力，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "audio_tts_ability", "name": "支持TTS能力", "descr": "支持TTS能力，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "max_custom_audio_size", "name": "自定义语音", "descr": "自定义语音，最大语音文件大小；", "dataType": "int"},
      {"identifier": "max_custom_audio_count", "name": "自定义语音", "descr": "自定义语音，最大语音文件数量；", "dataType": "int"},
      {"identifier": "intercom_ability", "name": "对讲能力", "descr": "[建议新增] 对讲能力：0.无；1.单工；2.双工", "dataType": "enum", "enumValues": [{"name": "单工", "val": 1}, {"name": "双工", "val": 2}]},
      {"identifier": "micphone_volumn_ability", "name": "麦克风音量调节能力", "descr": "[建议新增] 麦克风音量调节能力：0.不支持；1.支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "speaker_volumn_ability", "name": "扬声器音量调节能力", "descr": "[建议新增] 扬声器音量调节能力：0.不支持；1.支持", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'prop', identifier: "AudioEncodeParamProperty", name: "声音编码参数属性能力项设置",
    params: [
      {"identifier": "audio_encode_type", "name": "音频编码类型", "descr": "音频编码类型,1:pcm,2:G711A,4:G711U,8:AAC,16:MP3,32:OPUS", "dataType": "enum", "enumValues": [{"name": "pcm", "val": 1}, {"name": "G711A", "val": 2}, {"name": "G711U", "val": 4}, {"name": "AAC", "val": 8}, {"name": "MP3", "val": 16}, {"name": "OPUS", "val": 32}]},
      {"identifier": "sample_rate", "name": "采样率", "descr": "采样率", "dataType": "int"},
      {"identifier": "channel_num", "name": "声道数", "descr": "声道数", "dataType": "int"},
      {"identifier": "depth", "name": "位深", "descr": "位深", "dataType": "int"},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'prop', identifier: "CustomAudioProperty", name: "自定义语音文件属性能力项设置",
    params: [
      {"identifier": "custom_audio_count", "name": "自定义语音文件数量", "descr": "自定义语音文件数量", "dataType": "int"},
      {"identifier": "custom_audio_list", "name": "custom_audio_list", "descr": "custom_audio_list", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "audio_file_id", "name": "自定义语音文件ID", "descr": "自定义语音文件ID，从1开始编号", "dataType": "int"}, {"identifier": "audio_file_name", "name": "自定义语音文件名称", "descr": "自定义语音文件名称", "dataType": "string"}, {"identifier": "audio_file_url", "name": "自定义语音文件URL", "descr": "自定义语音文件URL", "dataType": "string"}, {"identifier": "audio_file_size", "name": "自定义语音文件大小", "descr": "自定义语音文件大小", "dataType": "int"}, {"identifier": "audio_file_type", "name": "语音文件类型", "descr": "语音文件类型,0.file;1.tts;", "dataType": "enum", "enumValues": [{"name": "file", "val": 0}, {"name": "tts", "val": 1}]}, {"identifier": "audio_tts_content", "name": "tts内容", "descr": "tts内容,只在audio_file_type为1时有效；", "dataType": "string"}]},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'prop', identifier: "AudioProperty", name: "声音业务参数属性能力项设置",
    params: [
      {"identifier": "micphone_enable", "name": "麦克风是否开启", "descr": "麦克风是否开启，0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "speaker_enable", "name": "扬声器是否开启", "descr": "扬声器是否开启，0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "nr_enable", "name": "降噪是否开启", "descr": "降噪是否开启，0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "nr_level", "name": "降噪等级", "descr": "降噪等级，1.低；2.中；3.高；", "dataType": "enum", "enumValues": [{"name": "低", "val": 1}, {"name": "中", "val": 2}, {"name": "高", "val": 3}]},
      {"identifier": "aec_enable", "name": "回音消除是否开启", "descr": "回音消除是否开启，0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "micphone_volumn", "name": "麦克风当前音量值", "descr": "麦克风当前音量值；", "dataType": "int"},
      {"identifier": "speaker_volumn", "name": "扬声器当前音量值", "descr": "扬声器当前音量值；", "dataType": "int"},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'svc', identifier: "AudioVolumnService", name: "声音音量调节服务能力项设置",
    params: [
      {"identifier": "micphone_volumn", "name": "麦克风当前音量值", "descr": "麦克风当前音量值；", "dataType": "int"},
      {"identifier": "speaker_volumn", "name": "扬声器当前音量值", "descr": "扬声器当前音量值；", "dataType": "int"},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'svc', identifier: "AudioSwitchService", name: "声音开关调节服务能力项设置",
    params: [
      {"identifier": "micphone_enable", "name": "麦克风是否开启", "descr": "麦克风是否开启，0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "speaker_enable", "name": "扬声器是否开启", "descr": "扬声器是否开启，0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'svc', identifier: "CustomAudioService", name: "自定义声音设置服务能力项设置",
    params: [
      {"identifier": "op", "name": "自定义声音设置操作类型", "descr": "自定义声音设置操作类型，add:新增，del:删除，modify:修改", "dataType": "string"},
      {"identifier": "audio_file_id", "name": "自定义语音文件ID", "descr": "自定义语音文件ID，从1开始编号", "dataType": "int"},
      {"identifier": "audio_file_name", "name": "自定义语音文件名称", "descr": "自定义语音文件名称", "dataType": "string"},
      {"identifier": "audio_file_url", "name": "自定义语音文件URL", "descr": "自定义语音文件URL", "dataType": "string"},
      {"identifier": "audio_file_size", "name": "自定义语音文件大小", "descr": "自定义语音文件大小", "dataType": "int"},
      {"identifier": "audio_file_type", "name": "语音文件类型", "descr": "语音文件类型,0.file;1.tts;", "dataType": "enum", "enumValues": [{"name": "file", "val": 0}, {"name": "tts", "val": 1}]},
      {"identifier": "audio_tts_content", "name": "tts内容", "descr": "tts内容,只在audio_file_type为1时有效；", "dataType": "string"},
    ]
  },
  {
    module: MOD_AUDIO, capType: 'svc', identifier: "CustomAudioPlayService", name: "自定义声音播放服务能力项设置",
    params: [
      {"identifier": "op", "name": "自定义声音设置操作类型", "descr": "自定义声音设置操作类型，start:开始播放，stop:结束播放", "dataType": "string"},
      {"identifier": "audio_play_priority", "name": "自定义语音播放优先级", "descr": "自定义语音播放优先级，优先级高的先播放，同优先级顺序播放；1～10，数值越高优先级越高", "dataType": "int"},
      {"identifier": "audio_play_interval", "name": "自定义语音播放间隔", "descr": "自定义语音播放间隔，单位毫秒，LOOP循环播放间隔；", "dataType": "int"},
      {"identifier": "audio_play_count", "name": "自定义语音播放次数", "descr": "自定义语音播放次数，LOOP循环播放次数；LOOP时有效,0.无限循环;", "dataType": "int"},
      {"identifier": "audio_file_name", "name": "自定义语音播报文件名称", "descr": "自定义语音播报文件名称；", "dataType": "string"},
    ]
  },
  {
    module: MOD_DISPLAY, capType: 'ability', identifier: "DisplayAbilityProperty", name: "屏显能力属性定义项",
    params: [
      {"identifier": "display_ability", "name": "屏显能力", "descr": "屏显能力，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "display_text_ability", "name": "支持显示文字", "descr": "支持显示文字,0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "display_richtext_ability", "name": "支持显示富文本", "descr": "支持显示富文本，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "display_picture_ability", "name": "支持显示图片", "descr": "支持显示图片，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "display_video_ability", "name": "支持显示视频", "descr": "支持显示视频，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "url_download_ability", "name": "支持URL下载", "descr": "支持URL下载，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "display_screen_split_ability", "name": "支持屏幕分屏显示", "descr": "支持屏幕分屏显示，0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "screen_width", "name": "屏幕宽度", "descr": "屏幕宽度", "dataType": "int"},
      {"identifier": "screen_height", "name": "屏幕高度", "descr": "屏幕高度", "dataType": "int"},
      {"identifier": "support_picture_format", "name": "支持的图片格式", "descr": "支持的图片格式（数组枚举）：1: png, 2: jpg, 4: bmp, 8: gif, 16: webp", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "png", "val": 1}, {"name": "jpg", "val": 2}, {"name": "bmp", "val": 4}, {"name": "gif", "val": 8}, {"name": "webp", "val": 16}]},
      {"identifier": "support_video_decode_format", "name": "支持视频编码格式", "descr": "支持视频编码格式（数组枚举）：1.mjpg;2.h.264;4.h.265;", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "mjpg", "val": 1}, {"name": "h.264", "val": 2}, {"name": "h.265", "val": 4}]},
      {"identifier": "support_text_encode_format", "name": "支持文字格式", "descr": "支持文字格式（数组枚举）：1.UTF-8；2.GBK；4.ASCII；", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "UTF-8", "val": 1}, {"name": "GBK", "val": 2}, {"name": "ASCII", "val": 4}]},
    ]
  },
  {
    module: MOD_DISPLAY, capType: 'prop', identifier: "DisplayProperty", name: "屏显参数属性能力项定义",
    params: [
      {"identifier": "screen_saver_timeout", "name": "进入屏保时长", "descr": "进入屏保时长，单位秒， 屏保即关闭屏幕展示；", "dataType": "int"},
      {"identifier": "auto_play_mode", "name": "自动播放模式", "descr": "自动播放模式，0.不自动播放；1.自动播放；", "dataType": "enum", "enumValues": [{"name": "不自动播放", "val": 0}, {"name": "自动播放", "val": 1}]},
      {"identifier": "background_picture_url", "name": "背景图URL", "descr": "背景图URL", "dataType": "string"},
      {"identifier": "display_text_content", "name": "display_text_content", "descr": "display_text_content", "dataType": "struct", "fields": [{"identifier": "text_content", "name": "文字内容", "descr": "文字内容", "dataType": "string"}, {"identifier": "text_encode_format", "name": "文字编码格式", "descr": "文字编码格式，1.UTF-8；2.GBK；4.ASCII；", "dataType": "enum", "enumValues": [{"name": "UTF-8", "val": 1}, {"name": "GBK", "val": 2}, {"name": "ASCII", "val": 4}]}, {"identifier": "text_color", "name": "文字颜色", "descr": "文字颜色", "dataType": "string"}, {"identifier": "text_size", "name": "文字大小", "descr": "文字大小", "dataType": "int"}, {"identifier": "text_position", "name": "text_position", "descr": "text_position", "dataType": "struct", "fields": [{"identifier": "x", "name": "x坐标", "descr": "x坐标", "dataType": "int"}, {"identifier": "y", "name": "y坐标", "descr": "y坐标", "dataType": "int"}]}]},
      {"identifier": "display_picture_content", "name": "display_picture_content", "descr": "display_picture_content", "dataType": "struct", "fields": [{"identifier": "picture_count", "name": "图片数量", "descr": "图片数量", "dataType": "int"}, {"identifier": "picture_list", "name": "picture_list", "descr": "picture_list", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "picture_url", "name": "图片URL", "descr": "图片URL", "dataType": "string"}, {"identifier": "picture_format", "name": "图片格式", "descr": "图片格式，1.png;2.jpg;4.bmp;8.gif;16.webp;", "dataType": "enum", "enumValues": [{"name": "png", "val": 1}, {"name": "jpg", "val": 2}, {"name": "bmp", "val": 4}, {"name": "gif", "val": 8}, {"name": "webp", "val": 16}]}]}]},
      {"identifier": "display_video_content", "name": "display_video_content", "descr": "display_video_content", "dataType": "struct", "fields": [{"identifier": "video_url", "name": "视频URL", "descr": "视频URL", "dataType": "string"}, {"identifier": "video_format", "name": "视频格式", "descr": "视频格式，1.mjpg;2.h.264;4.h.265;", "dataType": "enum", "enumValues": [{"name": "mjpg", "val": 1}, {"name": "h.264", "val": 2}, {"name": "h.265", "val": 4}]}]},
      {"identifier": "display_richtext_content", "name": "display_richtext_content", "descr": "display_richtext_content", "dataType": "struct", "fields": [{"identifier": "richtext_content", "name": "富文本内容", "descr": "富文本内容", "dataType": "string"}, {"identifier": "richtext_encode_format", "name": "富文本编码格式", "descr": "富文本编码格式，1.UTF-8；2.GBK；4.ASCII；", "dataType": "enum", "enumValues": [{"name": "UTF-8", "val": 1}, {"name": "GBK", "val": 2}, {"name": "ASCII", "val": 4}]}, {"identifier": "richtext_color", "name": "富文本颜色", "descr": "富文本颜色", "dataType": "string"}, {"identifier": "richtext_size", "name": "富文本大小", "descr": "富文本大小", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_DISPLAY, capType: 'svc', identifier: "DisplayContentService", name: "屏显内容设置业务能力项定义",
    params: [
      {"identifier": "display_content_type", "name": "屏显内容类型", "descr": "屏显内容类型，0.文字；1.图片；2.视频；3.富文本；4.URL；5.实时流；", "dataType": "enum", "enumValues": [{"name": "文字", "val": 0}, {"name": "图片", "val": 1}, {"name": "视频", "val": 2}, {"name": "富文本", "val": 3}, {"name": "URL", "val": 4}, {"name": "实时流", "val": 5}]},
      {"identifier": "display_mode", "name": "屏显模式", "descr": "屏显模式，0.单次展示；1.循环展示；", "dataType": "enum", "enumValues": [{"name": "单次展示", "val": 0}, {"name": "循环展示", "val": 1}]},
      {"identifier": "display_content_data", "name": "屏显内容数据", "descr": "屏显内容数据，不同类型数据格式不同", "dataType": "struct"},
      {"identifier": "display_richtext_data", "name": "富文本内容数据", "descr": "富文本展示内容数据", "dataType": "struct", "fields": [{"identifier": "richtext_content", "name": "富文本内容", "descr": "富文本内容", "dataType": "string"}, {"identifier": "richtext_encode_format", "name": "富文本编码格式", "descr": "富文本编码格式，1.UTF-8；2.GBK；4.ASCII；", "dataType": "enum", "enumValues": [{"name": "UTF-8", "val": 1}, {"name": "GBK", "val": 2}, {"name": "ASCII", "val": 4}]}, {"identifier": "richtext_color", "name": "富文本颜色", "descr": "富文本颜色", "dataType": "string"}, {"identifier": "richtext_size", "name": "富文本大小", "descr": "富文本大小", "dataType": "int"}, {"identifier": "richtext_position", "name": "richtext_position", "descr": "richtext_position", "dataType": "struct", "fields": [{"identifier": "x", "name": "x坐标", "descr": "x坐标", "dataType": "int"}, {"identifier": "y", "name": "y坐标", "descr": "y坐标", "dataType": "int"}]}]},
    ]
  },
  {
    module: MOD_DISPLAY, capType: 'svc', identifier: "BackgroundPictureService", name: "屏显背景图设置业务能力项定义",
    params: [
      {"identifier": "background_picture_url", "name": "背景图URL", "descr": "背景图URL", "dataType": "string"},
      {"identifier": "background_picture_file_id", "name": "背景图ID", "descr": "背景图ID", "dataType": "string"},
    ]
  },
  {
    module: MOD_DISPLAY, capType: 'svc', identifier: "DisplayContentSwitchService", name: "屏显内容类型切换业务能力项定义",
    params: [
      {"identifier": "display_content_type", "name": "屏显内容类型", "descr": "屏显内容类型，0.文字；1.图片；2.视频；3.富文本；4.URL；5.实时流；", "dataType": "enum", "enumValues": [{"name": "文字", "val": 0}, {"name": "图片", "val": 1}, {"name": "视频", "val": 2}, {"name": "富文本", "val": 3}, {"name": "URL", "val": 4}, {"name": "实时流", "val": 5}]},
    ]
  },
  {
    module: MOD_IOT, capType: 'ability', identifier: "IoTGatewayAbilityProperty", name: "子设备管理能力属性定义能力项",
    params: [
      {"identifier": "max_sub_device_count", "name": "最大子设备数量", "descr": "最大子设备数量", "dataType": "int"},
    ]
  },
  {
    module: MOD_IOT, capType: 'prop', identifier: "IoTGatewaySubDeviceProperty", name: "子设备属性参数定义能力项",
    params: [
      {"identifier": "sub_device_list", "name": "sub_device_list", "descr": "sub_device_list", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "sub_device_id", "name": "子设备ID", "descr": "子设备ID", "dataType": "string"}, {"identifier": "sub_device_name", "name": "子设备名称", "descr": "子设备名称", "dataType": "string"}, {"identifier": "sub_device_type", "name": "子设备类型", "descr": "子设备类型，物模型定义中设备类型定义", "dataType": "string"}, {"identifier": "sub_device_status", "name": "子设备状态", "descr": "子设备状态，0.离线；1.在线；", "dataType": "enum", "enumValues": [{"name": "离线", "val": 0}, {"name": "在线", "val": 1}]}, {"identifier": "sub_device_property", "name": "子设备属性", "descr": "子设备属性，json字符串", "dataType": "string"}]},
    ]
  },
  {
    module: MOD_IOT, capType: 'svc', identifier: "IoTGatewayManageService", name: "管理子设备业务能力项",
    params: [
      {"identifier": "sub_device_edit_type", "name": "子设备编辑类型", "descr": "子设备编辑类型，0.删除；1.编辑；2.添加；", "dataType": "enum", "enumValues": [{"name": "删除", "val": 0}, {"name": "编辑", "val": 1}, {"name": "添加", "val": 2}]},
      {"identifier": "sub_device_id", "name": "子设备ID", "descr": "子设备ID", "dataType": "string"},
      {"identifier": "sub_device_name", "name": "子设备名称", "descr": "子设备名称", "dataType": "string"},
      {"identifier": "sub_device_type", "name": "子设备类型", "descr": "子设备类型，物模型定义中设备类型定义", "dataType": "string"},
      {"identifier": "sub_device_property", "name": "子设备属性", "descr": "子设备属性，json字符串", "dataType": "string"},
    ]
  },
  {
    module: MOD_IOT, capType: 'svc', identifier: "IoTGatewayExecuteSubDeviceService", name: "执行子设备操作业务能力项",
    params: [
      {"identifier": "sub_device_id", "name": "子设备ID", "descr": "子设备ID", "dataType": "string"},
      {"identifier": "sub_device_services", "name": "子设备操作Service定义列表", "descr": "子设备操作Service定义列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "service_id", "name": "服务ID", "descr": "服务ID", "dataType": "string"}, {"identifier": "service_params", "name": "子设备属性", "descr": "子设备属性，json字符串", "dataType": "string"}]},
    ]
  },
  {
    module: MOD_TIME, capType: 'prop', identifier: "TimeProperty", name: "设备时间管理参数定义能力项",
    params: [
      {"identifier": "time_zone", "name": "时区", "descr": "时区，采用IANA时区数据库名称表示，如：Asia/Shanghai", "dataType": "string"},
      {"identifier": "timestamp", "name": "从1970-01-01 00", "descr": "从1970-01-01 00:00:00.000开始计算到当前的UTC时间，8字节长度，毫秒级；", "dataType": "int"},
      {"identifier": "utc_offset", "name": "当前UTC偏移时间", "descr": "当前UTC偏移时间（分钟），+/-", "dataType": "int"},
      {"identifier": "dst_enable", "name": "夏令时开关", "descr": "夏令时开关", "dataType": "int"},
      {"identifier": "dst_offset", "name": "夏令时偏移时间", "descr": "夏令时偏移时间（分钟），+/-", "dataType": "int"},
      {"identifier": "dst_start", "name": "夏令时开始时间", "descr": "夏令时开始时间：M<month>.<week>.<weekday>/<time>，3月第2个周日 02:00", "dataType": "string"},
      {"identifier": "dst_end", "name": "夏令时结束时间", "descr": "夏令时结束时间：M<month>.<week>.<weekday>/<time>，4月第1个周日 03:00", "dataType": "string"},
      {"identifier": "current_dst_status", "name": "当前夏令时状态", "descr": "当前夏令时状态，0.非夏令时；1.夏令时；", "dataType": "enum", "enumValues": [{"name": "非夏令时", "val": 0}, {"name": "夏令时", "val": 1}]},
      {"identifier": "auto_sync_flag", "name": "自动同步标志 1", "descr": "自动同步标志 1：自动同步， 2：手动同步", "dataType": "enum", "enumValues": [{"name": "自动同步", "val": 1}, {"name": "手动同步", "val": 2}]},
    ]
  },
  {
    module: MOD_TIME, capType: 'svc', identifier: "TimeSyncService", name: "设备时间同步业务能力项",
    params: [
      {"identifier": "timestamp", "name": "从1970-01-01 00", "descr": "从1970-01-01 00:00:00.000开始计算到当前的UTC时间，8字节长度，毫秒级", "dataType": "int"},
    ]
  },
  {
    module: MOD_STORAGE, capType: 'ability', identifier: "StorageAbilityProperty", name: "设备存储模块能力属性定义能力项",
    params: [
      {"identifier": "max_storage_count", "name": "最大存储模块数量", "descr": "最大存储模块数量", "dataType": "int"},
      {"identifier": "storage_support_max_capacity", "name": "设备支持最大存储容量 单位Kb", "descr": "设备支持最大存储容量 单位Kb", "dataType": "int"},
      {"identifier": "storage_file_system", "name": "存储文件系统类型", "descr": "存储文件系统类型，如：ext4、fat32、ntfs等", "dataType": "string"},
    ]
  },
  {
    module: MOD_STORAGE, capType: 'prop', identifier: "StorageProperty", name: "设备存储模块管理参数定义能力项",
    params: [
      {"identifier": "storage_mount_status", "name": "存储介质是否挂载可用", "descr": "存储介质是否挂载可用，0.不可用；1.可用；", "dataType": "enum", "enumValues": [{"name": "不可用", "val": 0}, {"name": "可用", "val": 1}]},
      {"identifier": "storage_type", "name": "存储介质类型", "descr": "存储介质类型：1.SDcard；2.EMMC；3.NAS；4.RAID；5.other", "dataType": "enum", "enumValues": [{"name": "EMMC", "val": 2}, {"name": "NAS", "val": 3}, {"name": "RAID", "val": 4}, {"name": "other", "val": 5}]},
      {"identifier": "storage_total", "name": "存储总容量", "descr": "存储总容量，单位K；", "dataType": "int"},
      {"identifier": "storage_used", "name": "存储已使用容量", "descr": "存储已使用容量，单位K；", "dataType": "int"},
      {"identifier": "storage_free", "name": "存储剩余容量", "descr": "存储剩余容量，单位K；", "dataType": "int"},
      {"identifier": "storage_erase_flag", "name": "存储自动擦除覆盖标记", "descr": "存储自动擦除覆盖标记。0.不自动覆盖（满就停止写入）;1.自动覆盖（满就擦除覆盖）", "dataType": "enum", "enumValues": [{"name": "不自动覆盖", "val": 0}, {"name": "自动覆盖", "val": 1}]},
      {"identifier": "storage_protect_flag", "name": "存储保护标记", "descr": "存储保护标记。0.不保护（不限制写入）;1.保护（限制格式化、写操作）", "dataType": "enum", "enumValues": [{"name": "不保护", "val": 0}, {"name": "保护", "val": 1}]},
    ]
  },
  {
    module: MOD_STORAGE, capType: 'svc', identifier: "FormatStorageService", name: "设备格式化存储业务能力项",
    params: [
      {"identifier": "storage_file_system", "name": "格式化文件系统格式", "descr": "格式化文件系统格式，非必须，不传用系统默认；", "dataType": "string"},
      {"identifier": "quick_format_flag", "name": "快速格式化标记", "descr": "快速格式化标记；0.常规；1.快速；", "dataType": "enum", "enumValues": [{"name": "常规", "val": 0}, {"name": "快速", "val": 1}]},
    ]
  },
  {
    module: MOD_OTA, capType: 'ability', identifier: "OTAAbilityProperty", name: "设备OTA能力属性定义能力项",
    params: [
      {"identifier": "ota_ability", "name": "设备是否支持OTA升级能力", "descr": "设备是否支持OTA升级能力：0.不支持；1.支持；", "dataType": "enum", "enumValues": [{"name": "不支持", "val": 0}, {"name": "支持", "val": 1}]},
      {"identifier": "ota_support_mode", "name": "设备支持的OTA升级模式", "descr": "设备支持的OTA升级模式（数组枚举）：1.全量升级；2.增量升级；4.分区升级；8.断点续传升级；", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "全量升级", "val": 1}, {"name": "增量升级", "val": 2}, {"name": "分区升级", "val": 4}, {"name": "断点续传升级", "val": 8}]},
    ]
  },
  {
    module: MOD_OTA, capType: 'prop', identifier: "OTAProperty", name: "设备OTA相关参数定义能力项",
    params: [
      {"identifier": "firmware_version", "name": "设备固件版本号", "descr": "设备固件版本号", "dataType": "string"},
      {"identifier": "sdk_version", "name": "SDK版本号", "descr": "SDK版本号", "dataType": "string"},
      {"identifier": "api_version", "name": "API版本号", "descr": "API版本号", "dataType": "string"},
      {"identifier": "module_versions", "name": "分区升级分模块版本号分区升级版本定义", "descr": "分区升级分模块版本号分区升级版本定义", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "module", "name": "module", "descr": "module", "dataType": "string"}, {"identifier": "version", "name": "version", "descr": "version", "dataType": "string"}]},
    ]
  },
  {
    module: MOD_OTA, capType: 'svc', identifier: "OTAUpgradeService", name: "设备OTA固件升级业务能力项",
    params: [
      {"identifier": "ota_upgrade_type", "name": "OTA升级类型", "descr": "OTA升级类型：0.暂停升级；1.全量升级；2.增量升级；3.分区升级；4.断点续传升级；", "dataType": "enum", "enumValues": [{"name": "全量升级", "val": 1}, {"name": "增量升级", "val": 2}, {"name": "分区升级", "val": 3}, {"name": "断点续传升级", "val": 4}]},
      {"identifier": "firmware_new_version", "name": "升级后的新固件版本号", "descr": "升级后的新固件版本号", "dataType": "string"},
      {"identifier": "module", "name": "分区升级模块名称", "descr": "分区升级模块名称（扁平字段）", "dataType": "string"},
      {"identifier": "version", "name": "模块新版本号", "descr": "模块新版本号", "dataType": "string"},
      {"identifier": "file_url", "name": "升级文件URL", "descr": "升级文件URL", "dataType": "string"},
      {"identifier": "file_size", "name": "升级文件大小", "descr": "升级文件大小，单位字节", "dataType": "int"},
      {"identifier": "file_md5", "name": "升级文件MD5值", "descr": "升级文件MD5值", "dataType": "string"},
      {"identifier": "public_key", "name": "升级文件下载需要有公钥加密下载", "descr": "升级文件下载需要有公钥加密下载，解密下载文件；", "dataType": "string"},
      {"identifier": "signature", "name": "签名", "descr": "签名，固件提供方需要有签名验签方可使用；", "dataType": "string"},
    ]
  },
  {
    module: MOD_OTA, capType: 'evt', identifier: "OTAUpgradeEvent", name: "设备OTA升级结果上报事件能力项",
    params: [
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型ID，平台统一定义，推送查询描述", "dataType": "int"},
      {"identifier": "module", "name": "升级模块", "descr": "升级模块，空表示设备整机固件", "dataType": "string"},
      {"identifier": "result", "name": "升级结果", "descr": "升级结果：0.失败；1.成功；", "dataType": "enum", "enumValues": [{"name": "失败", "val": 0}, {"name": "成功", "val": 1}]},
      {"identifier": "reason", "name": "失败原因码", "descr": "失败原因码", "dataType": "int"},
      {"identifier": "version", "name": "升级后的新版本号", "descr": "升级后的新版本号", "dataType": "string"},
    ]
  },
  {
    module: MOD_POWER, capType: 'prop', identifier: "PowerProperty", name: "设备电源参数定义能力项",
    params: [
      {"identifier": "power_source", "name": "当前供电来源", "descr": "当前供电来源：0.AC/DC；1.POE; 2.UPS;3.battery；4.SOLAR；", "dataType": "enum", "enumValues": [{"name": "POE", "val": 1}, {"name": "UPS", "val": 2}, {"name": "battery", "val": 3}, {"name": "SOLAR", "val": 4}]},
      {"identifier": "input_voltage", "name": "输入电压", "descr": "输入电压：单位V；", "dataType": "double"},
      {"identifier": "input_current", "name": "输入电流", "descr": "输入电流：单位A；", "dataType": "double"},
      {"identifier": "output_voltage", "name": "输出电压", "descr": "输出电压：单位V；", "dataType": "double"},
      {"identifier": "output_current", "name": "输出电流", "descr": "输出电流：单位A；", "dataType": "double"},
      {"identifier": "power_on_time", "name": "UTC时间戳", "descr": "UTC时间戳；", "dataType": "int"},
      {"identifier": "battery_present", "name": "电池存在标记", "descr": "电池存在标记：0.不存在；1.存在；", "dataType": "enum", "enumValues": [{"name": "不存在", "val": 0}, {"name": "存在", "val": 1}]},
      {"identifier": "battery_type", "name": "0.不能充电电池", "descr": "0.不能充电电池；1.可充电电池；", "dataType": "enum", "enumValues": [{"name": "不能充电电池", "val": 0}, {"name": "可充电电池", "val": 1}]},
      {"identifier": "battery_capacity", "name": "电池设计电量", "descr": "电池设计电量，单位mAh；", "dataType": "int"},
      {"identifier": "battery_full_capacity", "name": "电池满充电量", "descr": "电池满充电量，单位mAh 计算电池健康度；", "dataType": "int"},
      {"identifier": "battery_remain_capacity", "name": "电池剩余电量", "descr": "电池剩余电量，单位mAh", "dataType": "int"},
      {"identifier": "battery_lower_threshold", "name": "低电量告警", "descr": "低电量告警，剩余20%告警", "dataType": "int"},
      {"identifier": "battery_critical_threshold", "name": "严重低电量告警", "descr": "严重低电量告警，剩余10%告警", "dataType": "int"},
      {"identifier": "battery_shutdown_threshold", "name": "关机阈值", "descr": "关机阈值，剩余5%", "dataType": "int"},
      {"identifier": "charge_status", "name": "充电状态", "descr": "充电状态：0.未充电；1.充电中；2.充满；3.涓流；4.未知状态", "dataType": "enum", "enumValues": [{"name": "充电中", "val": 1}, {"name": "充满", "val": 2}, {"name": "涓流", "val": 3}, {"name": "未知状态", "val": 4}]},
      {"identifier": "charge_valtage", "name": "充电电压", "descr": "充电电压，单位V", "dataType": "double"},
      {"identifier": "charge_current", "name": "充电电流", "descr": "充电电流，单位A", "dataType": "double"},
      {"identifier": "charge_power", "name": "充电功率", "descr": "充电功率，单位W", "dataType": "double"},
      {"identifier": "solar_present", "name": "太阳能板存在标记", "descr": "太阳能板存在标记：0.不存在；1.存在；", "dataType": "enum", "enumValues": [{"name": "不存在", "val": 0}, {"name": "存在", "val": 1}]},
      {"identifier": "solar_valtage", "name": "太阳能板电压", "descr": "太阳能板电压，单位：V", "dataType": "double"},
      {"identifier": "solar_current", "name": "太阳能板电流", "descr": "太阳能板电流，单位：A", "dataType": "double"},
      {"identifier": "solar_power", "name": "太阳能板功率", "descr": "太阳能板功率，单位：W", "dataType": "double"},
      {"identifier": "solar_radiance", "name": "光照强度", "descr": "光照强度，单位：W/平米", "dataType": "double"},
    ]
  },
  {
    module: MOD_NETWORK, capType: 'prop', identifier: "NetworkProperty", name: "设备网络参数定义能力项",
    params: [
      {"identifier": "network_ability", "name": "设备支持的网络能力列表", "descr": "设备支持的网络能力列表，1.Ethernet（有线）；2.WIFI；3.Cellular(蜂窝网络3G、4G、5G、 NBIot）；4.bluetooth；5.zigbee；6.zwave(433/868); 7.other", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "Ethernet", "val": 1}, {"name": "WIFI", "val": 2}, {"name": "Cellular", "val": 3}, {"name": "bluetooth", "val": 4}, {"name": "zigbee", "val": 5}, {"name": "zwave", "val": 6}, {"name": "other", "val": 7}]},
      {"identifier": "network_type", "name": "当前正在用的网络类型", "descr": "当前正在用的网络类型,0.表示没有网络连接；1.Ethernet（有线）；2.WIFI；3.Cellular(蜂窝网络3G、4G、5G、 NBIot）；4.bluetooth；5.zigbee；6.zwave(433/868); 7.other", "dataType": "enum", "enumValues": [{"name": "表示没有网络连接", "val": 0}, {"name": "Ethernet", "val": 1}, {"name": "WIFI", "val": 2}, {"name": "Cellular", "val": 3}, {"name": "bluetooth", "val": 4}, {"name": "zigbee", "val": 5}, {"name": "zwave", "val": 6}, {"name": "other", "val": 7}]},
      {"identifier": "wifi_ssid", "name": "WIFI SSID", "descr": "WIFI SSID，station模式下配置的SSID；", "dataType": "string"},
      {"identifier": "wifi_password", "name": "SSID的WIFI密码", "descr": "SSID的WIFI密码，连接路由器用；", "dataType": "string"},
      {"identifier": "wifi_ap_ssid", "name": "WIFI BSSID", "descr": "WIFI BSSID，AP模式下的SSID；", "dataType": "string"},
      {"identifier": "wifi_ap_password", "name": "WIFI BSSID密码", "descr": "WIFI BSSID密码,AP连接的密码", "dataType": "string"},
      {"identifier": "wifi_security_type", "name": "WIFI安全类型", "descr": "WIFI安全类型：0.无安全；1.WEP；2.WPA-PSK；3.WPA2-PSK；4.WPA-WPA2-PSK；5.WPA2-Enterprise；6.WPA3-PSK；7.WPA3-Enterprise；8.WPA-WPA2-WPA3-PSK；", "dataType": "enum", "enumValues": [{"name": "WEP", "val": 1}, {"name": "WPA-PSK", "val": 2}, {"name": "WPA2-PSK", "val": 3}, {"name": "WPA-WPA2-PSK", "val": 4}, {"name": "WPA2-Enterprise", "val": 5}, {"name": "WPA3-PSK", "val": 6}, {"name": "WPA3-Enterprise", "val": 7}, {"name": "WPA-WPA2-WPA3-PSK", "val": 8}]},
      {"identifier": "net_mac", "name": "以太网MAC地址", "descr": "以太网MAC地址", "dataType": "string"},
      {"identifier": "net_ip", "name": "以太网IP地址", "descr": "以太网IP地址", "dataType": "string"},
      {"identifier": "net_netmask", "name": "以太网子网掩码", "descr": "以太网子网掩码", "dataType": "string"},
      {"identifier": "net_gateway", "name": "以太网网关", "descr": "以太网网关", "dataType": "string"},
      {"identifier": "net_dns", "name": "以太网DNS服务器", "descr": "以太网DNS服务器", "dataType": "string"},
      {"identifier": "net_dns2", "name": "以太网DNS服务器2", "descr": "以太网DNS服务器2", "dataType": "string"},
      {"identifier": "net_single_strength", "name": "WIFI信号强度", "descr": "WIFI信号强度，0-100 百分比", "dataType": "int"},
      {"identifier": "nat_type", "name": "本地NAT类型", "descr": "本地NAT类型：0.未知；1.公网独立IP；2.锥形(映射与目的无关)；3.锥形(映射与目的地址相关)；4.对称型；", "dataType": "enum", "enumValues": [{"name": "公网独立IP", "val": 1}, {"name": "锥形", "val": 2}, {"name": "锥形", "val": 3}, {"name": "对称型", "val": 4}]},
      {"identifier": "cellular_module", "name": "4G模块型号", "descr": "4G模块型号", "dataType": "string"},
      {"identifier": "cellular_imei", "name": "4G模组IMEI号", "descr": "4G模组IMEI号", "dataType": "string"},
      {"identifier": "cellular_band", "name": "支持的4G频段", "descr": "支持的4G频段，如：[\"B1\",\"B3\",\"B8\",\"B41\"]", "dataType": "array", "elementType": "int", "maxLength": 16},
      {"identifier": "cellular_slot_count", "name": "SIM卡槽数量", "descr": "SIM卡槽数量", "dataType": "int"},
      {"identifier": "cellular_active_slot_id", "name": "当前工作的卡槽", "descr": "当前工作的卡槽", "dataType": "int"},
      {"identifier": "cellular_slot_infos", "name": "cellular_slot_infos", "descr": "cellular_slot_infos", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "slot_id", "name": "卡槽序号ID", "descr": "卡槽序号ID，从0开始", "dataType": "int"}, {"identifier": "slot_status", "name": "卡槽状态", "descr": "卡槽状态：0.未插卡；1.已插卡；2.卡已损坏；", "dataType": "enum", "enumValues": [{"name": "已插卡", "val": 1}, {"name": "卡已损坏", "val": 2}]}, {"identifier": "slot_type", "name": "卡槽类型", "descr": "卡槽类型：0.unknown；1.SIM；2.NFC；3.eSIM；4.USIM；5.CSIM；6.DSIM；7.RUIM；8.other", "dataType": "enum", "enumValues": [{"name": "SIM", "val": 1}, {"name": "NFC", "val": 2}, {"name": "eSIM", "val": 3}, {"name": "USIM", "val": 4}, {"name": "CSIM", "val": 5}, {"name": "DSIM", "val": 6}, {"name": "RUIM", "val": 7}, {"name": "other", "val": 8}]}, {"identifier": "slot_priority", "name": "卡槽优先级", "descr": "卡槽优先级，1～10，数值越低，优先级越高", "dataType": "int"}, {"identifier": "esim_boot_profile_info", "name": "eSIM种子卡配置信息", "descr": "eSIM种子卡配置信息", "dataType": "string"}, {"identifier": "sim_iccid", "name": "SIM卡ICCID", "descr": "SIM卡ICCID", "dataType": "string"}, {"identifier": "sim_imsi", "name": "SIM卡IMSI", "descr": "SIM卡IMSI", "dataType": "string"}, {"identifier": "sim_msisdn", "name": "SIM卡MSISDN", "descr": "SIM卡MSISDN", "dataType": "string"}, {"identifier": "sim_operator_name", "name": "SIM卡运营商名称", "descr": "SIM卡运营商名称", "dataType": "string"}, {"identifier": "sim_plmn", "name": "SIM卡PLMN", "descr": "SIM卡PLMN", "dataType": "string"}, {"identifier": "sim_mccmnc", "name": "SIM卡MCCMNC", "descr": "SIM卡MCCMNC", "dataType": "string"}, {"identifier": "sim_apn_info", "name": "SIM卡APN信息", "descr": "SIM卡APN信息", "dataType": "string"}, {"identifier": "sim_lock_status", "name": "SIM卡锁定状态", "descr": "SIM卡锁定状态：0.未锁定；1.已锁定；", "dataType": "enum", "enumValues": [{"name": "未锁定", "val": 0}, {"name": "已锁定", "val": 1}]}]},
    ]
  },
  {
    module: MOD_NETWORK, capType: 'svc', identifier: "WiFiSettingService", name: "设备WI-FI设置业务能力项",
    params: [
      {"identifier": "wifi_mode", "name": "WIFI模式", "descr": "WIFI模式：1.station；2.ap；3.station+ap；", "dataType": "enum", "enumValues": [{"name": "ap", "val": 2}, {"name": "station+ap", "val": 3}]},
      {"identifier": "wifi_security_type", "name": "WIFI安全类型", "descr": "WIFI安全类型：0.无安全；1.WEP；2.WPA-PSK；3.WPA2-PSK；4.WPA-WPA2-PSK；5.WPA2-Enterprise；6.WPA3-PSK；7.WPA3-Enterprise；8.WPA-WPA2-WPA3-PSK；", "dataType": "enum", "enumValues": [{"name": "WEP", "val": 1}, {"name": "WPA-PSK", "val": 2}, {"name": "WPA2-PSK", "val": 3}, {"name": "WPA-WPA2-PSK", "val": 4}, {"name": "WPA2-Enterprise", "val": 5}, {"name": "WPA3-PSK", "val": 6}, {"name": "WPA3-Enterprise", "val": 7}, {"name": "WPA-WPA2-WPA3-PSK", "val": 8}]},
      {"identifier": "wifi_ssid", "name": "WIFI SSID", "descr": "WIFI SSID，station模式下配置的SSID；", "dataType": "string"},
      {"identifier": "wifi_password", "name": "SSID的WIFI密码", "descr": "SSID的WIFI密码，连接路由器用；", "dataType": "string"},
      {"identifier": "wifi_ap_ssid", "name": "AP模式下的SSID", "descr": "AP模式下的SSID；若是station模式，则无此参数", "dataType": "string"},
      {"identifier": "wifi_ap_password", "name": "AP连接的密码", "descr": "AP连接的密码，若是station模式，则无此参数", "dataType": "string"},
      {"identifier": "wifi_channel", "name": "WIFI信道", "descr": "WIFI信道：1-13，非必须，不传用系统默认；", "dataType": "int"},
    ]
  },
  {
    module: MOD_NETWORK, capType: 'svc', identifier: "CellularSlotSwitchService", name: "设备蜂窝网络工作卡槽切换业务能力项",
    params: [
      {"identifier": "slot_id", "name": "卡槽序号ID", "descr": "卡槽序号ID，从0开始", "dataType": "int"},
    ]
  },
  {
    module: MOD_NETWORK, capType: 'svc', identifier: "CellularSlotAPNService", name: "设备蜂窝网络卡槽APN信息配置业务能力项",
    params: [
      {"identifier": "slot_id", "name": "卡槽序号ID", "descr": "卡槽序号ID，从0开始", "dataType": "int"},
      {"identifier": "apn_info", "name": "SIM卡APN信息", "descr": "SIM卡APN信息", "dataType": "string"},
    ]
  },
  {
    module: MOD_NETWORK, capType: 'svc', identifier: "CellularSlotESIMService", name: "设备蜂窝网络ESIM卡Profile设置业务能力项",
    params: [
      {"identifier": "slot_id", "name": "卡槽序号ID", "descr": "卡槽序号ID，从0开始", "dataType": "int"},
      {"identifier": "esim_profile_info", "name": "eSIM种子卡配置信息", "descr": "eSIM种子卡配置信息,包含ICCID、IMEI、APN等关键信息", "dataType": "string"},
    ]
  },
  {
    module: MOD_NETWORK, capType: 'svc', identifier: "NetworkSwitchService", name: "设备工作网络切换业务能力项",
    params: [
      {"identifier": "network_type", "name": "当前正在用的网络类型", "descr": "当前正在用的网络类型,0.表示没有网络连接；1.Ethernet（有线）；2.WIFI；3.Cellular(蜂窝网络3G、4G、5G、 NBIot）；4.bluetooth；5.zigbee；6.zwave(433/868); 7.other；", "dataType": "enum", "enumValues": [{"name": "表示没有网络连接", "val": 0}, {"name": "Ethernet", "val": 1}, {"name": "WIFI", "val": 2}, {"name": "Cellular", "val": 3}, {"name": "bluetooth", "val": 4}, {"name": "zigbee", "val": 5}, {"name": "zwave", "val": 6}, {"name": "other", "val": 7}]},
    ]
  },
  {
    module: MOD_NETWORK, capType: 'svc', identifier: "WiFiScanService", name: "搜索周边WIFI业务能力项",
    params: [
      {"identifier": "scan_filter_flag", "name": "搜索过滤标记", "descr": "搜索过滤标记：0.不过滤；1.过滤；过滤SSID名称中为设备热点的WIFI", "dataType": "enum", "enumValues": [{"name": "不过滤", "val": 0}, {"name": "过滤", "val": 1}]},
      {"identifier": "scan_time", "name": "扫描时间长度", "descr": "扫描时间长度，单位秒，扫描10秒确定结果，若扫描时间过短，则可能无法获取到WIFI列表；", "dataType": "int"},
      {"identifier": "wifi_count", "name": "WIFI列表数量", "descr": "WIFI列表数量", "dataType": "int"},
      {"identifier": "wifi_list", "name": "wifi_list", "descr": "wifi_list", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "ssid", "name": "WIFI SSID", "descr": "WIFI SSID", "dataType": "string"}, {"identifier": "single_strength", "name": "WIFI信号强度", "descr": "WIFI信号强度，单位dBm", "dataType": "int"}, {"identifier": "band", "name": "WIFI频段", "descr": "WIFI频段：0.2.4G；1.5.8G；2.6G；3.60G；4.60G+；5.other", "dataType": "enum", "enumValues": [{"name": "5.8G", "val": 1}, {"name": "6G", "val": 2}, {"name": "60G", "val": 3}, {"name": "60G+", "val": 4}, {"name": "other", "val": 5}]}, {"identifier": "channel", "name": "WIFI信道", "descr": "WIFI信道：1-13", "dataType": "int"}, {"identifier": "security_type", "name": "WIFI安全类型", "descr": "WIFI安全类型：0.无安全；1.WEP；2.WPA-PSK；3.WPA2-PSK；4.WPA-WPA2-PSK；5.WPA2-Enterprise；6.WPA3-PSK；7.WPA3-Enterprise；8.WPA-WPA2-WPA3-PSK；", "dataType": "enum", "enumValues": [{"name": "WEP", "val": 1}, {"name": "WPA-PSK", "val": 2}, {"name": "WPA2-PSK", "val": 3}, {"name": "WPA-WPA2-PSK", "val": 4}, {"name": "WPA2-Enterprise", "val": 5}, {"name": "WPA3-PSK", "val": 6}, {"name": "WPA3-Enterprise", "val": 7}, {"name": "WPA-WPA2-WPA3-PSK", "val": 8}]}]},
    ]
  },
  {
    module: MOD_RECORD, capType: 'prop', identifier: "LocalRecordProperty", name: "本地录像能力项",
    params: [
      {"identifier": "record_stream_count", "name": "录制码流数量", "descr": "录制码流数量；与 record_stream_list 长度必须一致，不一致整包拒绝", "dataType": "int"},
      {"identifier": "record_stream_list", "name": "录制码流列表", "descr": "录制码流列表，每项为 (capture_stream_id, encode_stream_id) 二元组；同一二元组不可重复", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "capture_stream_id", "name": "采集码流 ID", "descr": "采集码流 ID，从 0 开始", "dataType": "int"}, {"identifier": "encode_stream_id", "name": "该采集码流下的编码码流 ID", "descr": "该采集码流下的编码码流 ID，从 0 开始；同一采集流可列多个编码流", "dataType": "int"}]},
      {"identifier": "record_switch", "name": "手动录像开关", "descr": "手动录像开关，按采集流维度；作用于该采集流在 record_stream_list 中列出的全部编码流", "dataType": "struct", "fields": [{"identifier": "0", "name": "0", "descr": "0", "dataType": "string"}]},
      {"identifier": "record_type", "name": "0 关闭自动录像", "descr": "0 关闭自动录像；1 仅事件；2 定时/全天；3 事件+定时（按位或）4 设备唤醒期间全时录像(唤醒期间录制不阻止休眠)", "dataType": "int"},
      {"identifier": "event_record_sec", "name": "事件录像默认时长", "descr": "事件录像默认时长（秒），从事件触发时刻起算；0 表示持续到事件结束；事件策略动作可覆盖", "dataType": "int"},
      {"identifier": "pre_record_sec", "name": "事件预录默认秒数", "descr": "事件预录默认秒数；事件策略动作可覆盖", "dataType": "int"},
      {"identifier": "lifecycle", "name": "lifecycle", "descr": "lifecycle", "dataType": "struct", "fields": [{"identifier": "video_days", "name": "本地视频保留天数", "descr": "本地视频保留天数；0 表示关闭按天老化", "dataType": "int"}, {"identifier": "event_days", "name": "本地事件记录保留天数", "descr": "本地事件记录保留天数；0 表示关闭按天老化", "dataType": "int"}, {"identifier": "overwrite_enable", "name": "0 空间耗尽后停止录像并上报空间不足", "descr": "0 空间耗尽后停止录像并上报空间不足；1 按最旧数据循环覆盖", "dataType": "int"}, {"identifier": "space_watermark", "name": "**剩余空间水位百分比**", "descr": "**剩余空间水位百分比**：剩余空间低于该值时清理最旧数据；0 表示关闭水位清理", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_RECORD, capType: 'prop', identifier: "LocalPictureProperty", name: "本地抓图能力项",
    params: [
      {"identifier": "picture_enable", "name": "本地自动抓图开关", "descr": "本地自动抓图开关；0 停止定时抓图与事件联动抓图，不影响 RecordSnapshotService 显式抓图", "dataType": "int"},
      {"identifier": "picture_days", "name": "本地图片保留天数", "descr": "本地图片保留天数；0 表示关闭按天老化", "dataType": "int"},
      {"identifier": "picture_format", "name": "本地抓图存储格式", "descr": "本地抓图存储格式；jpeg 为单张文件，hmp 为聚合文件", "dataType": "string"},
      {"identifier": "timing_period_sec", "name": "定时抓图周期", "descr": "定时抓图周期（秒），0 表示关闭；不属于录像计划", "dataType": "int"},
    ]
  },
  {
    module: MOD_RECORD, capType: 'prop', identifier: "CloudRecordProperty", name: "云录像能力项",
    params: [
      {"identifier": "record_stream_count", "name": "云存录制码流数量", "descr": "云存录制码流数量；与 record_stream_list 长度必须一致", "dataType": "int"},
      {"identifier": "record_stream_list", "name": "云存录制码流列表", "descr": "云存录制码流列表，语义同 1.10.1", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "capture_stream_id", "name": "capture_stream_id", "descr": "capture_stream_id", "dataType": "int"}, {"identifier": "encode_stream_id", "name": "encode_stream_id", "descr": "encode_stream_id", "dataType": "int"}]},
      {"identifier": "record_type", "name": "0 不支持/未订阅", "descr": "0 不支持/未订阅；1 事件云存；2 全天/计划云存；云侧不定义 3", "dataType": "int"},
      {"identifier": "storage_days", "name": "云存储时长", "descr": "云存储时长（天），云存时长唯一来源；0 表示无云存，云策略不生效", "dataType": "int"},
      {"identifier": "event_record_sec", "name": "事件云存默认时长", "descr": "事件云存默认时长（秒），从事件触发时刻起算；0 表示持续到事件结束；事件策略动作可覆盖", "dataType": "int"},
    ]
  },
  {
    module: MOD_RECORD, capType: 'prop', identifier: "RecordStatusProperty", name: "录像状态能力项",
    params: [
      {"identifier": "local_record_status", "name": "本地录像状态", "descr": "本地录像状态：0 没有录像任务；1 录像中；2 未录像；3 录像失败", "dataType": "int"},
      {"identifier": "record_error_code", "name": "本地错误码", "descr": "本地错误码：0 无错误；1 录像失败；2 SD 卡存储错误；3 SD 卡空间不足", "dataType": "int"},
      {"identifier": "cloud_record_status", "name": "云录像状态", "descr": "云录像状态：0 没有录像任务；1 录像中；2 未录像；3 录像失败", "dataType": "int"},
      {"identifier": "cloud_record_error_code", "name": "云错误码", "descr": "云错误码：0 无错误；1 录像失败；2 云存储连接超时；3 云存储存储超时；4 云存储鉴权失败", "dataType": "int"},
    ]
  },
  {
    module: MOD_RECORD, capType: 'svc', identifier: "RecordService", name: "录像能力业务能力项",
    params: [
      {"identifier": "record_mode", "name": "录像模式位掩码", "descr": "录像模式位掩码：1 计划；2 事件；4 手动", "dataType": "int"},
      {"identifier": "record_streamid", "name": "手动录像码流", "descr": "手动录像码流，主/次/中码流", "dataType": "int"},
      {"identifier": "record_data_format", "name": "1 码流", "descr": "1 码流；2 I 帧；3 JPEG；4 GIF；5 私有格式", "dataType": "int"},
      {"identifier": "record_data_interval", "name": "数据间隔", "descr": "数据间隔，仅 I 帧/JPEG 有效，单位毫秒", "dataType": "int"},
      {"identifier": "pre_record_time", "name": "预录时长", "descr": "预录时长，单位秒", "dataType": "int"},
      {"identifier": "record_duration", "name": "录像时长", "descr": "录像时长，单位秒", "dataType": "int"},
    ]
  },
  {
    module: MOD_RECORD, capType: 'policy', identifier: "LocalScheduleRecordPolicy", name: "定时录像策略定义",
    params: [
      {"identifier": "policy_count", "name": "策略数量", "descr": "策略数量；与 policy_list 长度必须一致", "dataType": "int"},
      {"identifier": "policy_list", "name": "策略列表", "descr": "策略列表；全量同步时整体替换，空列表清空该类型全部策略", "dataType": "array", "elementType": "struct", "maxLength": 15, "fields": [{"identifier": "policy_id", "name": "策略编号", "descr": "策略编号，按平台编号字符串下发；缺省时设备按列表序号补默认值", "dataType": "string"}, {"identifier": "policy_type", "name": "定时策略固定为 \"schedule\"", "descr": "定时策略固定为 \"schedule\"，必须与能力项匹配", "dataType": "string"}, {"identifier": "policy_name", "name": "策略名称", "descr": "策略名称", "dataType": "string"}, {"identifier": "policy_enable", "name": "0 禁用", "descr": "0 禁用；1 使用", "dataType": "int"}, {"identifier": "policy_priority", "name": "数值越小优先级越高", "descr": "数值越小优先级越高", "dataType": "int"}, {"identifier": "policy_schedule", "name": "时间条件", "descr": "时间条件", "dataType": "struct", "fields": [{"identifier": "schedule_count", "name": "时间段数量", "descr": "时间段数量；与 schedule_list 长度必须一致", "dataType": "int"}, {"identifier": "schedule_list", "name": "时间段列表", "descr": "时间段列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "schedule_id", "name": "时间段 ID", "descr": "时间段 ID，同一策略内唯一", "dataType": "int"}, {"identifier": "schedule_name", "name": "时间段名称", "descr": "时间段名称", "dataType": "string"}, {"identifier": "schedule_type", "name": "0 单次", "descr": "0 单次；1 循环；2 永久；录像建议 1", "dataType": "int"}, {"identifier": "schedule_enable", "name": "时间段是否启用", "descr": "时间段是否启用", "dataType": "int"}, {"identifier": "schedule_weekday", "name": "7 位掩码", "descr": "7 位掩码，bit0=周一 … bit6=周日；127 表示每天", "dataType": "int"}, {"identifier": "schedule_starttime", "name": "开始时间", "descr": "开始时间，UTC 当天秒数", "dataType": "int"}, {"identifier": "schedule_endtime", "name": "结束时间", "descr": "结束时间，UTC 当天秒数；不得与开始时间相同；大于开始时间表示同日时段，小于开始时间表示跨零点", "dataType": "int"}]}]}, {"identifier": "policy_condition", "name": "定时策略不使用", "descr": "定时策略不使用；如模板携带，设备忽略", "dataType": "struct", "fields": [{"identifier": "logic", "name": "logic", "descr": "logic", "dataType": "int"}, {"identifier": "events", "name": "events", "descr": "events", "dataType": "array", "elementType": "int", "maxLength": 16}]}, {"identifier": "policy_services", "name": "策略动作列表", "descr": "策略动作列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "service_id", "name": "录像动作能力项 ID", "descr": "录像动作能力项 ID", "dataType": "string"}, {"identifier": "service_param", "name": "该 Service 的参数", "descr": "该 Service 的参数", "dataType": "struct", "fields": [{"identifier": "record", "name": "0 保留策略但不启动录像", "descr": "0 保留策略但不启动录像；1 启动", "dataType": "int"}, {"identifier": "pre_record_sec", "name": "预录秒数", "descr": "预录秒数；覆盖属性默认值", "dataType": "int"}, {"identifier": "record_duration", "name": "定时策略固定为 0", "descr": "定时策略固定为 0，表示持续到时段结束", "dataType": "int"}, {"identifier": "post_record_sec", "name": "定时策略不使用", "descr": "定时策略不使用，固定 0", "dataType": "int"}, {"identifier": "record_interval", "name": "两次录像最小间隔", "descr": "两次录像最小间隔（秒）；0 表示不限制", "dataType": "int"}]}]}]},
    ]
  },
  {
    module: MOD_RECORD, capType: 'policy', identifier: "CloudScheduleRecordPolicy", name: "定时录像策略定义",
    params: [
      {"identifier": "policy_count", "name": "策略数量", "descr": "策略数量；与 policy_list 长度必须一致", "dataType": "int"},
      {"identifier": "policy_list", "name": "策略列表", "descr": "策略列表；全量同步时整体替换，空列表清空该类型全部策略", "dataType": "array", "elementType": "struct", "maxLength": 15, "fields": [{"identifier": "policy_id", "name": "策略编号", "descr": "策略编号，按平台编号字符串下发；缺省时设备按列表序号补默认值", "dataType": "string"}, {"identifier": "policy_type", "name": "定时策略固定为 \"schedule\"", "descr": "定时策略固定为 \"schedule\"，必须与能力项匹配", "dataType": "string"}, {"identifier": "policy_name", "name": "策略名称", "descr": "策略名称", "dataType": "string"}, {"identifier": "policy_enable", "name": "0 禁用", "descr": "0 禁用；1 使用", "dataType": "int"}, {"identifier": "policy_priority", "name": "数值越小优先级越高", "descr": "数值越小优先级越高", "dataType": "int"}, {"identifier": "policy_schedule", "name": "时间条件", "descr": "时间条件", "dataType": "struct", "fields": [{"identifier": "schedule_count", "name": "时间段数量", "descr": "时间段数量；与 schedule_list 长度必须一致", "dataType": "int"}, {"identifier": "schedule_list", "name": "时间段列表", "descr": "时间段列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "schedule_id", "name": "时间段 ID", "descr": "时间段 ID，同一策略内唯一", "dataType": "int"}, {"identifier": "schedule_name", "name": "时间段名称", "descr": "时间段名称", "dataType": "string"}, {"identifier": "schedule_type", "name": "0 单次", "descr": "0 单次；1 循环；2 永久；录像建议 1", "dataType": "int"}, {"identifier": "schedule_enable", "name": "时间段是否启用", "descr": "时间段是否启用", "dataType": "int"}, {"identifier": "schedule_weekday", "name": "7 位掩码", "descr": "7 位掩码，bit0=周一 … bit6=周日；127 表示每天", "dataType": "int"}, {"identifier": "schedule_starttime", "name": "开始时间", "descr": "开始时间，UTC 当天秒数", "dataType": "int"}, {"identifier": "schedule_endtime", "name": "结束时间", "descr": "结束时间，UTC 当天秒数；不得与开始时间相同；大于开始时间表示同日时段，小于开始时间表示跨零点", "dataType": "int"}]}]}, {"identifier": "policy_condition", "name": "定时策略不使用", "descr": "定时策略不使用；如模板携带，设备忽略", "dataType": "struct", "fields": [{"identifier": "logic", "name": "logic", "descr": "logic", "dataType": "int"}, {"identifier": "events", "name": "events", "descr": "events", "dataType": "array", "elementType": "int", "maxLength": 16}]}, {"identifier": "policy_services", "name": "策略动作列表", "descr": "策略动作列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "service_id", "name": "录像动作能力项 ID", "descr": "录像动作能力项 ID", "dataType": "string"}, {"identifier": "service_param", "name": "该 Service 的参数", "descr": "该 Service 的参数", "dataType": "struct", "fields": [{"identifier": "record", "name": "0 保留策略但不启动录像", "descr": "0 保留策略但不启动录像；1 启动", "dataType": "int"}, {"identifier": "pre_record_sec", "name": "预录秒数", "descr": "预录秒数；覆盖属性默认值", "dataType": "int"}, {"identifier": "record_duration", "name": "定时策略固定为 0", "descr": "定时策略固定为 0，表示持续到时段结束", "dataType": "int"}, {"identifier": "post_record_sec", "name": "定时策略不使用", "descr": "定时策略不使用，固定 0", "dataType": "int"}, {"identifier": "record_interval", "name": "两次录像最小间隔", "descr": "两次录像最小间隔（秒）；0 表示不限制", "dataType": "int"}]}]}]},
    ]
  },
  {
    module: MOD_RECORD, capType: 'policy', identifier: "LocalEventRecordPolicy", name: "事件录像策略定义",
    params: [
      {"identifier": "policy_count", "name": "策略数量", "descr": "策略数量；与 policy_list 长度必须一致", "dataType": "int"},
      {"identifier": "policy_list", "name": "策略列表", "descr": "策略列表；全量同步时整体替换，空列表清空该类型全部策略", "dataType": "array", "elementType": "struct", "maxLength": 13, "fields": [{"identifier": "policy_id", "name": "策略编号", "descr": "策略编号；缺省时设备按列表序号补默认值", "dataType": "string"}, {"identifier": "policy_type", "name": "事件策略固定为 \"event\"", "descr": "事件策略固定为 \"event\"，必须与能力项匹配", "dataType": "string"}, {"identifier": "policy_name", "name": "策略名称", "descr": "策略名称", "dataType": "string"}, {"identifier": "policy_enable", "name": "0 禁用", "descr": "0 禁用；1 使用", "dataType": "int"}, {"identifier": "policy_priority", "name": "数值越小优先级越高", "descr": "数值越小优先级越高", "dataType": "int"}, {"identifier": "policy_schedule", "name": "事件策略不使用", "descr": "事件策略不使用；如模板携带，设备忽略", "dataType": "struct"}, {"identifier": "policy_condition", "name": "事件条件", "descr": "事件条件", "dataType": "struct", "fields": [{"identifier": "logic", "name": "0 NOT", "descr": "0 NOT；1 AND；2 OR", "dataType": "int"}, {"identifier": "events", "name": "平台事件定义清单中的事件 ID", "descr": "平台事件定义清单中的事件 ID，单个 ID 最大 47 字节，同一策略内不重复", "dataType": "array", "elementType": "string", "maxLength": 16}]}, {"identifier": "policy_services", "name": "策略动作列表", "descr": "策略动作列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "service_id", "name": "录像动作能力项 ID", "descr": "录像动作能力项 ID", "dataType": "string"}, {"identifier": "service_param", "name": "该 Service 的参数", "descr": "该 Service 的参数", "dataType": "struct", "fields": [{"identifier": "record", "name": "0 保留策略但不启动录像", "descr": "0 保留策略但不启动录像；1 启动", "dataType": "int"}, {"identifier": "pre_record_sec", "name": "预录秒数", "descr": "预录秒数；覆盖属性默认值", "dataType": "int"}, {"identifier": "record_duration", "name": "事件录像时长", "descr": "事件录像时长；0 表示跟随事件结束或回退到属性 event_record_sec", "dataType": "int"}, {"identifier": "post_record_sec", "name": "事件结束后延时停录秒数", "descr": "事件结束后延时停录秒数；仅当策略 record_duration=0 且未使用属性 event_record_sec 时生效", "dataType": "int"}, {"identifier": "record_interval", "name": "两次录像最小间隔", "descr": "两次录像最小间隔（秒）；0 表示不限制", "dataType": "int"}]}]}]},
    ]
  },
  {
    module: MOD_RECORD, capType: 'policy', identifier: "CloudEventRecordPolicy", name: "事件录像策略定义",
    params: [
      {"identifier": "policy_count", "name": "策略数量", "descr": "策略数量；与 policy_list 长度必须一致", "dataType": "int"},
      {"identifier": "policy_list", "name": "策略列表", "descr": "策略列表；全量同步时整体替换，空列表清空该类型全部策略", "dataType": "array", "elementType": "struct", "maxLength": 13, "fields": [{"identifier": "policy_id", "name": "策略编号", "descr": "策略编号；缺省时设备按列表序号补默认值", "dataType": "string"}, {"identifier": "policy_type", "name": "事件策略固定为 \"event\"", "descr": "事件策略固定为 \"event\"，必须与能力项匹配", "dataType": "string"}, {"identifier": "policy_name", "name": "策略名称", "descr": "策略名称", "dataType": "string"}, {"identifier": "policy_enable", "name": "0 禁用", "descr": "0 禁用；1 使用", "dataType": "int"}, {"identifier": "policy_priority", "name": "数值越小优先级越高", "descr": "数值越小优先级越高", "dataType": "int"}, {"identifier": "policy_schedule", "name": "事件策略不使用", "descr": "事件策略不使用；如模板携带，设备忽略", "dataType": "struct"}, {"identifier": "policy_condition", "name": "事件条件", "descr": "事件条件", "dataType": "struct", "fields": [{"identifier": "logic", "name": "0 NOT", "descr": "0 NOT；1 AND；2 OR", "dataType": "int"}, {"identifier": "events", "name": "平台事件定义清单中的事件 ID", "descr": "平台事件定义清单中的事件 ID，单个 ID 最大 47 字节，同一策略内不重复", "dataType": "array", "elementType": "string", "maxLength": 16}]}, {"identifier": "policy_services", "name": "策略动作列表", "descr": "策略动作列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "service_id", "name": "录像动作能力项 ID", "descr": "录像动作能力项 ID", "dataType": "string"}, {"identifier": "service_param", "name": "该 Service 的参数", "descr": "该 Service 的参数", "dataType": "struct", "fields": [{"identifier": "record", "name": "0 保留策略但不启动录像", "descr": "0 保留策略但不启动录像；1 启动", "dataType": "int"}, {"identifier": "pre_record_sec", "name": "预录秒数", "descr": "预录秒数；覆盖属性默认值", "dataType": "int"}, {"identifier": "record_duration", "name": "事件录像时长", "descr": "事件录像时长；0 表示跟随事件结束或回退到属性 event_record_sec", "dataType": "int"}, {"identifier": "post_record_sec", "name": "事件结束后延时停录秒数", "descr": "事件结束后延时停录秒数；仅当策略 record_duration=0 且未使用属性 event_record_sec 时生效", "dataType": "int"}, {"identifier": "record_interval", "name": "两次录像最小间隔", "descr": "两次录像最小间隔（秒）；0 表示不限制", "dataType": "int"}]}]}]},
    ]
  },
  {
    module: MOD_RECORD, capType: 'prop', identifier: "CloudPictureProperty", name: "云图片能力项",
    params: [
      {"identifier": "picture_enable", "name": "云图片总开关", "descr": "云图片总开关；0 时设备不上传事件/手动抓图", "dataType": "int"},
      {"identifier": "storage_days", "name": "云图片保留天数", "descr": "云图片保留天数；0 等价关闭，云图片策略不生效", "dataType": "int"},
      {"identifier": "picture_format", "name": "云端图片格式", "descr": "云端图片格式；private 为设备私有格式，原样上传、不注入 EXIF，配合 S3 私有桶/私有对象使用", "dataType": "string"},
    ]
  },
  {
    module: MOD_WORKMODE, capType: 'prop', identifier: "WorkModeProperty", name: "工作模式参数定义能力项",
    params: [
      {"identifier": "work_mode_count", "name": "支持的工作模式数量", "descr": "支持的工作模式数量；", "dataType": "int"},
      {"identifier": "current_work_mode_id", "name": "当前工作模式ID", "descr": "当前工作模式ID", "dataType": "int"},
      {"identifier": "work_mode_list", "name": "work_mode_list", "descr": "work_mode_list", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "work_mode_id", "name": "工作模式ID", "descr": "工作模式ID", "dataType": "int"}, {"identifier": "work_mode_name", "name": "工作模式名称", "descr": "工作模式名称", "dataType": "string"}, {"identifier": "work_mode_param", "name": "设备工作模式自定义的参数配置项", "descr": "设备工作模式自定义的参数配置项，只做透传，不做任何处理；", "dataType": "struct"}]},
    ]
  },
  {
    module: MOD_WORKMODE, capType: 'svc', identifier: "WorkModeSwitchService", name: "工作模式切换业务能力项",
    params: [
      {"identifier": "work_mode_id", "name": "切换后的工作模式ID", "descr": "切换后的工作模式ID", "dataType": "int"},
    ]
  },
  {
    module: MOD_WORKMODE, capType: 'policy', identifier: "AOVWorkModeSwitchPolicy", name: "AOV工作模式切换策略",
    params: [
      {"identifier": "policy_id", "name": "策略ID", "descr": "策略ID，编号；", "dataType": "string"},
      {"identifier": "policy_type", "name": "策略类型", "descr": "策略类型；", "dataType": "string"},
      {"identifier": "policy_name", "name": "策略名称", "descr": "策略名称", "dataType": "string"},
      {"identifier": "policy_enable", "name": "0.禁用", "descr": "0.禁用；1.使用", "dataType": "enum", "enumValues": [{"name": "禁用", "val": 0}, {"name": "使用", "val": 1}]},
      {"identifier": "policy_priority", "name": "策略优先级", "descr": "策略优先级，1～10，数值越低，优先级越高", "dataType": "int"},
      {"identifier": "policy_condition", "name": "当事件event_id1和event_id2同时发生时", "descr": "当事件event_id1和event_id2同时发生时，触发策略；", "dataType": "struct", "fields": [{"identifier": "logic", "name": "0.NOT", "descr": "0.NOT;1.AND;2.OR;", "dataType": "enum", "enumValues": [{"name": "NOT", "val": 0}, {"name": "AND", "val": 1}, {"name": "OR", "val": 2}]}, {"identifier": "events", "name": "events", "descr": "events", "dataType": "array", "elementType": "string", "maxLength": 16}]},
      {"identifier": "policy_services", "name": "策略动作", "descr": "策略动作，一个策略可以有多个动作，每个动作是某个能力项的操作；", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "service_key", "name": "策略动作", "descr": "策略动作，一个策略可以有多个动作，每个动作是某个能力项的操作；", "dataType": "string"}, {"identifier": "service_param", "name": "Service能力项ID", "descr": "Service能力项ID", "dataType": "struct", "fields": [{"identifier": "work_mode_id", "name": "Service能力项ID", "descr": "Service能力项ID", "dataType": "int"}]}]},
    ]
  },
  {
    module: MOD_LIGHT, capType: 'prop', identifier: "LightProperty", name: "设备灯光参数定义能力项",
    params: [
      {"identifier": "light_count", "name": "设备拥有的灯光数量", "descr": "设备拥有的灯光数量", "dataType": "int"},
      {"identifier": "light_list", "name": "light_list", "descr": "light_list", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "light_id", "name": "灯光ID", "descr": "灯光ID", "dataType": "int"}, {"identifier": "light_name", "name": "灯光名称", "descr": "灯光名称", "dataType": "string"}, {"identifier": "light_enable", "name": "灯光是否启用", "descr": "灯光是否启用：0.不启用；1.启用", "dataType": "enum", "enumValues": [{"name": "不启用", "val": 0}, {"name": "启用", "val": 1}]}, {"identifier": "light_type", "name": "灯光类型", "descr": "灯光类型：1.indicator:指示灯；2.irlight：红外补光灯；3.whitelight：白光补光灯；4.duallight：双光补光灯；5.warmlight：暖光灯；6.rgblight：RGB氛围灯；7.backlight:背光灯；8.warninglight:警示灯；9.customlight:自定义灯光；", "dataType": "enum", "enumValues": [{"name": "irlight：红外补光灯", "val": 2}, {"name": "whitelight：白光补光灯", "val": 3}, {"name": "duallight：双光补光灯", "val": 4}, {"name": "warmlight：暖光灯", "val": 5}, {"name": "rgblight：RGB氛围灯", "val": 6}, {"name": "backlight:背光灯", "val": 7}, {"name": "warninglight:警示灯", "val": 8}, {"name": "customlight:自定义灯光", "val": 9}]}, {"identifier": "light_mode_ability", "name": "支持的灯光模式", "descr": "支持的灯光模式（数组枚举）：1.off；2.on；4.auto；8.breath；16.flash", "dataType": "array", "elementType": "int", "maxLength": 16, "enumValues": [{"name": "off", "val": 1}, {"name": "on", "val": 2}, {"name": "auto", "val": 4}, {"name": "breath", "val": 8}, {"name": "flash", "val": 16}]}, {"identifier": "light_mode", "name": "灯光模式", "descr": "灯光模式：1.off:关闭；2.on:打开；4.auto:自动（例如红外、双光、警告灯自动触发时打开/关闭）；8.breath:呼吸（定时呼吸闪烁）；16.flash:闪光灯（曝光）；", "dataType": "enum", "enumValues": [{"name": "on:打开", "val": 2}, {"name": "auto:自动", "val": 4}, {"name": "breath:呼吸", "val": 8}, {"name": "flash:闪光灯", "val": 16}]}, {"identifier": "light_duration", "name": "持续时长", "descr": "持续时长，单位秒；0为持续；", "dataType": "int"}, {"identifier": "brightness", "name": "亮度值", "descr": "亮度值，0～100；100最亮", "dataType": "int"}, {"identifier": "colortemp", "name": "色温值", "descr": "色温值,单位K，2700～6500K", "dataType": "int"}, {"identifier": "color_mode", "name": "0.没有颜色", "descr": "0.没有颜色；1.RGB；2.HSV；3.CCT；4.Preset;", "dataType": "enum", "enumValues": [{"name": "没有颜色", "val": 0}, {"name": "RGB", "val": 1}, {"name": "HSV", "val": 2}, {"name": "CCT", "val": 3}, {"name": "Preset", "val": 4}]}, {"identifier": "color_rgb", "name": "RGB颜色值", "descr": "RGB颜色值，RRGGBB格式，RR为红色值，GG为绿色值，BB为蓝色值，00～FF；", "dataType": "string"}, {"identifier": "color_hsv", "name": "HSV颜色值", "descr": "HSV颜色值，HH为色调值，SS为饱和度值，VV为明度值，00～FF；", "dataType": "string"}, {"identifier": "flash_count", "name": "闪烁次数", "descr": "闪烁次数，0为无限次；", "dataType": "int"}, {"identifier": "flash_interval", "name": "闪烁间隔", "descr": "闪烁间隔，单位秒；", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_LIGHT, capType: 'svc', identifier: "LightSwitchService", name: "灯光切换业务能力项",
    params: [
      {"identifier": "light_id", "name": "要切换的灯光ID", "descr": "要切换的灯光ID", "dataType": "int"},
      {"identifier": "light_enable", "name": "灯光是否启用", "descr": "灯光是否启用：0.不启用；1.启用", "dataType": "enum", "enumValues": [{"name": "不启用", "val": 0}, {"name": "启用", "val": 1}]},
      {"identifier": "light_mode", "name": "灯光模式", "descr": "灯光模式：0.off:关闭；1.on:打开；2.auto:自动（例如红外、双光、警告灯自动触发时打开/关闭）；3.breath:呼吸（定时呼吸闪烁）；4.flash:闪光灯（曝光）；", "dataType": "enum", "enumValues": [{"name": "on:打开", "val": 1}, {"name": "auto:自动", "val": 2}, {"name": "breath:呼吸", "val": 3}, {"name": "flash:闪光灯", "val": 4}]},
      {"identifier": "light_duration", "name": "持续时长", "descr": "持续时长，单位秒；0为持续；", "dataType": "int"},
      {"identifier": "brightness", "name": "亮度值", "descr": "亮度值，0～100；100最亮", "dataType": "int"},
      {"identifier": "colortemp", "name": "色温值", "descr": "色温值,单位K，2700～6500K", "dataType": "int"},
      {"identifier": "color_mode", "name": "0.没有颜色", "descr": "0.没有颜色；1.RGB；2.HSV；3.CCT；4.Preset;", "dataType": "enum", "enumValues": [{"name": "没有颜色", "val": 0}, {"name": "RGB", "val": 1}, {"name": "HSV", "val": 2}, {"name": "CCT", "val": 3}, {"name": "Preset", "val": 4}]},
      {"identifier": "color_rgb", "name": "RGB颜色值", "descr": "RGB颜色值，RRGGBB格式，RR为红色值，GG为绿色值，BB为蓝色值，00～FF；", "dataType": "string"},
      {"identifier": "color_hsv", "name": "HSV颜色值", "descr": "HSV颜色值，HH为色调值，SS为饱和度值，VV为明度值，00～FF；", "dataType": "string"},
      {"identifier": "flash_count", "name": "闪烁次数", "descr": "闪烁次数，0为无限次；", "dataType": "int"},
      {"identifier": "flash_interval", "name": "闪烁间隔", "descr": "闪烁间隔，单位秒；", "dataType": "int"},
    ]
  },
  {
    module: MOD_LIGHT, capType: 'prop', identifier: "LightModeProperty", name: "灯光模式参数定义能力项",
    params: [
      {"identifier": "light_mode_count", "name": "支持的灯光模式数量", "descr": "支持的灯光模式数量", "dataType": "int"},
      {"identifier": "light_current_mode", "name": "灯光当前模式", "descr": "灯光当前模式", "dataType": "int"},
      {"identifier": "light_mode_list", "name": "light_mode_list", "descr": "light_mode_list", "dataType": "array", "elementType": "struct", "maxLength": 11, "fields": [{"identifier": "light_mode_id", "name": "灯光模式ID", "descr": "灯光模式ID", "dataType": "int"}, {"identifier": "light_mode_name", "name": "灯光模式名称", "descr": "灯光模式名称", "dataType": "string"}, {"identifier": "light_mode_param", "name": "灯光模式名称", "descr": "灯光模式名称", "dataType": "struct", "fields": [{"identifier": "light_switch_services", "name": "light_switch_services", "descr": "light_switch_services", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "light_id", "name": "要切换的灯光ID", "descr": "要切换的灯光ID", "dataType": "int"}, {"identifier": "light_enable", "name": "灯光是否启用", "descr": "灯光是否启用：0.不启用；1.启用", "dataType": "enum", "enumValues": [{"name": "不启用", "val": 0}, {"name": "启用", "val": 1}]}, {"identifier": "light_mode", "name": "灯光模式", "descr": "灯光模式：0.off:关闭；1.on:打开；2.auto:自动（例如红外、双光、警告灯自动触发时打开/关闭）；3.breath:呼吸（定时呼吸闪烁）；4.flash:闪光灯（曝光）；", "dataType": "enum", "enumValues": [{"name": "on:打开", "val": 1}, {"name": "auto:自动", "val": 2}, {"name": "breath:呼吸", "val": 3}, {"name": "flash:闪光灯", "val": 4}]}, {"identifier": "light_duration", "name": "持续时长", "descr": "持续时长，单位秒；0为持续；", "dataType": "int"}, {"identifier": "brightness", "name": "亮度值", "descr": "亮度值，0～100；100最亮", "dataType": "int"}, {"identifier": "colortemp", "name": "色温值", "descr": "色温值,单位K，2700～6500K", "dataType": "int"}, {"identifier": "color_mode", "name": "0.没有颜色", "descr": "0.没有颜色；1.RGB；2.HSV；3.CCT；4.Preset;", "dataType": "enum", "enumValues": [{"name": "没有颜色", "val": 0}, {"name": "RGB", "val": 1}, {"name": "HSV", "val": 2}, {"name": "CCT", "val": 3}, {"name": "Preset", "val": 4}]}, {"identifier": "color_rgb", "name": "RGB颜色值", "descr": "RGB颜色值，RRGGBB格式，RR为红色值，GG为绿色值，BB为蓝色值，00～FF；", "dataType": "string"}, {"identifier": "color_hsv", "name": "HSV颜色值", "descr": "HSV颜色值，HH为色调值，SS为饱和度值，VV为明度值，00～FF；", "dataType": "string"}, {"identifier": "flash_count", "name": "闪烁次数", "descr": "闪烁次数，0为无限次；", "dataType": "int"}, {"identifier": "flash_interval", "name": "闪烁间隔", "descr": "闪烁间隔，单位秒；", "dataType": "int"}]}]}]},
    ]
  },
  {
    module: MOD_LIGHT, capType: 'svc', identifier: "LightModeSwitchService", name: "灯光模式切换业务能力项",
    params: [
      {"identifier": "light_mode_id", "name": "要切换的灯光模式ID", "descr": "要切换的灯光模式ID", "dataType": "int"},
    ]
  },
  {
    module: MOD_ALGO, capType: 'prop', identifier: "AlgorithmProperty", name: "设备算法能力定义能力项",
    params: [
      {"identifier": "algorithm_count", "name": "支持的算法能力数量", "descr": "支持的算法能力数量", "dataType": "int"},
      {"identifier": "algorithm_running_count", "name": "支持同时工作的算法数", "descr": "支持同时工作的算法数；", "dataType": "int"},
      {"identifier": "algorithm_enabled_count", "name": "当前启用的算法数", "descr": "当前启用的算法数；", "dataType": "int"},
      {"identifier": "algorithm_list", "name": "algorithm_list", "descr": "algorithm_list", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "algorithm_id", "name": "算法ID", "descr": "算法ID,平台定义，唯一；", "dataType": "string"}, {"identifier": "algorithm_name", "name": "算法名称", "descr": "算法名称", "dataType": "string"}, {"identifier": "algorithm_enable", "name": "算法是否可用", "descr": "算法是否可用：0.不可用/1.可用；", "dataType": "int"}, {"identifier": "algorithm_running", "name": "算法是否运行中", "descr": "算法是否运行中：0.未运行/1.运行中；", "dataType": "int"}, {"identifier": "algorithm_sensitive", "name": "算法敏感度", "descr": "算法敏感度，0～100，数值越大，敏感度越高", "dataType": "int"}, {"identifier": "analysis_interval", "name": "分析间隔", "descr": "分析间隔,单位毫秒；", "dataType": "int"}, {"identifier": "algorithm_type", "name": "算法类型", "descr": "算法类型：0.基础算法；1.本地算法；2.云端算法；", "dataType": "enum", "enumValues": [{"name": "本地算法", "val": 1}, {"name": "云端算法", "val": 2}]}]},
    ]
  },
  {
    module: MOD_ALGO, capType: 'svc', identifier: "AlgorithmEnableService", name: "启用/禁用算法业务项",
    params: [
      {"identifier": "algorithm_id", "name": "算法ID", "descr": "算法ID,平台定义，唯一；", "dataType": "string"},
      {"identifier": "algorithm_enable", "name": "算法开关", "descr": "算法开关：0.关/1.开；", "dataType": "int"},
    ]
  },
  {
    module: MOD_ALGO, capType: 'svc', identifier: "AlgorithmRunningService", name: "启动/停止算法业务项",
    params: [
      {"identifier": "algorithm_id", "name": "算法ID", "descr": "算法ID,平台定义，唯一；", "dataType": "string"},
      {"identifier": "algorithm_running", "name": "算法运行开关", "descr": "算法运行开关：0.关/1.开；", "dataType": "int"},
    ]
  },
  {
    module: MOD_GPS, capType: 'prop', identifier: "GPSProperty", name: "GPS定位能力参数能力项",
    params: [
      {"identifier": "gps_enbale", "name": "GPS开关", "descr": "GPS开关：0.关；1.开；", "dataType": "enum", "enumValues": [{"name": "关", "val": 0}, {"name": "开", "val": 1}]},
      {"identifier": "gps_status", "name": "GPS状态", "descr": "GPS状态,ENUM, 0.OFF关闭；1.FIXED已定位；2.FIXING定位中；3.LOST信号丢失；", "dataType": "enum", "enumValues": [{"name": "OFF关闭", "val": 0}, {"name": "FIXED已定位", "val": 1}, {"name": "FIXING定位中", "val": 2}, {"name": "LOST信号丢失", "val": 3}]},
      {"identifier": "gps_latitude", "name": "GPS纬度", "descr": "GPS纬度,单位度， -90.0～90.0", "dataType": "double"},
      {"identifier": "gps_longitude", "name": "GPS经度", "descr": "GPS经度,单位度， -180.0～180.0", "dataType": "double"},
      {"identifier": "gps_altitude", "name": "GPS海拔高度", "descr": "GPS海拔高度,单位米， -500～10000", "dataType": "double"},
      {"identifier": "gps_speed", "name": "GPS速度", "descr": "GPS速度,单位km/h，0.0 ～500.0", "dataType": "double"},
      {"identifier": "gps_direction", "name": "GPS方向", "descr": "GPS方向,单位度,0.0～359.9，正北为0度", "dataType": "double"},
      {"identifier": "gps_time", "name": "GPS时间", "descr": "GPS时间,UTC毫秒时间戳；", "dataType": "int"},
      {"identifier": "gps_distance", "name": "GPS累计距离", "descr": "GPS累计距离，单位米；每次汇报完清0.", "dataType": "double"},
      {"identifier": "report_mode", "name": "GPS信息上报模式", "descr": "GPS信息上报模式，1.定时上报（设置上报间隔）；2.距离上报（设置上报距离）；3.混合上报（设置上报间隔和上报距离，两个条件达到1个就上报）；", "dataType": "enum", "enumValues": [{"name": "定时上报", "val": 1}, {"name": "距离上报", "val": 2}, {"name": "混合上报", "val": 3}]},
      {"identifier": "report_interval", "name": "GPS信息上报间隔", "descr": "GPS信息上报间隔，单位秒；", "dataType": "int"},
      {"identifier": "report_distance", "name": "GPS信息上报距离", "descr": "GPS信息上报距离，单位米；", "dataType": "double"},
    ]
  },
  {
    module: MOD_GPS, capType: 'prop', identifier: "GPSFenceProperty", name: "GPS定位电子围栏能力项",
    params: [
      {"identifier": "fence_count", "name": "电子围栏数量", "descr": "电子围栏数量", "dataType": "int"},
      {"identifier": "fence_list", "name": "fence_list", "descr": "fence_list", "dataType": "array", "elementType": "struct", "maxLength": 11, "fields": [{"identifier": "fence_id", "name": "电子围栏ID", "descr": "电子围栏ID", "dataType": "int"}, {"identifier": "fence_name", "name": "电子围栏名称", "descr": "电子围栏名称", "dataType": "string"}, {"identifier": "fence_enable", "name": "电子围栏是否启用", "descr": "电子围栏是否启用：0.不启用；1.启用", "dataType": "enum", "enumValues": [{"name": "不启用", "val": 0}, {"name": "启用", "val": 1}]}, {"identifier": "fence_type", "name": "电子围栏类型", "descr": "电子围栏类型：0.圆形；1.多边形；", "dataType": "enum", "enumValues": [{"name": "圆形", "val": 0}, {"name": "多边形", "val": 1}]}, {"identifier": "fence_radius", "name": "电子围栏半径", "descr": "电子围栏半径，单位米；", "dataType": "double"}, {"identifier": "fence_center", "name": "电子围栏中心经度", "descr": "电子围栏中心经度，单位度；", "dataType": "struct", "fields": [{"identifier": "latitude", "name": "电子围栏中心纬度", "descr": "电子围栏中心纬度，单位度；", "dataType": "double"}, {"identifier": "longitude", "name": "电子围栏中心经度", "descr": "电子围栏中心经度，单位度；", "dataType": "double"}]}, {"identifier": "fence_points", "name": "fence_points", "descr": "fence_points", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "latitude", "name": "电子围栏点纬度", "descr": "电子围栏点纬度，单位度；", "dataType": "double"}, {"identifier": "longitude", "name": "电子围栏点经度", "descr": "电子围栏点经度，单位度；", "dataType": "double"}]}]},
    ]
  },
  {
    module: MOD_GPS, capType: 'svc', identifier: "GPSReportService", name: "GPS上报策略调整业务能力项",
    params: [
      {"identifier": "gps_enable", "name": "GPS开关", "descr": "GPS开关，1.开；0.关；", "dataType": "enum", "enumValues": [{"name": "开", "val": 1}, {"name": "关", "val": 0}]},
      {"identifier": "report_mode", "name": "GPS信息上报模式", "descr": "GPS信息上报模式，1.定时上报（设置上报间隔）；2.距离上报（设置上报距离）；3.混合上报（设置上报间隔和上报距离，两个条件达到1个就上报）；", "dataType": "enum", "enumValues": [{"name": "定时上报", "val": 1}, {"name": "距离上报", "val": 2}, {"name": "混合上报", "val": 3}]},
      {"identifier": "report_interval", "name": "GPS信息上报间隔", "descr": "GPS信息上报间隔，单位秒；", "dataType": "int"},
      {"identifier": "report_distance", "name": "GPS信息上报距离", "descr": "GPS信息上报距离，单位米；", "dataType": "double"},
    ]
  },
  {
    module: MOD_GPS, capType: 'svc', identifier: "GPSFenceService", name: "GPS电子围栏设置业务能力项",
    params: [
      {"identifier": "fence_control", "name": "电子围栏操作方法", "descr": "电子围栏操作方法：0.删除；1.新增；", "dataType": "enum", "enumValues": [{"name": "删除", "val": 0}, {"name": "新增", "val": 1}]},
      {"identifier": "fence_id", "name": "需要删除的fence_id", "descr": "需要删除的fence_id，需要删除的电子围栏ID,不传删除所有，可以删除多个；", "dataType": "array", "elementType": "int", "maxLength": 16},
      {"identifier": "fence_name", "name": "fence_name", "descr": "fence_name", "dataType": "string"},
      {"identifier": "fence_type", "name": "电子围栏类型", "descr": "电子围栏类型：0.圆形；1.多边形；", "dataType": "enum", "enumValues": [{"name": "圆形", "val": 0}, {"name": "多边形", "val": 1}]},
      {"identifier": "fence_radius", "name": "电子围栏半径", "descr": "电子围栏半径，单位米；", "dataType": "double"},
      {"identifier": "fence_center", "name": "fence_center", "descr": "fence_center", "dataType": "struct", "fields": [{"identifier": "latitude", "name": "电子围栏中心纬度", "descr": "电子围栏中心纬度，单位度；", "dataType": "double"}, {"identifier": "longitude", "name": "电子围栏中心经度", "descr": "电子围栏中心经度，单位度；", "dataType": "double"}]},
      {"identifier": "fence_points", "name": "fence_points", "descr": "fence_points", "dataType": "array", "elementType": "struct", "maxLength": 9, "fields": [{"identifier": "latitude", "name": "电子围栏点纬度", "descr": "电子围栏点纬度，单位度；", "dataType": "double"}, {"identifier": "longitude", "name": "电子围栏点经度", "descr": "电子围栏点经度，单位度；", "dataType": "double"}]},
    ]
  },
  {
    module: MOD_SENSOR, capType: 'prop', identifier: "GSensorProperty", name: "GSENSOR传感能力参数能力项",
    params: [
      {"identifier": "gsensor_enable", "name": "GSensor开关", "descr": "GSensor开关：0.关；1.开；", "dataType": "enum", "enumValues": [{"name": "关", "val": 0}, {"name": "开", "val": 1}]},
      {"identifier": "gsensor_status", "name": "0.OFF关闭", "descr": "0.OFF关闭；1.ON工作中；2.CALIBRATING校准中；3.ERROR错误", "dataType": "enum", "enumValues": [{"name": "OFF关闭", "val": 0}, {"name": "ON工作中", "val": 1}, {"name": "CALIBRATING校准中", "val": 2}, {"name": "ERROR错误", "val": 3}]},
      {"identifier": "g_x", "name": "GSensor X轴加速度", "descr": "GSensor X轴加速度，单位g", "dataType": "double"},
      {"identifier": "g_y", "name": "GSensor Y轴加速度", "descr": "GSensor Y轴加速度，单位g", "dataType": "double"},
      {"identifier": "g_z", "name": "GSensor Z轴加速度", "descr": "GSensor Z轴加速度，单位g", "dataType": "double"},
      {"identifier": "pitch", "name": "GSensor 俯仰角", "descr": "GSensor 俯仰角，单位度", "dataType": "double"},
      {"identifier": "roll", "name": "GSensor 翻滚角", "descr": "GSensor 翻滚角，单位度", "dataType": "double"},
      {"identifier": "vibration_level", "name": "GSensor震动强度", "descr": "GSensor震动强度，单位：g, RMS计算值", "dataType": "double"},
      {"identifier": "range", "name": "GSensor量程范围", "descr": "GSensor量程范围，单位：g, RMS计算值 ±2g，±4g，±8g，±16g", "dataType": "double"},
      {"identifier": "gsensor_sensitivity", "name": "灵敏度", "descr": "灵敏度：1.LOW；2.MID；3.HIGH；", "dataType": "enum", "enumValues": [{"name": "MID", "val": 2}, {"name": "HIGH", "val": 3}]},
    ]
  },
  {
    module: MOD_SENSOR, capType: 'svc', identifier: "GSensorService", name: "GSensor业务能力项",
    params: [
      {"identifier": "gsensor_enable", "name": "GSensor开关", "descr": "GSensor开关：0.关；1.开；", "dataType": "enum", "enumValues": [{"name": "关", "val": 0}, {"name": "开", "val": 1}]},
      {"identifier": "gsensor_sensitivity", "name": "灵敏度", "descr": "灵敏度：1.LOW；2.MID；3.HIGH；", "dataType": "enum", "enumValues": [{"name": "MID", "val": 2}, {"name": "HIGH", "val": 3}]},
    ]
  },
  {
    module: MOD_AROMA, capType: 'prop', identifier: "SprayProperty", name: "香薰机基础属性能力项",
    params: [
      {"identifier": "spray_enable", "name": "香薰机开关", "descr": "香薰机开关：0.关；1.开；", "dataType": "enum", "enumValues": [{"name": "关", "val": 0}, {"name": "开", "val": 1}]},
      {"identifier": "wake_switch", "name": "0.关闭", "descr": "0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "screen_swith", "name": "0.关闭", "descr": "0.关闭；1.开启；", "dataType": "enum", "enumValues": [{"name": "关闭", "val": 0}, {"name": "开启", "val": 1}]},
      {"identifier": "voice_state", "name": "提示音状态", "descr": "提示音状态：0.关；1.开；", "dataType": "enum", "enumValues": [{"name": "关", "val": 0}, {"name": "开", "val": 1}]},
      {"identifier": "spray_count", "name": "喷头数量", "descr": "喷头数量；", "dataType": "int"},
    ]
  },
  {
    module: MOD_AROMA, capType: 'prop', identifier: "SprayHeadProperty", name: "香薰机喷头属性能力项",
    params: [
      {"identifier": "spray_id", "name": "喷头ID", "descr": "喷头ID；", "dataType": "int"},
      {"identifier": "spay_duration", "name": "喷雾时长", "descr": "喷雾时长，单位秒；", "dataType": "int"},
      {"identifier": "spray_interval", "name": "喷雾间隔", "descr": "喷雾间隔，单位秒；", "dataType": "int"},
      {"identifier": "spray_gear", "name": "喷雾档位", "descr": "喷雾档位：1.浓香；2.淡香；3.清香；4.超淡香；5.超微香；6.超清香", "dataType": "enum", "enumValues": [{"name": "淡香", "val": 2}, {"name": "清香", "val": 3}, {"name": "超淡香", "val": 4}, {"name": "超微香", "val": 5}, {"name": "超清香", "val": 6}]},
      {"identifier": "spray_mode", "name": "喷雾模式", "descr": "喷雾模式：1.标准；2.自定义；", "dataType": "enum", "enumValues": [{"name": "标准", "val": 1}, {"name": "自定义", "val": 2}]},
    ]
  },
  {
    module: MOD_AROMA, capType: 'svc', identifier: "SprayService", name: "香薰机喷头喷雾业务能力项",
    params: [
      {"identifier": "spray_id", "name": "喷头ID", "descr": "喷头ID；", "dataType": "int"},
      {"identifier": "spay_duration", "name": "喷雾时长", "descr": "喷雾时长，单位秒；", "dataType": "int"},
      {"identifier": "spray_interval", "name": "喷雾间隔", "descr": "喷雾间隔，单位秒；", "dataType": "int"},
      {"identifier": "spray_gear", "name": "喷雾档位", "descr": "喷雾档位：1.浓香；2.淡香；3.清香；4.超淡香；5.超微香；6.超清香", "dataType": "enum", "enumValues": [{"name": "淡香", "val": 2}, {"name": "清香", "val": 3}, {"name": "超淡香", "val": 4}, {"name": "超微香", "val": 5}, {"name": "超清香", "val": 6}]},
      {"identifier": "spray_mode", "name": "喷雾模式", "descr": "喷雾模式：1.标准；2.自定义；", "dataType": "enum", "enumValues": [{"name": "标准", "val": 1}, {"name": "自定义", "val": 2}]},
    ]
  },
  {
    module: MOD_AROMA, capType: 'policy', identifier: "SpraySchedulePolicy", name: "香薰机定时策略",
    params: [
      {"identifier": "policy_count", "name": "policy_count", "descr": "policy_count", "dataType": "int"},
      {"identifier": "policy_list", "name": "policy_list", "descr": "policy_list", "dataType": "array", "elementType": "struct", "maxLength": 15, "fields": [{"identifier": "policy_id", "name": "policy_id", "descr": "policy_id", "dataType": "string"}, {"identifier": "policy_type", "name": "policy_type", "descr": "policy_type", "dataType": "string"}, {"identifier": "policy_name", "name": "policy_name", "descr": "policy_name", "dataType": "string"}, {"identifier": "policy_enable", "name": "policy_enable", "descr": "policy_enable", "dataType": "int"}, {"identifier": "policy_priority", "name": "policy_priority", "descr": "policy_priority", "dataType": "int"}, {"identifier": "policy_schedule", "name": "policy_schedule", "descr": "policy_schedule", "dataType": "struct", "fields": [{"identifier": "schedule_count", "name": "schedule_count", "descr": "schedule_count", "dataType": "int"}, {"identifier": "schedule_list", "name": "schedule_list", "descr": "schedule_list", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "schedule_id", "name": "schedule_id", "descr": "schedule_id", "dataType": "int"}, {"identifier": "schedule_name", "name": "schedule_name", "descr": "schedule_name", "dataType": "string"}, {"identifier": "schedule_type", "name": "schedule_type", "descr": "schedule_type", "dataType": "int"}, {"identifier": "schedule_enable", "name": "schedule_enable", "descr": "schedule_enable", "dataType": "int"}, {"identifier": "schedule_weekday", "name": "schedule_weekday", "descr": "schedule_weekday", "dataType": "int"}, {"identifier": "schedule_starttime", "name": "schedule_starttime", "descr": "schedule_starttime", "dataType": "int"}, {"identifier": "schedule_endtime", "name": "schedule_endtime", "descr": "schedule_endtime", "dataType": "int"}]}]}, {"identifier": "policy_condition", "name": "policy_condition", "descr": "policy_condition", "dataType": "struct", "fields": [{"identifier": "logic", "name": "logic", "descr": "logic", "dataType": "int"}, {"identifier": "events", "name": "events", "descr": "events", "dataType": "array", "elementType": "int", "maxLength": 16}]}, {"identifier": "policy_services", "name": "policy_services", "descr": "policy_services", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "service_id", "name": "service_id", "descr": "service_id", "dataType": "string"}, {"identifier": "service_param", "name": "service_param", "descr": "service_param", "dataType": "struct", "fields": [{"identifier": "record", "name": "record", "descr": "record", "dataType": "int"}, {"identifier": "pre_record_sec", "name": "pre_record_sec", "descr": "pre_record_sec", "dataType": "int"}, {"identifier": "record_duration", "name": "record_duration", "descr": "record_duration", "dataType": "int"}, {"identifier": "post_record_sec", "name": "post_record_sec", "descr": "post_record_sec", "dataType": "int"}, {"identifier": "record_interval", "name": "record_interval", "descr": "record_interval", "dataType": "int"}]}]}]},
    ]
  },
  {
    module: MOD_DEV, capType: 'evt', identifier: "DeviceEvent", name: "设备状态事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "离线", "val": 109300}, {"name": "在线", "val": 109301}, {"name": "休眠", "val": 109302}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "TargetDetectEvent", name: "目标检测事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "运动侦测", "val": 100000}, {"name": "人形侦测", "val": 100001}, {"name": "人脸侦测", "val": 100015}, {"name": "入侵检测", "val": 100017}, {"name": "车牌侦测", "val": 100020}, {"name": "逗留侦测", "val": 100021}, {"name": "声音侦测", "val": 100400}, {"name": "低电量侦测", "val": 101201}, {"name": "跌倒侦测", "val": 102400}, {"name": "火焰侦测", "val": 102500}, {"name": "哭声侦测", "val": 102800}, {"name": "宠物侦测", "val": 102900}, {"name": "区域闯入事件", "val": 107900}, {"name": "区域离开事件", "val": 108000}, {"name": "烟火侦测", "val": 108200}, {"name": "车辆侦测", "val": 108300}, {"name": "包裹检测", "val": 110900}, {"name": "鸟类侦测", "val": 200002}, {"name": "松鼠侦测", "val": 200003}, {"name": "包裹侦测", "val": 200006}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "VehicleEvent", name: "车辆车位事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "非机动车", "val": 108600}, {"name": "电动车", "val": 108601}, {"name": "自行车", "val": 108602}, {"name": "车位占用", "val": 108901}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "PetBehaviorEvent", name: "宠物行为事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "逗留", "val": 102901}, {"name": "拆家", "val": 102902}, {"name": "喝水", "val": 102903}, {"name": "进食", "val": 102904}, {"name": "睡觉", "val": 102905}, {"name": "屋内排便", "val": 102906}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "ChildCareEvent", name: "儿童看护事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "儿童检测", "val": 109600}, {"name": "哭闹", "val": 109601}, {"name": "外出", "val": 109602}, {"name": "回家", "val": 109603}, {"name": "摔倒", "val": 109604}, {"name": "做作业", "val": 109605}, {"name": "玩手机", "val": 109606}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "ElderCareEvent", name: "老人看护事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "老人检测", "val": 109700}, {"name": "外出", "val": 109701}, {"name": "回家", "val": 109702}, {"name": "摔倒", "val": 109703}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "KitchenSafetyEvent", name: "厨房安全事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "火焰侦测", "val": 102500}, {"name": "烟雾检测", "val": 102600}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "StaffEvent", name: "岗位管理事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "人员离岗", "val": 107000}, {"name": "双人在岗", "val": 107001}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "AccessEvent", name: "出入事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "进入", "val": 109000}, {"name": "出去", "val": 109001}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_CALL, capType: 'evt', identifier: "CallEvent", name: "呼叫事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "语音呼叫", "val": 103700}, {"name": "语音加视频呼叫", "val": 103701}, {"name": "挂断呼叫", "val": 103702}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": [{"identifier": "call_id", "name": "一次呼叫的会话标识", "descr": "一次呼叫的会话标识；建议设备支持时携带，用于重复上报去重与开始/挂断配对", "dataType": "string"}]},
    ]
  },
  {
    module: MOD_ALGO, capType: 'evt', identifier: "FishEvent", name: "鱼类事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "鱼类检测", "val": 111100}, {"name": "精彩瞬间", "val": 111101}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_AROMA, capType: 'evt', identifier: "AromaEvent", name: "香薰事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "缺液报警", "val": 120001}, {"name": "喷头堵塞", "val": 120002}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
  {
    module: MOD_METER, capType: 'evt', identifier: "MeterEvent", name: "电表事件",
    params: [
      {"identifier": "did", "name": "设备ID", "descr": "设备 ID；通信层携带，APP 回调中为 pcDid", "dataType": "string"},
      {"identifier": "event_id", "name": "事件能力项ID", "descr": "事件能力项 ID", "dataType": "string"},
      {"identifier": "event_type_id", "name": "事件类型ID", "descr": "事件类型 ID，平台统一定义", "dataType": "enum", "enumValues": [{"name": "欠压", "val": 130001}, {"name": "过压", "val": 130002}, {"name": "过流", "val": 130003}, {"name": "漏电", "val": 130004}, {"name": "停电", "val": 130005}, {"name": "上电", "val": 130006}, {"name": "开盖", "val": 130007}, {"name": "余额不足", "val": 130008}, {"name": "继电器跳闸", "val": 130009}]},
      {"identifier": "timestamp", "name": "事件发生时刻", "descr": "事件发生时刻，UTC 毫秒（不是上报时刻）", "dataType": "int"},
      {"identifier": "param", "name": "事件参数集", "descr": "事件参数集，平台与 SDK 原样透传、不解析，可为空", "dataType": "struct", "fields": []},
    ]
  },
]

// ===== GPS定位器（MQTT协议_Json数据定义_250811 补充）=====
const GPS_TRACKER_MODEL = [
  {
    module: MOD_GPSTRACKER, capType: 'prop', identifier: "LocationProperty", name: "定位信息属性能力项",
    params: [
      {"identifier": "deviceid", "name": "设备ID", "descr": "设备ID", "dataType": "string"},
      {"identifier": "datetime", "name": "设备时间戳", "descr": "设备时间戳", "dataType": "string"},
      {"identifier": "type", "name": "定位类型", "descr": "0:未定位;1:单点解;2:伪距差分解;4:固定解;5:浮点解;6:惯性推估解", "dataType": "enum", "enumValues": [{"name": "未定位", "val": 0}, {"name": "单点解", "val": 1}, {"name": "伪距差分解", "val": 2}, {"name": "固定解", "val": 4}, {"name": "浮点解", "val": 5}, {"name": "惯性推估解", "val": 6}]},
      {"identifier": "latitude", "name": "纬度", "descr": "纬度，南纬为负值", "dataType": "string"},
      {"identifier": "longitude", "name": "经度", "descr": "经度，西经为负值", "dataType": "string"},
      {"identifier": "height", "name": "高度", "descr": "高度", "dataType": "string"},
      {"identifier": "speed", "name": "速度", "descr": "速度", "dataType": "int"},
      {"identifier": "angle", "name": "方向", "descr": "方向", "dataType": "int"},
      {"identifier": "sat_count", "name": "搜星个数", "descr": "搜星个数", "dataType": "int"},
    ]
  },
  {
    module: MOD_GPSTRACKER, capType: 'prop', identifier: "DeviceInfoProperty", name: "设备信息属性能力项",
    params: [
      {"identifier": "soft_version", "name": "软件版本", "descr": "软件版本", "dataType": "string"},
      {"identifier": "imei", "name": "IMEI", "descr": "IMEI", "dataType": "string"},
      {"identifier": "ccid", "name": "CCID", "descr": "CCID", "dataType": "string"},
      {"identifier": "is_move", "name": "移动状态", "descr": "1:移动状态;0:静止状态", "dataType": "enum", "enumValues": [{"name": "静止状态", "val": 0}, {"name": "移动状态", "val": 1}]},
      {"identifier": "vbat_volt", "name": "电池电压", "descr": "电池电压", "dataType": "int"},
      {"identifier": "vbat_percent", "name": "电池电量", "descr": "电池电量", "dataType": "int"},
    ]
  },
  {
    module: MOD_GPSTRACKER, capType: 'prop', identifier: "AlarmProperty", name: "报警标志位属性能力项",
    params: [
      {"identifier": "sos", "name": "紧急报警", "descr": "紧急报警", "dataType": "int", "min": 0, "max": 1, "step": 1},
      {"identifier": "sos_water", "name": "落水报警", "descr": "落水报警", "dataType": "int", "min": 0, "max": 1, "step": 1},
      {"identifier": "check_in", "name": "上班打卡", "descr": "上班打卡", "dataType": "int", "min": 0, "max": 1, "step": 1},
      {"identifier": "check_out", "name": "下班打卡", "descr": "下班打卡", "dataType": "int", "min": 0, "max": 1, "step": 1},
    ]
  },
  {
    module: MOD_GPSTRACKER, capType: 'prop', identifier: "LbsInfoProperty", name: "基站信息属性能力项",
    params: [
      {"identifier": "lbs_info", "name": "基站信息", "descr": "基站信息列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "mcc", "name": "移动国家代码", "descr": "移动国家代码", "dataType": "string"}, {"identifier": "mnc", "name": "移动网络代码", "descr": "移动网络代码", "dataType": "string"}, {"identifier": "lac", "name": "基站区域ID", "descr": "基站区域ID", "dataType": "string"}, {"identifier": "ci", "name": "基站编号ID", "descr": "基站编号ID", "dataType": "string"}, {"identifier": "rxlev", "name": "信号值", "descr": "信号值", "dataType": "string"}]},
    ]
  },
  {
    module: MOD_GPSTRACKER, capType: 'prop', identifier: "WifiInfoProperty", name: "WIFI信息属性能力项",
    params: [
      {"identifier": "wifi_info", "name": "WIFI信息", "descr": "WIFI信息列表", "dataType": "array", "elementType": "struct", "maxLength": 10, "fields": [{"identifier": "mac", "name": "搜索到的路由器mac地址十六进值(6个字节)", "descr": "搜索到的路由器mac地址十六进值(6个字节)", "dataType": "string"}, {"identifier": "rssi", "name": "路由器信号", "descr": "路由器信号", "dataType": "int"}]},
    ]
  },
  {
    module: MOD_GPSTRACKER, capType: 'svc', identifier: "TtsPlayService", name: "TTS播报服务",
    params: [
      {"identifier": "deviceid", "name": "设备ID", "descr": "设备ID", "dataType": "string"},
      {"identifier": "msgId", "name": "32位UUID", "descr": "32位UUID", "dataType": "string"},
      {"identifier": "actionTime", "name": "时间", "descr": "时间，示例：2024-12-26 11:11:11", "dataType": "string"},
      {"identifier": "msgType", "name": "msg类型", "descr": "msg类型 gb2312/utf-8", "dataType": "string"},
      {"identifier": "msgContent", "name": "msgContent", "descr": "msgContent为GB2312编码的十六进制字符串", "dataType": "string"},
    ]
  },
  {
    module: MOD_GPSTRACKER, capType: 'evt', identifier: "TtsPlayAckEvent", name: "TTS播报应答事件",
    params: [
      {"identifier": "deviceid", "name": "设备ID", "descr": "设备ID", "dataType": "string"},
      {"identifier": "msgId", "name": "32位UUID", "descr": "32位UUID", "dataType": "string"},
      {"identifier": "msgType", "name": "msg类型", "descr": "msg类型 gb2312/utf-8", "dataType": "string"},
      {"identifier": "msgContent", "name": "msgContent", "descr": "GB2312 HEX 字符串", "dataType": "string"},
    ]
  },
]

// 统一构建 initialCapItems / initialCapabilities（保持 capItemId 关联）
const initialCapItems = []
const initialCapabilities = []
function buildModelData() {
  const all = [...V43_MODEL, ...GPS_TRACKER_MODEL]
  all.forEach(item => {
    const itemId = nextId()
    const capItem = {
      id: itemId,
      moduleId: item.module.id,
      name: item.name,
      identifier: item.identifier,
      capType: item.capType,
      updateTime: '2026-11-13 10:00:00',
      params: []
    }
    initialCapItems.push(capItem)
    item.params.forEach(p => {
      const { identifier, name, descr, dataType, ...rest } = p
      const dataDef = { dataType, ...rest }
      if (item.capType === 'ability') dataDef.accessMode = 'ro'
      if (item.capType === 'prop' || item.capType === 'policy') dataDef.accessMode = 'rw'
      capItem.params.push(identifier)
      initialCapabilities.push({
        id: nextId(),
        moduleId: item.module.id,
        capType: item.capType,
        name,
        identifier,
        descr,
        dataDef,
        capItemId: itemId
      })
    })
  })
}
buildModelData()

// ===== 类目-能力关联（按模块整组关联）=====
const initialCategoryCaps = []
const linkModules = (categoryId, moduleIds) => {
  initialCapabilities
    .filter(c => moduleIds.includes(c.moduleId))
    .forEach(c => initialCategoryCaps.push({ categoryId, capabilityId: c.id }))
}

const CAMERA_MODULES = [
  MOD_DEV.id, MOD_IMAGE.id, MOD_AUDIO.id, MOD_DISPLAY.id, MOD_IOT.id, MOD_TIME.id,
  MOD_STORAGE.id, MOD_OTA.id, MOD_POWER.id, MOD_NETWORK.id, MOD_RECORD.id,
  MOD_WORKMODE.id, MOD_LIGHT.id, MOD_ALGO.id, MOD_GPS.id, MOD_SENSOR.id, MOD_CALL.id
]
linkModules(_catIpc, CAMERA_MODULES)
linkModules(_catLowCam, CAMERA_MODULES)
linkModules(_catPtz, CAMERA_MODULES)
linkModules(_catBell, CAMERA_MODULES)
linkModules(_catSensor, CAMERA_MODULES)
linkModules(_catAroma, [MOD_AROMA.id])
linkModules(_catMeter, [MOD_METER.id])
linkModules(_catGpsTracker, [MOD_GPSTRACKER.id])

// ===== 老能力模块（能力池（老）用） =====
const initialLegacyModules = [
  { id: nextId(), name: '联网方式', identifier: 'NetworkModule' },
  { id: nextId(), name: '对讲设置', identifier: 'IntercomModule' },
  { id: nextId(), name: '存储设置', identifier: 'StorageModule' },
  { id: nextId(), name: '电池设置', identifier: 'BatteryModule' },
  { id: nextId(), name: '工作模式', identifier: 'WorkModeModule' },
  { id: nextId(), name: '唤醒能力', identifier: 'WakeupModule' },
  { id: nextId(), name: 'OTA能力', identifier: 'OtaModule' },
  { id: nextId(), name: '指示灯', identifier: 'IndicatorModule' },
  { id: nextId(), name: '报警录制', identifier: 'AlarmRecordModule' },
  { id: nextId(), name: '红外灯', identifier: 'IrLightModule' },
  { id: nextId(), name: '声音侦测', identifier: 'SoundDetectModule' },
  { id: nextId(), name: '算法能力', identifier: 'AlgorithmModule' },
  { id: nextId(), name: '屏显配置', identifier: 'DisplayModule' },
  { id: nextId(), name: '喇叭配置', identifier: 'SpeakerModule' }
]

// ===== 老能力（能力池（老）用，JSON格式） =====
const initialLegacyCapabilities = [
  // 联网方式
  { id: nextId(), moduleId: initialLegacyModules[0].id, identifier: 'NetType', name: '联网方式', descr: '设备支持的联网方式配置',
    jsonContent: '{"type":"prop","dataType":"bitmap","accessMode":"rw","labels":["有线","WIFI","移动网络"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[0].id, identifier: 'WifiBand', name: 'WIFI频段', descr: 'WIFI频段支持',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"ro","labels":["2.4G","5G","双频"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[0].id, identifier: 'SignalStrength', name: '信号强度', descr: '当前网络信号强度',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"ro","min":0,"max":100,"unit":"%" }', createTime: '2025-01-15 10:00:00' },

  // 对讲设置
  { id: nextId(), moduleId: initialLegacyModules[1].id, identifier: 'VoiceCallType', name: '语音通话类型', descr: '设备支持的语音通话类型',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"ro","labels":["不支持","半双工","全双工"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[1].id, identifier: 'VoiceCallSwitch', name: '语音对讲开关', descr: '语音对讲状态',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["空闲","呼叫中","通话中"]}', createTime: '2025-01-15 10:00:00' },

  // 存储设置
  { id: nextId(), moduleId: initialLegacyModules[2].id, identifier: 'StorageType', name: '存储类型', descr: '设备存储类型',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"ro","labels":["TF卡","磁盘"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[2].id, identifier: 'TotalCapacity', name: '总容量', descr: '存储总容量',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"ro","min":0,"max":1048576,"unit":"MB"}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[2].id, identifier: 'RemainingCapacity', name: '剩余容量', descr: '存储剩余容量',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"ro","min":0,"max":1048576,"unit":"MB"}', createTime: '2025-01-15 10:00:00' },

  // 电池设置
  { id: nextId(), moduleId: initialLegacyModules[3].id, identifier: 'BatteryLevel', name: '电池电量', descr: '当前电池电量百分比',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"ro","min":0,"max":100,"unit":"%"}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[3].id, identifier: 'ChargeStatus', name: '充电状态', descr: '设备充电状态',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"ro","labels":["未充电","充电中"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[3].id, identifier: 'WakeMode', name: '唤醒方式', descr: '设备支持的唤醒方式',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"ro","labels":["不支持","本地唤醒","远程唤醒","本地+远程"]}', createTime: '2025-01-15 10:00:00' },

  // 工作模式
  { id: nextId(), moduleId: initialLegacyModules[4].id, identifier: 'WorkMode', name: '工作模式', descr: '设备当前工作模式',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["超低功耗","低功耗","AOV","长电","自定义"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[4].id, identifier: 'AovCaptureFrameRate', name: 'AOV拍照帧率', descr: 'AOV模式下拍照帧率间隔',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"rw","min":0,"max":10,"unit":"秒/帧"}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[4].id, identifier: 'CustomModeConfig', name: '自定义模式配置', descr: '自定义工作模式时段配置',
    jsonContent: '{"type":"prop","dataType":"struct","accessMode":"rw","fields":[{"name":"默认模式","identifier":"DefaultExecMode","dataType":"int"},{"name":"定时计划","identifier":"Plan","dataType":"array"}]}', createTime: '2025-01-15 10:00:00' },

  // 唤醒能力
  { id: nextId(), moduleId: initialLegacyModules[5].id, identifier: 'WakeOnMotion', name: '运动唤醒', descr: '检测到运动时唤醒设备',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"关闭","val":0},{"name":"开启","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[5].id, identifier: 'WakeOnPir', name: 'PIR唤醒', descr: 'PIR传感器触发唤醒',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"关闭","val":0},{"name":"开启","val":1}]}', createTime: '2025-01-15 10:00:00' },

  // OTA能力
  { id: nextId(), moduleId: initialLegacyModules[6].id, identifier: 'OtaSwitch', name: 'OTA升级开关', descr: '是否允许OTA远程升级',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"禁止","val":0},{"name":"允许","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[6].id, identifier: 'OtaProgress', name: '升级进度', descr: '当前OTA升级进度',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"ro","min":0,"max":100,"unit":"%"}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[6].id, identifier: 'OtaVersion', name: '固件版本', descr: '当前固件版本号',
    jsonContent: '{"type":"prop","dataType":"string","accessMode":"ro","maxLength":32}', createTime: '2025-01-15 10:00:00' },

  // 指示灯
  { id: nextId(), moduleId: initialLegacyModules[7].id, identifier: 'StatusLightSwitch', name: '状态指示灯', descr: '状态指示灯开关',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"关闭","val":0},{"name":"开启","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[7].id, identifier: 'IndicatorBrightness', name: '指示灯亮度', descr: '指示灯亮度级别',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["低","中","高"]}', createTime: '2025-01-15 10:00:00' },

  // 报警录制
  { id: nextId(), moduleId: initialLegacyModules[8].id, identifier: 'AlarmRecordSwitch', name: '报警录制开关', descr: '报警触发时是否自动录制',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"关闭","val":0},{"name":"开启","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[8].id, identifier: 'AlarmRecordDuration', name: '录制时长', descr: '报警录制持续时间',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"rw","min":5,"max":60,"unit":"秒"}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[8].id, identifier: 'AlarmRecordResolution', name: '录制清晰度', descr: '报警录制视频清晰度',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["超清","高清","标清"]}', createTime: '2025-01-15 10:00:00' },

  // 红外灯
  { id: nextId(), moduleId: initialLegacyModules[9].id, identifier: 'IrLightSwitch', name: '红外灯开关', descr: '红外补光灯开关',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"关闭","val":0},{"name":"开启","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[9].id, identifier: 'IrLightMode', name: '红外灯模式', descr: '红外灯工作模式',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["自动","手动","关闭"]}', createTime: '2025-01-15 10:00:00' },

  // 声音侦测
  { id: nextId(), moduleId: initialLegacyModules[10].id, identifier: 'SoundDetectSwitch', name: '声音侦测开关', descr: '声音侦测功能开关',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"关闭","val":0},{"name":"开启","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[10].id, identifier: 'SoundDetectSensitive', name: '侦测灵敏度', descr: '声音侦测灵敏度',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["1档","2档","3档","4档"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[10].id, identifier: 'SoundEvent', name: '声音事件上报', descr: '检测到异常声音时上报告警',
    jsonContent: '{"type":"evt","eventType":"alarm"}', createTime: '2025-01-15 10:00:00' },

  // 算法能力
  { id: nextId(), moduleId: initialLegacyModules[11].id, identifier: 'AlgorithmSwitch', name: '算法开关', descr: '算法功能总开关',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"关闭","val":0},{"name":"开启","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[11].id, identifier: 'AlgorithmSensitivity', name: '算法灵敏度', descr: '算法整体灵敏度',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["低","中","高"]}', createTime: '2025-01-15 10:00:00' },

  // 屏显配置
  { id: nextId(), moduleId: initialLegacyModules[12].id, identifier: 'HasDisplay', name: '是否有屏显', descr: '设备是否具备屏显模块',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"否","val":0},{"name":"是","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[12].id, identifier: 'SupportedResolutions', name: '支持的分辨率', descr: '屏显支持的输出分辨率',
    jsonContent: '{"type":"prop","dataType":"bitmap","accessMode":"rw","labels":["1920*1080","1280*720","640*480","640*360","320*240"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[12].id, identifier: 'ScreenOffTime', name: '屏息时间', descr: '无操作后自动息屏的时间',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"rw","min":0,"max":3600,"unit":"秒"}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[12].id, identifier: 'DecodeFormats', name: '支持的解码方式', descr: '屏显支持的解码格式',
    jsonContent: '{"type":"prop","dataType":"bitmap","accessMode":"rw","labels":["H264","H265","MJPG"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[12].id, identifier: 'DisplayTypes', name: '支持的屏显类型', descr: '屏显支持的内容类型',
    jsonContent: '{"type":"prop","dataType":"bitmap","accessMode":"rw","labels":["文字","背景图","图片","视频"]}', createTime: '2025-01-15 10:00:00' },

  // 喇叭配置
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'HasSpeaker', name: '是否有喇叭', descr: '设备是否具备喇叭模块',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"否","val":0},{"name":"是","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'EncodeFormats', name: '支持的编码方式', descr: '喇叭支持的音频编码格式',
    jsonContent: '{"type":"prop","dataType":"bitmap","accessMode":"rw","labels":["PCM","G711A","g711u","ACC"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'VolumeAdjustable', name: '音量调节', descr: '是否支持音量调节',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"不支持","val":0},{"name":"支持","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'Volume', name: '音量', descr: '喇叭音量大小',
    jsonContent: '{"type":"prop","dataType":"int","accessMode":"rw","min":0,"max":100,"unit":"%"}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'CustomRingtone', name: '自定义铃声', descr: '是否支持自定义铃声',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","enumValues":[{"name":"不支持","val":0},{"name":"支持","val":1}]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'BitDepth', name: '采样位深', descr: '音频采样位深度',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["16bit","24bit"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'SampleRate', name: '采样率', descr: '音频采样率',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["8000","16000","44100","48000"]}', createTime: '2025-01-15 10:00:00' },
  { id: nextId(), moduleId: initialLegacyModules[13].id, identifier: 'Channels', name: '声道数', descr: '音频声道数',
    jsonContent: '{"type":"prop","dataType":"enum","accessMode":"rw","labels":["单声道","双声道"]}', createTime: '2025-01-15 10:00:00' }
]

// ===== Reactive 存储 =====
export const store = reactive({
  categories: JSON.parse(JSON.stringify(initialCategories)),
  modules: JSON.parse(JSON.stringify(initialModules)),
  capItems: JSON.parse(JSON.stringify(initialCapItems)),
  capabilities: JSON.parse(JSON.stringify(initialCapabilities)),
  categoryCaps: JSON.parse(JSON.stringify(initialCategoryCaps)),
  categoryLegacyCaps: [],  // 类目↔老能力关联
  categoryServices: [],    // 类目↔平台服务 { categoryId, serviceId, excluded }
  categoryAppConfigs: [],  // 类目↔APP配置项 { categoryId, appConfigId, excluded }
  customModules: [],       // 企业自定义模块
  customCapabilities: [],  // 企业自定义能力
  legacyModules: JSON.parse(JSON.stringify(initialLegacyModules)),
  legacyCapabilities: JSON.parse(JSON.stringify(initialLegacyCapabilities)),
  eventCategories: []   // 事件分类（独立数据源，不取自能力库）
})

// ===== 类目操作 =====
export function addCategory(item) {
  store.categories.push({
    id: nextId(),
    parentId: item.parentId ?? null,
    name: item.name,
    identifier: item.identifier,
    descr: item.descr
  })
}

export function updateCategory(id, item) {
  const cat = store.categories.find(c => c.id === id)
  if (cat) {
    cat.parentId = item.parentId ?? null
    cat.name = item.name
    cat.identifier = item.identifier
    cat.descr = item.descr
  }
}

export function removeCategory(id) {
  // 级联删除所有子孙类目及其能力关联
  const ids = [id, ...getCategoryDescendantIds(id)]
  store.categories = store.categories.filter(c => !ids.includes(c.id))
  store.categoryCaps = store.categoryCaps.filter(cc => !ids.includes(cc.categoryId))
  store.categoryLegacyCaps = store.categoryLegacyCaps.filter(cc => !ids.includes(cc.categoryId))
  store.categoryServices = store.categoryServices.filter(cc => !ids.includes(cc.categoryId))
  store.categoryAppConfigs = store.categoryAppConfigs.filter(cc => !ids.includes(cc.categoryId))
}

// ===== 类目树辅助 =====
// 取某类目下所有子孙类目 id（不含自身）
export function getCategoryDescendantIds(id) {
  const ids = []
  const walk = (pid) => {
    store.categories.filter(c => c.parentId === pid).forEach(c => {
      ids.push(c.id)
      walk(c.id)
    })
  }
  walk(id)
  return ids
}

// 平铺类目数组 → 树（供 el-table 树形模式 / el-tree-select 使用）
export function buildCategoryTree() {
  const nodes = store.categories.map(c => ({ ...c, children: [] }))
  const map = new Map(nodes.map(n => [n.id, n]))
  const roots = []
  nodes.forEach(n => {
    const p = n.parentId != null ? map.get(n.parentId) : null
    if (p) p.children.push(n)
    else roots.push(n)
  })
  // 叶子节点去掉空 children，避免表格出现无意义的展开箭头
  const prune = (list) => list.forEach(n => {
    if (n.children.length) prune(n.children)
    else delete n.children
  })
  prune(roots)
  return roots
}

// ===== 模块操作 =====
export function addModule(item) {
  store.modules.push({ id: nextId(), name: item.name, identifier: item.identifier })
}

export function updateModule(id, item) {
  const mod = store.modules.find(m => m.id === id)
  if (mod) { mod.name = item.name; mod.identifier = item.identifier }
}

export function removeModule(id) {
  // 删除模块时，同步删除其下的能力及关联
  const capIds = store.capabilities.filter(c => c.moduleId === id).map(c => c.id)
  store.capabilities = store.capabilities.filter(c => c.moduleId !== id)
  store.categoryCaps = store.categoryCaps.filter(cc => !capIds.includes(cc.capabilityId))
  store.modules = store.modules.filter(m => m.id !== id)
}

// ===== 能力项操作（层级：能力模块 → 能力项 → 参数）=====
export function addCapItem(item) {
  const id = nextId()
  store.capItems.push({
    id,
    moduleId: item.moduleId,
    capType: item.capType || 'prop',
    name: item.name,
    identifier: item.identifier,
    updateTime: nowStamp()
  })
  return id
}

export function updateCapItem(id, item) {
  const ci = store.capItems.find(x => x.id === id)
  if (ci) {
    ci.moduleId = item.moduleId
    ci.capType = item.capType || 'prop'
    ci.name = item.name
    ci.identifier = item.identifier
    ci.updateTime = nowStamp()
  }
}

// 删除能力项：其下参数一并删除（连同类目关联）
export function removeCapItem(id) {
  const capIds = store.capabilities.filter(c => c.capItemId === id).map(c => c.id)
  store.capabilities = store.capabilities.filter(c => c.capItemId !== id)
  store.categoryCaps = store.categoryCaps.filter(cc => !capIds.includes(cc.capabilityId))
  store.capItems = store.capItems.filter(x => x.id !== id)
}

export function getCapItemsByModule(moduleId) {
  if (moduleId === 'all' || moduleId == null) return store.capItems
  return store.capItems.filter(x => String(x.moduleId) === String(moduleId))
}

export function getCapsByCapItem(capItemId) {
  return store.capabilities.filter(c => c.capItemId === capItemId)
}

function nowStamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

// ===== 能力（参数）操作 =====
export function addCapability(item) {
  const capId = nextId()
  store.capabilities.push({ id: capId, moduleId: item.moduleId, capItemId: item.capItemId, capType: item.capType, name: item.name, identifier: item.identifier, descr: item.descr, dataDef: item.dataDef })
  return capId
}

export function updateCapability(capId, item) {
  const cap = store.capabilities.find(c => c.id === capId)
  if (cap) {
    cap.moduleId = item.moduleId; cap.capItemId = item.capItemId
    cap.capType = item.capType
    cap.name = item.name; cap.identifier = item.identifier
    cap.descr = item.descr; cap.dataDef = item.dataDef
  }
}

export function removeCapability(capId) {
  store.capabilities = store.capabilities.filter(c => c.id !== capId)
  store.categoryCaps = store.categoryCaps.filter(cc => cc.capabilityId !== capId)
}

// ===== 关联表操作 =====
export function linkCapToCategory(categoryId, capabilityId) {
  if (!store.categoryCaps.some(cc => cc.categoryId === categoryId && cc.capabilityId === capabilityId)) {
    store.categoryCaps.push({ categoryId, capabilityId })
  }
}

export function unlinkCapFromCategory(categoryId, capabilityId) {
  store.categoryCaps = store.categoryCaps.filter(cc => !(cc.categoryId === categoryId && cc.capabilityId === capabilityId))
}

export function getCategoryLinkedCapIds(categoryId) {
  return store.categoryCaps.filter(cc => cc.categoryId === categoryId).map(cc => cc.capabilityId)
}

// ===== 类目↔老能力（能力池（老））关联 =====
export function linkLegacyCapToCategory(categoryId, capabilityId) {
  if (!store.categoryLegacyCaps.some(cc => cc.categoryId === categoryId && cc.capabilityId === capabilityId)) {
    store.categoryLegacyCaps.push({ categoryId, capabilityId })
  }
}

export function unlinkLegacyCapFromCategory(categoryId, capabilityId) {
  store.categoryLegacyCaps = store.categoryLegacyCaps.filter(cc => !(cc.categoryId === categoryId && cc.capabilityId === capabilityId))
}

export function getCategoryLinkedLegacyCapIds(categoryId) {
  return store.categoryLegacyCaps.filter(cc => cc.categoryId === categoryId).map(cc => cc.capabilityId)
}

// ===================== 类目 ↔ 平台服务 =====================
// 一条记录 = 该类目对某个服务的设置：excluded=从父级继承里移除，enabled=是否支持
export function getCategoryServiceRows(categoryId) {
  const cat = store.categories.find(c => c.id === categoryId)
  if (!cat) return []
  const own = store.categoryServices.filter(x => x.categoryId === categoryId)
  const ownMap = new Map(own.map(x => [x.serviceId, x]))
  const rows = []
  const seen = new Set()
  // 父级带来的服务
  if (cat.parentId != null) {
    getCategoryServiceRows(cat.parentId).forEach((pr) => {
      const o = ownMap.get(pr.id)
      if (o && o.excluded) return
      seen.add(pr.id)
      rows.push({
        ...pr,
        source: 'inherited',
        enabled: o && typeof o.enabled === 'boolean' ? o.enabled : pr.enabled
      })
    })
  }
  // 本级新增
  own.forEach((o) => {
    if (o.excluded || seen.has(o.serviceId)) return
    const svc = store.services.find(x => x.id === o.serviceId)
    if (!svc) return
    rows.push({ ...svc, source: 'own', enabled: o.enabled !== false })
  })
  return rows
}

export function getEffectiveCategoryServiceIds(categoryId) {
  return getCategoryServiceRows(categoryId).filter(r => r.enabled).map(r => r.id)
}

// 批量加入（从全集里选）
export function addCategoryServices(categoryId, serviceIds) {
  const cat = store.categories.find(c => c.id === categoryId)
  if (!cat) return
  const ownMap = new Map(
    store.categoryServices.filter(x => x.categoryId === categoryId).map(x => [x.serviceId, x])
  )
  serviceIds.forEach((id) => {
    const rec = ownMap.get(id)
    if (rec) {
      rec.excluded = false
      if (typeof rec.enabled !== 'boolean') rec.enabled = true
      return
    }
    store.categoryServices.push({ categoryId, serviceId: id, excluded: false, enabled: true })
  })
}

// 从当前类目移除：父级带来的记排除，本级加的直接删
export function removeCategoryService(categoryId, serviceId) {
  const cat = store.categories.find(c => c.id === categoryId)
  if (!cat) return
  store.categoryServices = store.categoryServices.filter(
    x => !(x.categoryId === categoryId && x.serviceId === serviceId)
  )
  if (cat.parentId != null) {
    const inherited = getCategoryServiceRows(cat.parentId).some(r => r.id === serviceId)
    if (inherited) {
      store.categoryServices.push({ categoryId, serviceId, excluded: true })
    }
  }
}

// 设置是否支持
export function setCategoryServiceEnabled(categoryId, serviceId, enabled) {
  const rec = store.categoryServices.find(
    x => x.categoryId === categoryId && x.serviceId === serviceId
  )
  if (rec) {
    rec.enabled = enabled
    rec.excluded = false
    return
  }
  store.categoryServices.push({ categoryId, serviceId, excluded: false, enabled })
}

// ===================== 类目 ↔ APP 配置项 =====================
// 当前只有摄像机类目用到；子类目完全继承父级，不可增删
export const APP_CONFIG_ITEMS = [
  { id: 'resolution_display_mode', name: '分辨率显示模式', group: '显示', descr: 'APP 端按通俗标识还是像素规格展示分辨率' },
  { id: 'interp', name: '插值设置', group: '显示', descr: '图片 / 视频插值开关与目标尺寸' },
  { id: 'app_security', name: 'App 安全', group: '播放', descr: '视频播放时长限制与预警' },
  { id: 'fake_triple', name: '假三目设置', group: '显示', descr: '多目产品在 APP 端的混合流展示与裁剪' },
  { id: 'layout_split', name: '画面分屏', group: '显示', descr: '多路视频流的拼接 / 拆分配置' },
  { id: 'light_switch', name: '灯控开关显示', group: '硬件', descr: 'APP 首页是否显示灯光控制开关与时长' },
  { id: 'low_battery', name: '低电量保护', group: '硬件', descr: '低电量阈值与禁用功能' }
]

export const PRODUCT_CONFIG_ITEMS = [
  { id: 'network', name: '配网信息', descr: '通讯方式、配网方式与配网步骤' },
  { id: 'install_guide', name: '安装指引', descr: '引导用户完成安装与激活，APPs 激活页展示' }
]

export function getEffectiveCategoryAppConfigIds(categoryId) {
  const cat = store.categories.find(c => c.id === categoryId)
  if (!cat) return []
  // 子类目：完全跟随父级
  if (cat.parentId != null) return getEffectiveCategoryAppConfigIds(cat.parentId)
  return store.categoryAppConfigs
    .filter(x => x.categoryId === categoryId && !x.excluded)
    .map(x => x.appConfigId)
}

// 产品配置项（配网信息 / 安装指引）所有类目通用，不按类目挂载
export function getEffectiveCategoryProductConfigIds() {
  return PRODUCT_CONFIG_ITEMS.map(i => i.id)
}
export function getCapLinkedCategoryIds(capabilityId) {
  return store.categoryCaps.filter(cc => cc.capabilityId === capabilityId).map(cc => cc.categoryId)
}

// ===== 查找 =====
export function findCapability(capId) {
  const cap = store.capabilities.find(c => c.id === capId)
  if (!cap) return null
  const mod = store.modules.find(m => m.id === cap.moduleId)
  return { module: mod || null, capability: cap }
}

// ===== 统计 =====
export function getCategoryStats(categoryId) {
  const capIds = getCategoryLinkedCapIds(categoryId)
  // 模块数：从关联能力中反查其 moduleId 去重
  const moduleIds = new Set()
  capIds.forEach(cid => {
    const cap = store.capabilities.find(c => c.id === cid)
    if (cap) moduleIds.add(cap.moduleId)
  })
  const legacyCapIds = getCategoryLinkedLegacyCapIds(categoryId)
  return { moduleCount: moduleIds.size, capabilityCount: capIds.length, legacyCapabilityCount: legacyCapIds.length }
}

// ===== 标识符唯一性校验 =====
export function isIdentifierUnique(identifier, excludeId) {
  return !store.categories.some(c => {
    if (excludeId && c.id === excludeId) return false
    return c.identifier === identifier
  })
}

export function isModuleIdentifierUnique(identifier, excludeModuleId) {
  for (const mod of store.modules) {
    if (excludeModuleId && mod.id === excludeModuleId) continue
    if (mod.identifier === identifier) return false
  }
  return true
}

// ===== 自定义模块操作 =====
export function addCustomModule(item) {
  store.customModules.push({ id: nextId(), name: item.name, identifier: item.identifier })
}

export function updateCustomModule(id, item) {
  const mod = store.customModules.find(m => m.id === id)
  if (mod) { mod.name = item.name; mod.identifier = item.identifier }
}

export function removeCustomModule(id) {
  store.customModules = store.customModules.filter(m => m.id !== id)
  store.customCapabilities = store.customCapabilities.filter(c => c.moduleId !== id)
}

export function isCustomModuleIdentifierUnique(identifier, excludeModuleId) {
  for (const mod of store.customModules) {
    if (excludeModuleId && mod.id === excludeModuleId) continue
    if (mod.identifier === identifier) return false
  }
  return true
}

// ===== 自定义能力操作 =====
export function addCustomCapability(item) {
  const capId = nextId()
  store.customCapabilities.push({ id: capId, moduleId: item.moduleId, capType: item.capType, name: item.name, identifier: item.identifier, descr: item.descr, dataDef: item.dataDef })
  return capId
}

export function updateCustomCapability(capId, item) {
  const cap = store.customCapabilities.find(c => c.id === capId)
  if (cap) { cap.moduleId = item.moduleId; cap.capType = item.capType; cap.name = item.name; cap.identifier = item.identifier; cap.descr = item.descr; cap.dataDef = item.dataDef }
}

export function removeCustomCapability(capId) {
  store.customCapabilities = store.customCapabilities.filter(c => c.id !== capId)
}

export function isCustomCapIdentifierUnique(identifier, excludeCapId, capItemId) {
  for (const cap of store.customCapabilities) {
    if (excludeCapId && cap.id === excludeCapId) continue
    if (capItemId !== undefined && cap.capItemId !== capItemId) continue
    if (cap.identifier === identifier) return false
  }
  return true
}

export function isCapIdentifierUnique(identifier, excludeCapId, capItemId) {
  for (const cap of store.capabilities) {
    if (excludeCapId && cap.id === excludeCapId) continue
    if (capItemId !== undefined && cap.capItemId !== capItemId) continue
    if (cap.identifier === identifier) return false
  }
  return true
}

// ===== 老能力模块操作 =====
export function addLegacyModule(item) {
  store.legacyModules.push({ id: nextId(), name: item.name, identifier: item.identifier })
}

export function updateLegacyModule(id, item) {
  const mod = store.legacyModules.find(m => m.id === id)
  if (mod) { mod.name = item.name; mod.identifier = item.identifier }
}

export function removeLegacyModule(id) {
  store.legacyCapabilities = store.legacyCapabilities.filter(c => c.moduleId !== id)
  store.legacyModules = store.legacyModules.filter(m => m.id !== id)
}

export function isLegacyModuleIdentifierUnique(identifier, excludeId) {
  for (const mod of store.legacyModules) {
    if (excludeId && mod.id === excludeId) continue
    if (mod.identifier === identifier) return false
  }
  return true
}

// ===== 老能力操作 =====
export function addLegacyCapability(item) {
  const capId = nextId()
  store.legacyCapabilities.push({
    id: capId, moduleId: item.moduleId, identifier: item.identifier,
    name: item.name, descr: item.descr, jsonContent: item.jsonContent,
    createTime: item.createTime || new Date().toISOString().replace('T', ' ').slice(0, 19)
  })
  return capId
}

export function updateLegacyCapability(capId, item) {
  const cap = store.legacyCapabilities.find(c => c.id === capId)
  if (cap) {
    cap.moduleId = item.moduleId; cap.identifier = item.identifier
    cap.name = item.name; cap.descr = item.descr; cap.jsonContent = item.jsonContent
  }
}

export function removeLegacyCapability(capId) {
  store.legacyCapabilities = store.legacyCapabilities.filter(c => c.id !== capId)
}

export function isLegacyCapIdentifierUnique(identifier, excludeCapId) {
  for (const cap of store.legacyCapabilities) {
    if (excludeCapId && cap.id === excludeCapId) continue
    if (cap.identifier === identifier) return false
  }
  return true
}

// ========================================================================
// 旧能力共享定义（设备/镜头/麦克风三套） — 能力库与类目页同源
// ========================================================================
export function capSwitch(value) { return { type: 'switch', value } }
export function capCheckbox(options, value) { return { type: 'checkbox', options, value } }
export function capRadio(options, value) { return { type: 'radio', options, value } }
export function capSelect(options, value) { return { type: 'select', options, value } }
export function capNumber(value, min, max, unit) { return { type: 'number', value, min, max, unit } }

// 设备能力（设备级，按 5 模块分组）
export function legacyDeviceDef() {
  return [
    {
      name: '扬声器模块',
      items: [
        { id: 'intercom', name: '对讲能力', supported: '0', defaultValue: capSelect(['半双工', '全双工'], '半双工'), defaultName: '对讲类型', access: 'ro' },
        { id: 'hasSpeaker', name: '喇叭能力', supported: '0', defaultValue: null },
        { id: 'volumeAdjust', name: '音量调节能力', supported: '0', defaultValue: null, children: [
          { id: 'volume', name: '音量', defaultValue: capNumber(1, 0, 100, '') }
        ] },
        { id: 'customRing', name: '自定义铃声能力', supported: '0', defaultValue: null }
      ]
    },
    {
      name: '录制模块',
      items: [
        { id: 'storageMethod', name: '存储能力', supported: '0', defaultValue: capRadio(['TF卡存储', '磁盘存储'], 'TF卡存储'), defaultName: '存储方式', access: 'ro' },
        { id: 'recordMode', name: 'SD卡全天录制能力', supported: '0', defaultValue: capSwitch(false), defaultName: '全天录制开关' },
        { id: 'alarmRecord', name: 'SD卡事件录制能力', supported: '0', defaultValue: null, children: [
          { id: 'alarmDuration', name: '事件录制时长', defaultValue: capNumber(15, 5, 300, '秒') }
        ] }
      ]
    },
    {
      name: '电池模块',
      items: [
        { id: 'hasBattery', name: '电池能力', supported: '0', defaultValue: null },
        { id: 'wakeup', name: '唤醒能力', supported: '0', defaultValue: capRadio(['本地唤醒', '远程唤醒', '本地和远程'], '本地唤醒'), defaultName: '唤醒方式', access: 'ro' }
      ]
    },
    {
      name: '灯光模块',
      items: [
        { id: 'indicator', name: '状态指示灯能力', supported: '0', defaultValue: null },
        { id: 'irLight', name: '红外灯能力', supported: '0', defaultValue: null }
      ]
    },
    {
      name: '云端抓图模块',
      items: [
        { id: 'cloudCapture', name: '云端抓图能力', supported: '0', defaultValue: null, children: [
          { id: 'ccDefaultOn', name: '默认开启', defaultValue: capRadio(['开启', '关闭'], '开启') },
          { id: 'ccSupportGif', name: '支持动图', defaultValue: capRadio(['是', '否'], '否') },
          { id: 'ccGifEnabled', name: '动图开关', defaultValue: capRadio(['开启', '关闭'], '关闭') },
          { id: 'ccQuality', name: '抓图质量', defaultValue: capSelect(['小图', '标清', '高清'], '小图') },
          { id: 'ccStorageDays', name: '存储时长', defaultValue: capNumber(1, 1, 30, '天') },
          { id: 'ccStorageMode', name: '存储方式', defaultValue: capRadio(['事件', '定时'], '事件') },
          { id: 'ccStorageFormat', name: '存储格式', defaultValue: capRadio(['已有格式，带有私有头', '标准jpg'], '已有格式，带有私有头') },
          { id: 'ccCaptureCount', name: '抓图数目', defaultValue: capNumber(1, 0, 99, '') },
          { id: 'ccCaptureInterval', name: '抓拍间隔', defaultValue: capNumber(30, 5, 300, '秒') }
        ] }
      ]
    }
  ]
}

// 镜头能力（每镜头实例一份，按 2 模块分组）
export function legacyLensDef() {
  return [
    {
      name: 'PTZ模块',
      items: [
        { id: 'ptzSupported', name: 'PTZ能力', supported: '0', defaultValue: null, children: [
          { id: 'ptzCaps', name: 'PTZ方向', defaultValue: capCheckbox(['平移', '倾斜', '变焦'], []), access: 'ro' }
        ] },
        { id: 'preset', name: '预置位能力', supported: '0', defaultValue: null },
        { id: 'cruise', name: '自动巡航能力', supported: '0', defaultValue: null },
        { id: 'spatial', name: '空间定位能力', supported: '0', defaultValue: capRadio(['支持3D居中', '支持GPS定位'], '支持3D居中'), defaultName: '定位方式', access: 'ro' },
        { id: 'ptzSpeed', name: 'PTZ转速能力', supported: '0', defaultValue: null }
      ]
    },
    {
      name: '图像采集模块',
      items: [
        { id: 'flip', name: '图像翻转能力', supported: '0', defaultValue: capRadio(['正放', '翻转'], '正放'), defaultName: '翻转方向', access: 'rw' },
        { id: 'mirror', name: '镜像能力', supported: '0', defaultValue: capRadio(['打开', '关闭'], '关闭'), defaultName: '镜像状态', access: 'rw' },
        { id: 'nightVision', name: '夜视能力', supported: '0', defaultValue: null },
        { id: 'wdr', name: '宽动态能力', supported: '0', defaultValue: capSwitch(false), defaultName: '宽动态开关', access: 'rw' },
        { id: 'hdr', name: '高动态能力', supported: '0', defaultValue: capSwitch(false), defaultName: '高动态开关', access: 'rw' },
        { id: 'antiFlicker', name: '抗闪烁能力', supported: '0', defaultValue: capRadio(['50', '60'], '50'), defaultName: '抗闪烁频率', access: 'rw' },
        { id: 'privacyZone', name: '隐私区域能力', supported: '0', defaultValue: null },
        { id: 'logoWatermark', name: 'LOGO水印能力', supported: '0', defaultValue: null },
        { id: 'fisheye', name: '鱼眼矫正能力', supported: '0', defaultValue: capRadio(['设备矫正', 'App矫正'], '设备矫正'), defaultName: '矫正方式', access: 'rw' },
        { id: 'snapshot', name: '抓图能力', supported: '0', defaultValue: null },
        { id: 'humanoidCoord', name: '人形坐标写入能力', supported: '0', defaultValue: null },
        { id: 'compositeStream', name: '合成流能力', supported: '0', defaultValue: null }
      ]
    }
  ]
}

// 麦克风能力（每麦克风实例一份，1 模块）
export function legacyMicDef() {
  return [
    {
      name: '麦克风模块',
      items: [
        { id: 'micSwitch', name: '麦克风开关能力', supported: '0', defaultValue: null },
        { id: 'volumeAdjust', name: '音量调节能力', supported: '0', defaultValue: null, children: [
          { id: 'captureVolume', name: '采集音量', defaultValue: capNumber(0, 0, 100, ''), access: 'rw' }
        ] }
      ]
    }
  ]
}

// ========================================================================
// 算法 & 事件 Mock 数据
// ========================================================================

const initialAlgorithms = [
  {
    id: nextId(), algorithmType: 'device', algorithmId: '4001', algorithmIcon: '🔍', serviceId: '400001',
    algorithmName: JSON.stringify({ '1': '新侦测算法', '2': 'New Detection' }),
    capabilities: JSON.stringify({ MotionDetect: true, AlgorithmSwitch: true, Sensitivity: true, DetectType: true, ScheduledDetect: true, ZoneDetect: true, __detectTypes: { motion: '运动', person: '人形', vehicle: '车辆' } }),
    capabilityIds: JSON.stringify(['MotionDetect', 'AlgorithmSwitch', 'Sensitivity', 'DetectType', 'ScheduledDetect', 'ZoneDetect']),
    eventIds: JSON.stringify([100001, 100002]),
    referencedCount: 3
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1108', algorithmIcon: '📍', serviceId: '300050',
    algorithmName: JSON.stringify({ '1': 'GPS信息处理', '2': 'GPS Info Processing' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1109', algorithmIcon: '📦', serviceId: '300025',
    algorithmName: JSON.stringify({ '1': '包裹检测', '2': 'Package Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch']),
    eventIds: JSON.stringify([100006]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1111', algorithmIcon: '🐟', serviceId: '300046',
    algorithmName: JSON.stringify({ '1': '鱼类检测', '2': 'Fish Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1112', algorithmIcon: '👤', serviceId: '300018',
    algorithmName: JSON.stringify({ '1': '人脸检测', '2': 'Face Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, PersonDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'PersonDetect']),
    eventIds: JSON.stringify([100002]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1114', algorithmIcon: '🍽️', serviceId: '300049',
    algorithmName: JSON.stringify({ '1': '宠物喂食', '2': 'Pet Feeding' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1082', algorithmIcon: '🔥', serviceId: '300038',
    algorithmName: JSON.stringify({ '1': '烟火侦测', '2': 'Fire & Smoke Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, Sensitivity: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'Sensitivity']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1004', algorithmIcon: '🔊', serviceId: '300037',
    algorithmName: JSON.stringify({ '1': '声音检测', '2': 'Sound Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, SoundAlarm: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'SoundAlarm']),
    eventIds: JSON.stringify([100003]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1086', algorithmIcon: '🚲', serviceId: '300047',
    algorithmName: JSON.stringify({ '1': '非机动车检测', '2': 'Non-Motor Vehicle Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, VehicleDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'VehicleDetect']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1003', algorithmIcon: '📡', serviceId: '300048',
    algorithmName: JSON.stringify({ '1': 'PIR红外检测', '2': 'PIR Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, Sensitivity: true, PersonDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'Sensitivity', 'PersonDetect']),
    eventIds: JSON.stringify([100001]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1088', algorithmIcon: '🚗', serviceId: '300019',
    algorithmName: JSON.stringify({ '1': '车牌识别', '2': 'License Plate Recognition' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, VehicleDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'VehicleDetect']),
    eventIds: JSON.stringify([100008]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1090', algorithmIcon: '🚶', serviceId: '300045',
    algorithmName: JSON.stringify({ '1': '客流统计', '2': 'People Counting' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, PersonDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'PersonDetect']),
    eventIds: JSON.stringify([100002]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1021', algorithmIcon: '🔋', serviceId: '300028',
    algorithmName: JSON.stringify({ '1': '低电检测', '2': 'Low Battery Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch']),
    eventIds: JSON.stringify([100005]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1024', algorithmIcon: '🆘', serviceId: '300020',
    algorithmName: JSON.stringify({ '1': '跌倒检测', '2': 'Fall Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, PersonDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'PersonDetect']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1025', algorithmIcon: '🔥', serviceId: '300022',
    algorithmName: JSON.stringify({ '1': '火焰检测', '2': 'Flame Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, Sensitivity: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'Sensitivity']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1028', algorithmIcon: '😢', serviceId: '300023',
    algorithmName: JSON.stringify({ '1': '哭声检测', '2': 'Cry Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, SoundAlarm: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'SoundAlarm']),
    eventIds: JSON.stringify([100003]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1029', algorithmIcon: '🐾', serviceId: '300024',
    algorithmName: JSON.stringify({ '1': '宠物检测', '2': 'Pet Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, PetDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'PetDetect']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1070', algorithmIcon: '🚫', serviceId: '300043',
    algorithmName: JSON.stringify({ '1': '离岗侦测', '2': 'Absence Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, PersonDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'PersonDetect']),
    eventIds: JSON.stringify([]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1079', algorithmIcon: '🚧', serviceId: '300034',
    algorithmName: JSON.stringify({ '1': '区域闯入', '2': 'Area Intrusion' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, ZoneDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'ZoneDetect']),
    eventIds: JSON.stringify([100001]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1080', algorithmIcon: '🚪', serviceId: '300035',
    algorithmName: JSON.stringify({ '1': '区域离开', '2': 'Area Exit' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, ZoneDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'ZoneDetect']),
    eventIds: JSON.stringify([100001]),
    referencedCount: 0
  },
  {
    id: nextId(), algorithmType: 'device', algorithmId: '1083', algorithmIcon: '🚙', serviceId: '300017',
    algorithmName: JSON.stringify({ '1': '车辆侦测', '2': 'Vehicle Detection' }),
    capabilities: JSON.stringify({ AlgorithmSwitch: true, VehicleDetect: true }),
    capabilityIds: JSON.stringify(['AlgorithmSwitch', 'VehicleDetect']),
    eventIds: JSON.stringify([100008]),
    referencedCount: 0
  }
]

const initialEvents = [
  { id: nextId(), eventId: 109310, eventName: "{\"1\": \"PTZ状态变化\"}", category: '设备状态事件', descr: "{}", pushCopy: "{\"1\": \"PTZ状态变化\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109410, eventName: "{\"1\": \"OTA升级结果\"}", category: '设备状态事件', descr: "{}", pushCopy: "{\"1\": \"OTA升级结果\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109300, eventName: "{\"1\": \"\u79bb\u7ebf\"}", category: '设备状态事件', pushCopy: "{\"1\": \"\u79bb\u7ebf\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109301, eventName: "{\"1\": \"\u5728\u7ebf\"}", category: '设备状态事件', pushCopy: "{\"1\": \"\u5728\u7ebf\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109302, eventName: "{\"1\": \"\u4f11\u7720\"}", category: '设备状态事件', pushCopy: "{\"1\": \"\u4f11\u7720\"}", referencedCount: 0 },
  { id: nextId(), eventId: 100000, eventName: "{\"1\": \"\u8fd0\u52a8\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u8fd0\u52a8\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 100001, eventName: "{\"1\": \"\u4eba\u5f62\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u4eba\u5f62\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 100015, eventName: "{\"1\": \"\u4eba\u8138\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u4eba\u8138\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 100017, eventName: "{\"1\": \"\u5165\u4fb5\u68c0\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u5165\u4fb5\u68c0\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 100020, eventName: "{\"1\": \"\u8f66\u724c\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u8f66\u724c\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 100021, eventName: "{\"1\": \"\u9017\u7559\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u9017\u7559\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 100400, eventName: "{\"1\": \"\u58f0\u97f3\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u58f0\u97f3\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 101201, eventName: "{\"1\": \"\u4f4e\u7535\u91cf\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u4f4e\u7535\u91cf\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102400, eventName: "{\"1\": \"\u8dcc\u5012\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u8dcc\u5012\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102500, eventName: "{\"1\": \"\u706b\u7130\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u706b\u7130\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102800, eventName: "{\"1\": \"\u54ed\u58f0\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u54ed\u58f0\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102900, eventName: "{\"1\": \"\u5ba0\u7269\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u5ba0\u7269\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 107900, eventName: "{\"1\": \"\u533a\u57df\u95ef\u5165\u4e8b\u4ef6\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u533a\u57df\u95ef\u5165\u4e8b\u4ef6\"}", referencedCount: 0 },
  { id: nextId(), eventId: 108000, eventName: "{\"1\": \"\u533a\u57df\u79bb\u5f00\u4e8b\u4ef6\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u533a\u57df\u79bb\u5f00\u4e8b\u4ef6\"}", referencedCount: 0 },
  { id: nextId(), eventId: 108200, eventName: "{\"1\": \"\u70df\u706b\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u70df\u706b\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 108300, eventName: "{\"1\": \"\u8f66\u8f86\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u8f66\u8f86\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 110900, eventName: "{\"1\": \"\u5305\u88f9\u68c0\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u5305\u88f9\u68c0\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 200002, eventName: "{\"1\": \"\u9e1f\u7c7b\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u9e1f\u7c7b\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 200003, eventName: "{\"1\": \"\u677e\u9f20\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u677e\u9f20\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 200006, eventName: "{\"1\": \"\u5305\u88f9\u4fa6\u6d4b\"}", category: '目标检测事件', pushCopy: "{\"1\": \"\u5305\u88f9\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 108600, eventName: "{\"1\": \"\u975e\u673a\u52a8\u8f66\"}", category: '车辆车位事件', pushCopy: "{\"1\": \"\u975e\u673a\u52a8\u8f66\"}", referencedCount: 0 },
  { id: nextId(), eventId: 108601, eventName: "{\"1\": \"\u7535\u52a8\u8f66\"}", category: '车辆车位事件', pushCopy: "{\"1\": \"\u7535\u52a8\u8f66\"}", referencedCount: 0 },
  { id: nextId(), eventId: 108602, eventName: "{\"1\": \"\u81ea\u884c\u8f66\"}", category: '车辆车位事件', pushCopy: "{\"1\": \"\u81ea\u884c\u8f66\"}", referencedCount: 0 },
  { id: nextId(), eventId: 108901, eventName: "{\"1\": \"\u8f66\u4f4d\u5360\u7528\"}", category: '车辆车位事件', pushCopy: "{\"1\": \"\u8f66\u4f4d\u5360\u7528\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102901, eventName: "{\"1\": \"\u9017\u7559\"}", category: '宠物行为事件', pushCopy: "{\"1\": \"\u9017\u7559\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102902, eventName: "{\"1\": \"\u62c6\u5bb6\"}", category: '宠物行为事件', pushCopy: "{\"1\": \"\u62c6\u5bb6\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102903, eventName: "{\"1\": \"\u559d\u6c34\"}", category: '宠物行为事件', pushCopy: "{\"1\": \"\u559d\u6c34\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102904, eventName: "{\"1\": \"\u8fdb\u98df\"}", category: '宠物行为事件', pushCopy: "{\"1\": \"\u8fdb\u98df\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102905, eventName: "{\"1\": \"\u7761\u89c9\"}", category: '宠物行为事件', pushCopy: "{\"1\": \"\u7761\u89c9\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102906, eventName: "{\"1\": \"\u5c4b\u5185\u6392\u4fbf\"}", category: '宠物行为事件', pushCopy: "{\"1\": \"\u5c4b\u5185\u6392\u4fbf\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109600, eventName: "{\"1\": \"\u513f\u7ae5\u68c0\u6d4b\"}", category: '儿童看护事件', pushCopy: "{\"1\": \"\u513f\u7ae5\u68c0\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109601, eventName: "{\"1\": \"\u54ed\u95f9\"}", category: '儿童看护事件', pushCopy: "{\"1\": \"\u54ed\u95f9\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109602, eventName: "{\"1\": \"\u5916\u51fa\"}", category: '儿童看护事件', pushCopy: "{\"1\": \"\u5916\u51fa\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109603, eventName: "{\"1\": \"\u56de\u5bb6\"}", category: '儿童看护事件', pushCopy: "{\"1\": \"\u56de\u5bb6\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109604, eventName: "{\"1\": \"\u6454\u5012\"}", category: '儿童看护事件', pushCopy: "{\"1\": \"\u6454\u5012\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109605, eventName: "{\"1\": \"\u505a\u4f5c\u4e1a\"}", category: '儿童看护事件', pushCopy: "{\"1\": \"\u505a\u4f5c\u4e1a\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109606, eventName: "{\"1\": \"\u73a9\u624b\u673a\"}", category: '儿童看护事件', pushCopy: "{\"1\": \"\u73a9\u624b\u673a\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109700, eventName: "{\"1\": \"\u8001\u4eba\u68c0\u6d4b\"}", category: '老人看护事件', pushCopy: "{\"1\": \"\u8001\u4eba\u68c0\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109701, eventName: "{\"1\": \"\u5916\u51fa\"}", category: '老人看护事件', pushCopy: "{\"1\": \"\u5916\u51fa\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109702, eventName: "{\"1\": \"\u56de\u5bb6\"}", category: '老人看护事件', pushCopy: "{\"1\": \"\u56de\u5bb6\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109703, eventName: "{\"1\": \"\u6454\u5012\"}", category: '老人看护事件', pushCopy: "{\"1\": \"\u6454\u5012\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102500, eventName: "{\"1\": \"\u706b\u7130\u4fa6\u6d4b\"}", category: '厨房安全事件', pushCopy: "{\"1\": \"\u706b\u7130\u4fa6\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 102600, eventName: "{\"1\": \"\u70df\u96fe\u68c0\u6d4b\"}", category: '厨房安全事件', pushCopy: "{\"1\": \"\u70df\u96fe\u68c0\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 107000, eventName: "{\"1\": \"\u4eba\u5458\u79bb\u5c97\"}", category: '岗位管理事件', pushCopy: "{\"1\": \"\u4eba\u5458\u79bb\u5c97\"}", referencedCount: 0 },
  { id: nextId(), eventId: 107001, eventName: "{\"1\": \"\u53cc\u4eba\u5728\u5c97\"}", category: '岗位管理事件', pushCopy: "{\"1\": \"\u53cc\u4eba\u5728\u5c97\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109000, eventName: "{\"1\": \"\u8fdb\u5165\"}", category: '出入事件', pushCopy: "{\"1\": \"\u8fdb\u5165\"}", referencedCount: 0 },
  { id: nextId(), eventId: 109001, eventName: "{\"1\": \"\u51fa\u53bb\"}", category: '出入事件', pushCopy: "{\"1\": \"\u51fa\u53bb\"}", referencedCount: 0 },
  { id: nextId(), eventId: 103700, eventName: "{\"1\": \"\u8bed\u97f3\u547c\u53eb\"}", category: '呼叫事件', pushCopy: "{\"1\": \"\u8bed\u97f3\u547c\u53eb\"}", referencedCount: 0 },
  { id: nextId(), eventId: 103701, eventName: "{\"1\": \"\u8bed\u97f3\u52a0\u89c6\u9891\u547c\u53eb\"}", category: '呼叫事件', pushCopy: "{\"1\": \"\u8bed\u97f3\u52a0\u89c6\u9891\u547c\u53eb\"}", referencedCount: 0 },
  { id: nextId(), eventId: 103702, eventName: "{\"1\": \"\u6302\u65ad\u547c\u53eb\"}", category: '呼叫事件', pushCopy: "{\"1\": \"\u6302\u65ad\u547c\u53eb\"}", referencedCount: 0 },
  { id: nextId(), eventId: 111100, eventName: "{\"1\": \"\u9c7c\u7c7b\u68c0\u6d4b\"}", category: '鱼类事件', pushCopy: "{\"1\": \"\u9c7c\u7c7b\u68c0\u6d4b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 111101, eventName: "{\"1\": \"\u7cbe\u5f69\u77ac\u95f4\"}", category: '鱼类事件', pushCopy: "{\"1\": \"\u7cbe\u5f69\u77ac\u95f4\"}", referencedCount: 0 },
  { id: nextId(), eventId: 120001, eventName: "{\"1\": \"\u7f3a\u6db2\u62a5\u8b66\"}", category: '香薰事件', pushCopy: "{\"1\": \"\u7f3a\u6db2\u62a5\u8b66\"}", referencedCount: 0 },
  { id: nextId(), eventId: 120002, eventName: "{\"1\": \"\u55b7\u5934\u5835\u585e\"}", category: '香薰事件', pushCopy: "{\"1\": \"\u55b7\u5934\u5835\u585e\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130001, eventName: "{\"1\": \"\u6b20\u538b\"}", category: '电表事件', pushCopy: "{\"1\": \"\u6b20\u538b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130002, eventName: "{\"1\": \"\u8fc7\u538b\"}", category: '电表事件', pushCopy: "{\"1\": \"\u8fc7\u538b\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130003, eventName: "{\"1\": \"\u8fc7\u6d41\"}", category: '电表事件', pushCopy: "{\"1\": \"\u8fc7\u6d41\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130004, eventName: "{\"1\": \"\u6f0f\u7535\"}", category: '电表事件', pushCopy: "{\"1\": \"\u6f0f\u7535\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130005, eventName: "{\"1\": \"\u505c\u7535\"}", category: '电表事件', pushCopy: "{\"1\": \"\u505c\u7535\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130006, eventName: "{\"1\": \"\u4e0a\u7535\"}", category: '电表事件', pushCopy: "{\"1\": \"\u4e0a\u7535\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130007, eventName: "{\"1\": \"\u5f00\u76d6\"}", category: '电表事件', pushCopy: "{\"1\": \"\u5f00\u76d6\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130008, eventName: "{\"1\": \"\u4f59\u989d\u4e0d\u8db3\"}", category: '电表事件', pushCopy: "{\"1\": \"\u4f59\u989d\u4e0d\u8db3\"}", referencedCount: 0 },
  { id: nextId(), eventId: 130009, eventName: "{\"1\": \"\u7ee7\u7535\u5668\u8df3\u95f8\"}", category: '电表事件', pushCopy: "{\"1\": \"\u7ee7\u7535\u5668\u8df3\u95f8\"}", referencedCount: 0 },
]

store.algorithms = JSON.parse(JSON.stringify(initialAlgorithms))
store.events = JSON.parse(JSON.stringify(initialEvents))

// ===== 事件分类（独立维护）=====
const initialEventCategories = [
  '设备状态事件', '目标检测事件', '车辆车位事件', '宠物行为事件', '儿童看护事件',
  '老人看护事件', '厨房安全事件', '岗位管理事件', '出入事件', '呼叫事件',
  '鱼类事件', '香薰事件', '电表事件'
]
store.eventCategories = initialEventCategories.map(name => ({ id: nextId(), name }))

export function addEventCategory(name) {
  const n = (name || '').trim()
  if (!n) return { code: 1, message: '分类名称不能为空' }
  if (store.eventCategories.some(c => c.name === n)) return { code: 1, message: '分类已存在' }
  store.eventCategories.push({ id: nextId(), name: n })
  return { code: 0 }
}

export function updateEventCategory(id, name) {
  const n = (name || '').trim()
  if (!n) return { code: 1, message: '分类名称不能为空' }
  if (store.eventCategories.some(c => c.name === n && c.id !== id)) return { code: 1, message: '分类已存在' }
  const cat = store.eventCategories.find(c => c.id === id)
  if (!cat) return { code: 1, message: '分类不存在' }
  const old = cat.name
  cat.name = n
  // 同步更新事件上的分类名
  store.events.forEach(e => { if (e.category === old) e.category = n })
  return { code: 0 }
}

export function deleteEventCategory(id) {
  const idx = store.eventCategories.findIndex(c => c.id === id)
  if (idx === -1) return { code: 1, message: '分类不存在' }
  const used = store.events.filter(e => e.category === store.eventCategories[idx].name).length
  if (used) return { code: 1, message: `该分类下还有 ${used} 个事件，请先调整后再删除` }
  store.eventCategories.splice(idx, 1)
  return { code: 0 }
}

// ===== 服务类型数据 =====
const initialServices = [
  { id: 1, name: '智能告警', serviceId: '110600', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 2, name: '低电检测服务', serviceId: '300028', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 3, name: '火焰检测', serviceId: '300022', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 4, name: '跌倒检测', serviceId: '300020', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 5, name: '宠物喂食器', serviceId: '300049', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 6, name: 'GPS定位', serviceId: '300050', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 7, name: '低功耗PIR检测', serviceId: '300048', categoryId: 1, algorithmIds: ['4003'], eventIds: [100001, 100005] },
  { id: 8, name: '非机动车检测', serviceId: '300047', categoryId: 1, algorithmIds: ['4001'], eventIds: [100001, 100002, 100008] },
  { id: 9, name: '鱼缸侦测', serviceId: '300046', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 10, name: '客流统计', serviceId: '300045', categoryId: 1, algorithmIds: ['4001'], eventIds: [100002] },
  { id: 11, name: '儿童检测', serviceId: '300044', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 12, name: '离岗侦测', serviceId: '300043', categoryId: 1, algorithmIds: ['4001'], eventIds: [100001] },
  { id: 13, name: '包裹侦测', serviceId: '300025', categoryId: 1, algorithmIds: ['4001'], eventIds: [100006] },
  { id: 14, name: '哭声侦测', serviceId: '300023', categoryId: 1, algorithmIds: ['4002'], eventIds: [100003] },
  { id: 15, name: '智能报警-家门监测', serviceId: '300041', categoryId: 1, algorithmIds: ['4002'], eventIds: [100007] },
  { id: 16, name: '智能报警-厨房安全', serviceId: '300040', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 17, name: '智能报警-宠物监测', serviceId: '300042', categoryId: 1, algorithmIds: [], eventIds: [] },
  { id: 18, name: '智能报警-老人看护', serviceId: '300039', categoryId: 1, algorithmIds: [], eventIds: [] },
  // 以下为演示「一个算法对应多个服务」的额外服务映射
  { id: 19, name: '人脸识别增强', serviceId: '300052', categoryId: 1, algorithmIds: ['1112'], eventIds: [100002] },
  { id: 20, name: 'PIR增强检测', serviceId: '300053', categoryId: 1, algorithmIds: ['1003'], eventIds: [100001, 100005] },
  { id: 21, name: '车辆识别增强', serviceId: '300054', categoryId: 1, algorithmIds: ['1083'], eventIds: [100008] },
  { id: 22, name: '车牌识别增强', serviceId: '300055', categoryId: 1, algorithmIds: ['1088'], eventIds: [100008] },
  { id: 23, name: '烟火侦测增强', serviceId: '300056', categoryId: 1, algorithmIds: ['1082'], eventIds: [] },
  { id: 24, name: '声音检测增强', serviceId: '300057', categoryId: 1, algorithmIds: ['1004'], eventIds: [100003] }
]
store.services = JSON.parse(JSON.stringify(initialServices))


export function getAlgorithmServiceId(algorithmId) {
  const svc = store.services.find(s => s.algorithmIds.includes(algorithmId))
  return svc ? svc.serviceId : '-'
}

export function getAllAlgorithmServices(algorithmId) {
  return store.services.filter(s => s.algorithmIds.includes(algorithmId))
}

export function getAlgorithmEvents(algorithmId) {
  const algo = store.algorithms.find(a => a.algorithmId === algorithmId)
  const algoEventIds = (() => { try { return JSON.parse(algo?.eventIds || '[]') } catch { return [] } })()
  const svcs = store.services.filter(s => s.algorithmIds.includes(algorithmId))
  const svcEventIds = svcs.flatMap(s => s.eventIds)
  return [...new Set([...algoEventIds, ...svcEventIds])]
}

export function listServices() {
  return { code: 0, data: { list: JSON.parse(JSON.stringify(store.services)) } }
}

// ---- 算法 CRUD ----

export function listAlgorithms({ page, pageSize, keyword } = {}) {
  let list = [...store.algorithms]
  if (keyword) {
    const kw = keyword.toLowerCase()
    list = list.filter(a => {
      const name = (() => { try { return JSON.parse(a.algorithmName || '{}')['1'] || '' } catch { return '' } })()
      return a.algorithmId.toLowerCase().includes(kw) || name.includes(kw)
    })
  }
  const total = list.length
  const p = page || 1
  const ps = pageSize || 20
  const start = (p - 1) * ps
  return { code: 0, data: { list: list.slice(start, start + ps), total } }
}

export function getAlgorithm(id) {
  const algo = store.algorithms.find(a => a.id === id)
  if (!algo) return { code: 1, message: '算法不存在' }
  return { code: 0, data: JSON.parse(JSON.stringify(algo)) }
}

export function addAlgorithm(data) {
  const item = {
    id: nextId(),
    algorithmId: data.algorithmId,
    algorithmIcon: data.algorithmIcon || '',
    algorithmName: data.algorithmName || '{}',
    descr: data.descr || '',
    capabilities: data.capabilities || '{}',
    capabilityIds: data.capabilityIds || '[]',
    eventIds: data.eventIds || '[]',
    algorithmType: data.algorithmType || 'device',
    referencedCount: 0
  }
  store.algorithms.push(item)
  return { code: 0 }
}

export function updateAlgorithm(data) {
  const idx = store.algorithms.findIndex(a => a.id === data.id)
  if (idx === -1) return { code: 1, message: '算法不存在' }
  const cur = store.algorithms[idx]
  if (data.algorithmId !== undefined) cur.algorithmId = data.algorithmId
  if (data.algorithmIcon !== undefined) cur.algorithmIcon = data.algorithmIcon
  if (data.algorithmName !== undefined) cur.algorithmName = data.algorithmName
  if (data.descr !== undefined) cur.descr = data.descr
  if (data.capabilities !== undefined) cur.capabilities = data.capabilities
  if (data.capabilityIds !== undefined) cur.capabilityIds = data.capabilityIds
  if (data.eventIds !== undefined) cur.eventIds = data.eventIds
  if (data.serviceIds !== undefined) cur.serviceIds = data.serviceIds
  if (data.algorithmType !== undefined) cur.algorithmType = data.algorithmType
  // 更新事件引用计数
  _updateEventRefCounts()
  return { code: 0 }
}

export function deleteAlgorithm(id) {
  const idx = store.algorithms.findIndex(a => a.id === id)
  if (idx === -1) return { code: 1, message: '算法不存在' }
  store.algorithms.splice(idx, 1)
  _updateEventRefCounts()
  return { code: 0 }
}

// ---- 事件 CRUD ----

export function listEvents({ page, pageSize, keyword } = {}) {
  let list = [...store.events]
  if (keyword) {
    const kw = keyword.toLowerCase()
    list = list.filter(e => {
      const name = (() => { try { return JSON.parse(e.eventName || '{}')['1'] || '' } catch { return '' } })()
      return String(e.eventId).includes(kw) || name.includes(kw)
    })
  }
  const total = list.length
  const p = page || 1
  const ps = pageSize || 20
  const start = (p - 1) * ps
  return { code: 0, data: { list: list.slice(start, start + ps), total } }
}

export function allEvents() {
  return { code: 0, data: { list: JSON.parse(JSON.stringify(store.events)) } }
}

export function getModules() {
  return JSON.parse(JSON.stringify(store.modules))
}

export function getCapabilitiesByIds(identifiers) {
  if (!identifiers || !identifiers.length) return []
  return store.capabilities.filter(c => identifiers.includes(c.identifier)).map(c => JSON.parse(JSON.stringify(c)))
}

export function getAllCapabilities() {
  return JSON.parse(JSON.stringify(store.capabilities))
}

export function getEvent(id) {
  const evt = store.events.find(e => e.id === id)
  if (!evt) return { code: 1, message: '事件不存在' }
  return { code: 0, data: JSON.parse(JSON.stringify(evt)) }
}

export function addEvent(data) {
  const item = {
    id: nextId(),
    eventId: data.eventId,
    eventName: data.eventName || '{}',
    category: data.category || '',
    descr: data.descr || '{}',
    pushCopy: data.pushCopy || '{}',
    referencedCount: 0
  }
  store.events.push(item)
  return { code: 0 }
}

export function updateEvent(data) {
  const idx = store.events.findIndex(e => e.id === data.id)
  if (idx === -1) return { code: 1, message: '事件不存在' }
  const cur = store.events[idx]
  if (data.eventId !== undefined) cur.eventId = data.eventId
  if (data.eventName !== undefined) cur.eventName = data.eventName
  if (data.category !== undefined) cur.category = data.category
  if (data.descr !== undefined) cur.descr = data.descr
  if (data.pushCopy !== undefined) cur.pushCopy = data.pushCopy
  return { code: 0 }
}

export function deleteEvent(id) {
  const idx = store.events.findIndex(e => e.id === id)
  if (idx === -1) return { code: 1, message: '事件不存在' }
  store.events.splice(idx, 1)
  // 清理算法中对事件的引用
  store.algorithms.forEach(a => {
    try {
      const eids = JSON.parse(a.eventIds || '[]')
      a.eventIds = JSON.stringify(eids.filter(eid => eid !== store.events[idx]?.eventId))
    } catch { /* ignore */ }
  })
  return { code: 0 }
}

function _updateEventRefCounts() {
  const counts = {}
  store.algorithms.forEach(a => {
    try {
      JSON.parse(a.eventIds || '[]').forEach(eid => {
        counts[eid] = (counts[eid] || 0) + 1
      })
    } catch { /* ignore */ }
  })
  store.events.forEach(e => { e.referencedCount = counts[e.eventId] || 0 })
  store.algorithms.forEach(a => {
    try {
      a.referencedCount = store.algorithms.filter(o => o !== a && o.capabilities === a.capabilities).length + 1
    } catch { a.referencedCount = 0 }
  })
}


// ===================== 类目演示数据 =====================
// 摄像机通用（父级）：3 个平台服务 + 7 个 APP 配置项
;[1, 2, 7].forEach(sid => store.categoryServices.push({ categoryId: _catIpc, serviceId: sid, excluded: false, enabled: true }))
APP_CONFIG_ITEMS.forEach(item => store.categoryAppConfigs.push({ categoryId: _catIpc, appConfigId: item.id, excluded: false }))
// 长电球机（子类目）：移除父级的「低功耗PIR检测」
store.categoryServices.push({ categoryId: _catPtz, serviceId: 7, excluded: true })
// 低功耗摄像机（子类目）：继承父级全部服务，再加一个
store.categoryServices.push({ categoryId: _catLowCam, serviceId: 3, excluded: false, enabled: true })
