/**
 * 场景模版 —— 原型阶段本地数据
 *
 * 说明：后端 `recommend/sceneTemplate/*` 接口就绪后，删除本文件的 MOCK 常量，
 * 改为在 SceneTemplateList / SceneTemplateDrawer 中调用 @/api/operation/recommend.js。
 */
import language from '@/components/multilingual/language.json'

/** 17 种语言（1 = 中文简体，为主语言） */
export const SCENE_LANGS = language

/** 语言编号 → 展示名 */
export const LANG_LABEL = language.reduce((acc, item) => {
  acc[item.value] = item.label
  return acc
}, {})

/** 文案字段定义（与后端 content 结构一一对应） */
export const CONTENT_FIELDS = [
  { key: 'title', label: '① 顶部标签 title', placeholder: '如：VIP专享扩容', maxlength: 16 },
  { key: 'mainTitle', label: '② 主标题 mainTitle', placeholder: '如：云空间不够用？', maxlength: 24, required: true },
  { key: 'subTitle', label: '③ 副标题 subTitle', placeholder: '如：升级更大容量，录像永久保存', maxlength: 40 },
  { key: 'buttonText', label: '④ 按钮角标 buttonText', placeholder: '如：限时补贴价（拼在价格后：¥0.25/天 · 限时补贴价）', maxlength: 16 },
]

/** AI 翻译结果（原型模拟：真实实现由后端调 LLM 返回） */
export const MOCK_AI_CONTENT = {
  2: { title: 'VIP Storage', mainTitle: 'Running out of space?', subTitle: 'Upgrade for more space, keep clips forever', buttonText: 'Limited offer' },
  3: { title: 'VIP專屬擴容', mainTitle: '雲端空間不夠用？', subTitle: '升級更大容量，錄影永久保存', buttonText: '限時補貼價' },
  4: { title: 'Stockage VIP', mainTitle: "Espace insuffisant ?", subTitle: "Plus d'espace, clips conservés à vie", buttonText: 'Offre limitée' },
  5: { title: 'VIP拡張', mainTitle: '容量が足りない？', subTitle: '大容量にアップグレード、録画を永久保存', buttonText: '期間限定価格' },
  6: { title: 'Almacenamiento VIP', mainTitle: '¿Sin espacio?', subTitle: 'Más espacio, grabaciones para siempre', buttonText: 'Oferta limitada' },
  7: { title: 'VIP 확장', mainTitle: '저장 공간 부족?', subTitle: '더 큰 용량으로 업그레이드, 녹화 영구 보관', buttonText: '한정 혜택가' },
  8: { title: 'VIP-Speicher', mainTitle: 'Speicher voll?', subTitle: 'Mehr Speicher, Aufnahmen dauerhaft behalten', buttonText: 'Zeitangebot' },
  9: { title: 'Spazio VIP', mainTitle: 'Spazio finito?', subTitle: 'Più spazio, video sempre salvati', buttonText: 'Offerta limitata' },
  10: { title: 'VIP-хранилище', mainTitle: 'Мало места?', subTitle: 'Больше места, записи навсегда', buttonText: 'Цена ограничена' },
  11: { title: 'Armazenamento VIP', mainTitle: 'Sem espaço?', subTitle: 'Mais espaço, gravações para sempre', buttonText: 'Oferta limitada' },
  12: { title: 'VIP mở rộng', mainTitle: 'Hết dung lượng?', subTitle: 'Nâng cấp dung lượng, giữ video mãi mãi', buttonText: 'Ưu đãi giới hạn' },
  13: { title: 'ขยายพื้นที่ VIP', mainTitle: 'พื้นที่เต็ม?', subTitle: 'อัปเกรดพื้นที่ใหญ่ขึ้น เก็บวิดีโอถาวร', buttonText: 'ราคาพิเศษ' },
  14: { title: 'VIP Alan', mainTitle: 'Yer doldu mu?', subTitle: 'Daha fazla alan, kayıtlar kalıcı', buttonText: 'Sınırlı fiyat' },
  15: { title: 'فضای VIP', mainTitle: 'فضا کافی نیست؟', subTitle: 'فضای بیشتر، فیلم‌ها همیشگی', buttonText: 'قیمت محدود' },
  16: { title: 'Perluas VIP', mainTitle: 'Ruang penuh?', subTitle: 'Perbesar kapasitas, rekaman tersimpan', buttonText: 'Harga promo' },
  17: { title: 'مساحة VIP', mainTitle: 'المساحة غير كافية؟', subTitle: 'قم بالترقية لمساحة أكبر واحتفظ بالتسجيلات للأبد', buttonText: 'سعر مخفض' },
}

/**
 * 文案预览用示例文案（仅用于模版抽屉里的效果预览）
 *
 * 模版本身不承载文案：最终投放用哪一套文案，由「推荐位套餐漏斗」的漏斗位选择文案套决定。
 * 这里的中文取自文案库默认话术，其余语言复用 MOCK_AI_CONTENT。
 */
export const SAMPLE_CONTENT = {
  1: { title: 'VIP专享扩容', mainTitle: '云空间不够用？', subTitle: '升级更大容量，录像永久保存', buttonText: '限时补贴价' },
  ...MOCK_AI_CONTENT,
}

