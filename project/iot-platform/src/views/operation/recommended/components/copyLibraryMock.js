/**
 * 文案库 —— 原型阶段本地数据
 *
 * 结构：
 *   文案类别 category（如「新购」）1 —— N 文案套 copySet（如「新购-标准版」「新购-大促版」）
 *   每套文案 = 16 语言 × 4 字段（title / mainTitle / subTitle / buttonText）
 *   推荐位漏斗的每个漏斗位选择「场景模版 + 文案套」：模版只负责样式（颜色 / 宣传图），
 *   文案套负责 16 语言文本，两者在漏斗侧组合。
 *
 * 后端 `recommend/copyLibrary/*` 接口就绪后，删除本文件的 MOCK 常量即可。
 */
import { SCENE_LANGS, countLangCoverage } from './sceneTemplateMock.js'

/** 文案类别（可增删改） */
export const COPY_CATEGORIES = [
  { id: 'purchase', name: '新购', desc: '首次购买云存储套餐' },
  { id: 'renew', name: '续费', desc: '套餐到期前续费提醒' },
  { id: 'upgrade', name: '套餐升级', desc: '容量不足引导升档' },
  { id: 'expand', name: '扩容加购', desc: '在原套餐上追加容量' },
  { id: 'activity', name: '活动促单', desc: '限时折扣 / 补贴' },
]

/** 文案套（原型数据：中文 + 英语 + 日语已填，其余语言用「AI 翻译」一键补齐） */
export const MOCK_COPY_SETS = [
  {
    id: 'CP_NEW_001',
    name: '新购-标准版',
    categoryId: 'purchase',
    status: 1,
    updatedAt: '2026-11-02 10:20',
    refCount: 2,
    content: {
      1: { title: 'VIP专享扩容', mainTitle: '云空间不够用？', subTitle: '升级更大容量，录像永久保存', buttonText: '限时补贴价', source: 'manual' },
      2: { title: 'VIP Storage', mainTitle: 'Running out of space?', subTitle: 'Upgrade for more space, keep clips forever', buttonText: 'Limited offer', source: 'manual' },
      5: { title: 'VIP拡張', mainTitle: '容量が足りない？', subTitle: '大容量にアップグレード、録画を永久保存', buttonText: '期間限定価格', source: 'manual' },
    },
  },
  {
    id: 'CP_NEW_002',
    name: '新购-大促版',
    categoryId: 'purchase',
    status: 1,
    updatedAt: '2026-10-31 16:02',
    refCount: 1,
    content: {
      1: { title: '限时 5 折', mainTitle: '云空间扩容特惠', subTitle: '今天开通，全年最低价', buttonText: '立省 ¥60', source: 'manual' },
      2: { title: '50% OFF', mainTitle: 'Storage deal', subTitle: 'Best price this year', buttonText: 'Save ¥60', source: 'manual' },
      5: { title: '期間限定50%OFF', mainTitle: 'ストレージ拡張セール', subTitle: '本日開通で年間最安値', buttonText: '60元お得', source: 'manual' },
    },
  },
  {
    id: 'CP_RENEW_001',
    name: '续费-到期提醒',
    categoryId: 'renew',
    status: 1,
    updatedAt: '2026-10-29 09:15',
    refCount: 0,
    content: {
      1: { title: '即将到期', mainTitle: '套餐将在 3 天后到期', subTitle: '续费后继续享受云端存储', buttonText: '立即续费', source: 'manual' },
      2: { title: 'Expiring soon', mainTitle: 'Your plan ends in 3 days', subTitle: 'Renew to keep cloud storage', buttonText: 'Renew now', source: 'manual' },
    },
  },
  {
    id: 'CP_UPG_001',
    name: '升级-容量不足',
    categoryId: 'upgrade',
    status: 1,
    updatedAt: '2026-11-01 18:40',
    refCount: 3,
    content: {
      1: { title: 'VIP专享扩容', mainTitle: '云空间不够用？', subTitle: '升级更大容量，录像永久保存', buttonText: '限时补贴价', source: 'manual' },
      2: { title: 'VIP Storage', mainTitle: 'Running out of space?', subTitle: 'Upgrade for more space, keep clips forever', buttonText: 'Limited offer', source: 'manual' },
      5: { title: 'VIP拡張', mainTitle: '容量が足りない？', subTitle: '大容量にアップグレード、録画を永久保存', buttonText: '期間限定価格', source: 'manual' },
    },
  },
  {
    id: 'CP_UPG_002',
    name: '升级-限时补贴版',
    categoryId: 'upgrade',
    status: 1,
    updatedAt: '2026-10-30 14:05',
    refCount: 1,
    content: {
      1: { title: '限时补贴', mainTitle: '容量告急，升级立减', subTitle: '升级 200GB 及以上，立省 ¥60', buttonText: '立即升级', source: 'manual' },
      2: { title: 'Limited subsidy', mainTitle: 'Low on space? Upgrade now', subTitle: 'Save ¥60 on 200GB or more', buttonText: 'Upgrade', source: 'manual' },
      5: { title: '期間限定補助', mainTitle: '容量不足？今すぐアップグレード', subTitle: '200GB以上で60元お得', buttonText: '今すぐアップグレード', source: 'manual' },
    },
  },
  {
    id: 'CP_EXP_001',
    name: '扩容-追加容量',
    categoryId: 'expand',
    status: 1,
    updatedAt: '2026-10-28 09:40',
    refCount: 0,
    content: {
      1: { title: '容量包加购', mainTitle: '云空间不够？加购容量包', subTitle: '随时加购，立即生效', buttonText: '去加购', source: 'manual' },
      2: { title: 'Add-on storage', mainTitle: 'Need more space?', subTitle: 'Add capacity anytime, effective immediately', buttonText: 'Add now', source: 'manual' },
      5: { title: '容量追加', mainTitle: '容量が足りない？', subTitle: 'いつでも追加、すぐ反映', buttonText: '追加する', source: 'manual' },
    },
  },
  {
    id: 'CP_EXP_002',
    name: '扩容-大容量包',
    categoryId: 'expand',
    status: 1,
    updatedAt: '2026-10-27 17:12',
    refCount: 0,
    content: {
      1: { title: '大容量更划算', mainTitle: '一次加购，全年够用', subTitle: '大容量容量包，单价更低', buttonText: '查看容量包', source: 'manual' },
      2: { title: 'Bigger is cheaper', mainTitle: 'One add-on, a whole year', subTitle: 'Lower unit price for larger packs', buttonText: 'View packs', source: 'manual' },
      5: { title: '大容量がお得', mainTitle: '一度の追加で一年分', subTitle: '大容量パックは単価が安い', buttonText: 'パックを見る', source: 'manual' },
    },
  },
  {
    id: 'CP_ACT_001',
    name: '活动-节日促单',
    categoryId: 'activity',
    status: 0,
    updatedAt: '2026-10-20 11:30',
    refCount: 0,
    content: {
      1: { title: '节日特惠', mainTitle: '双十一云存储狂欢', subTitle: '错过再等一年', buttonText: '抢先囤货', source: 'manual' },
    },
  },
]