/** 默认颜色风格（主色取自设计规范 #2b2933） */
export const DEFAULT_COLORS = {
  mainColor: '#2b2933',
  accentColor: '#ff7a1a',
  backgroundColor: '#ffffff',
  subTitleColor: '#6b6875',
  /** 主按钮背景色（价格 + 角标胶囊），默认沿用客户端品牌蓝 */
  buttonBgColor: '#1677ff',
  /** 主按钮文字色 */
  buttonTextColor: '#ffffff',
}

/**
 * 按钮角标图（浮在「¥0.25/天 · 限时补贴价」胶囊右上角）
 *
 * 与宣传图一样走「单图上传」：运营按投放场景上传小火箭 / 小火花等素材。
 * 后端字段建议：badgeImage（图片 URL 字符串，空串表示不展示角标）。
 * 下面两张是原型演示用的示例图（data URI），正式数据由运营上传覆盖。
 */
function svgImage(svg) {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export const BADGE_SAMPLE_ROCKET = svgImage(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#ff5a1f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/></svg>'
)

export const BADGE_SAMPLE_SPARK = svgImage(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffb020"><path d="M11.2 2.6 13.1 8l5.4 1.9-5.4 1.9-1.9 5.4-1.9-5.4L3.9 9.9 9.3 8z"/></svg>'
)

/**
 * 弹窗背景图（整图铺满弹窗，图片优先于背景色）
 *
 * 后端字段建议：backgroundImage（图片 URL 字符串，空串 = 用 colors.backgroundColor 纯色）。
 * 下面是原型演示用的示例图（data URI），正式数据由运营上传覆盖。
 */
export const BACKGROUND_SAMPLE = svgImage(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 750 1000"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2b7a"/><stop offset="45%" stop-color="#5b3fd6"/><stop offset="100%" stop-color="#241a4d"/></linearGradient></defs><rect width="750" height="1000" fill="url(#bg)"/><circle cx="620" cy="180" r="180" fill="#ffffff" opacity="0.08"/><circle cx="120" cy="860" r="240" fill="#ffffff" opacity="0.06"/></svg>'
)

/** 空白表单 */
export function createEmptyForm(appCode = '') {
  return {
    id: null,
    appCode,
    code: '',
    name: '',
    type: 'package_upgrade',
    colors: { ...DEFAULT_COLORS },
    /** 宣传图（中文版，图内文案为中文），简体 / 繁体共用 */
    images: [],
    /** 宣传图（英文版，图内文案为英文），非中文语言使用 */
    imagesEn: [],
    /** 弹窗背景图 URL（空串 = 用 colors.backgroundColor 纯色） */
    backgroundImage: '',
    /** 按钮角标图 URL（空串 = 不展示角标） */
    badgeImage: '',
    status: 1,
    version: 1,
    updatedAt: '2026-11-02 10:12',
  }
}

/** 模版列表（原型数据） */
export const MOCK_SCENE_TEMPLATES = [
  {
    id: 1,
    appCode: 'CameraPro',
    code: 'TPL_UP_001',
    name: '云空间升级弹窗',
    type: 'package_upgrade',
    status: 1,
    version: 7,
    updatedAt: '2026-11-02 10:12',
    colors: { ...DEFAULT_COLORS },
    images: [],
    backgroundImage: BACKGROUND_SAMPLE,
    badgeImage: BADGE_SAMPLE_ROCKET,
  },
  {
    id: 2,
    appCode: 'CameraPro',
    code: 'TPL_UP_002',
    name: '云空间限时折扣',
    type: 'package_upgrade',
    status: 1,
    version: 3,
    updatedAt: '2026-11-01 18:40',
    colors: { ...DEFAULT_COLORS, accentColor: '#e5484d' },
    images: [],
    badgeImage: BADGE_SAMPLE_SPARK,
  },
  {
    id: 3,
    appCode: 'CameraPro',
    code: 'TPL_UP_003',
    name: '录像丢失提醒',
    type: 'package_upgrade',
    status: 0,
    version: 2,
    updatedAt: '2026-10-28 09:03',
    colors: { ...DEFAULT_COLORS },
    images: [],
  },
  {
    id: 4,
    appCode: 'CameraPro',
    code: 'TPL_UP_004',
    name: '首页容量提醒',
    type: 'package_upgrade',
    status: 1,
    version: 1,
    updatedAt: '2026-10-25 16:21',
    colors: { ...DEFAULT_COLORS },
    images: [],
  },
]

/** 变更历史（原型数据） */
export const MOCK_HISTORY = [
  { id: 5, action: '更新', operator: 'zhang.li', time: '2026-11-02 10:12', detail: '背景图 无 → bg_dark_001.png；宣传图顺序调整为 2 张横版图' },
  { id: 4, action: '更新', operator: 'zhang.li', time: '2026-11-02 09:40', detail: '主色 #3a3743 → #2b2933；宣传图 1 张 → 2 张' },
  { id: 3, action: '启用', operator: 'wang.fang', time: '2026-11-01 17:05', detail: '停用 → 启用，已重推 3 个引用漏斗' },
  { id: 2, action: '停用', operator: 'wang.fang', time: '2026-10-30 11:22', detail: '启用 → 停用，立即生效，APP 回退默认样式' },
  { id: 1, action: '创建', operator: 'zhang.li', time: '2026-10-28 14:08', detail: '创建模版 TPL_UP_001，配置颜色风格与 2 张宣传图' },
]

/** 统计语言覆盖数 */
export function countLangCoverage(content = {}) {
  return SCENE_LANGS.filter((l) => {
    const item = content[l.value]
    return item && (item.mainTitle || '').trim()
  }).length
}