/** 新建一套文案时的空壳 */
export function createEmptyCopySet(categoryId = 'purchase') {
  return {
    id: '',
    name: '',
    categoryId,
    status: 1,
    updatedAt: '',
    refCount: 0,
    content: { 1: { title: '', mainTitle: '', subTitle: '', buttonText: '', source: 'manual' } },
  }
}

export function getCategoryName(categoryId) {
  return COPY_CATEGORIES.find((c) => c.id === categoryId)?.name || '-'
}

/** 某类别下的文案套 */
export function filterByCategory(list, categoryId) {
  if (!categoryId) return list
  return list.filter((item) => item.categoryId === categoryId)
}

/** 语言覆盖度，直接复用模版的统计口径 */
export { countLangCoverage }

/** 语言短标签，用于 AI 翻译占位 */
const LANG_SHORT = SCENE_LANGS.reduce((acc, item) => {
  acc[item.value] = item.label.slice(0, 2)
  return acc
}, {})

/**
 * 原型模拟 AI 翻译：以英语译文为源，为其余语言生成带语言前缀的占位译文。
 * 真实实现由后端调 LLM 返回，且不扩写、超长自动换短词。
 */
export function mockTranslateContent(content) {
  const en = content['2'] || content['1'] || {}
  const result = { ...content }
  SCENE_LANGS.forEach((lang) => {
    const key = lang.value
    if (key === '1' || key === '2') return
    if (result[key] && result[key].mainTitle) return
    result[key] = {
      title: en.title ? `[${LANG_SHORT[key]}] ${en.title}` : '',
      mainTitle: en.mainTitle ? `[${LANG_SHORT[key]}] ${en.mainTitle}` : '',
      subTitle: en.subTitle ? `[${LANG_SHORT[key]}] ${en.subTitle}` : '',
      buttonText: en.buttonText ? `[${LANG_SHORT[key]}] ${en.buttonText}` : '',
      source: 'ai',
    }
  })
  return result
}
