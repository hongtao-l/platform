<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  batchSetHelpFaqStatus,
  createHelpCategory,
  createHelpFaq,
  deleteHelpCategory,
  deleteHelpFaq,
  getHelpCenterContent,
  saveHelpCommonQuestions,
  setHelpCategoryStatus,
  setHelpFaqStatus,
  updateHelpCategory,
  updateHelpFaq,
} from '@/api/customer/csHelpCenter.js'

const props = defineProps({
  scopeType: { type: String, default: 'general' },
  appCode: { type: String, default: '' },
  appName: { type: String, default: '' },
  editable: { type: Boolean, default: true },
})
const emit = defineEmits(['changed'])
const { message, modal } = App.useApp()

const LIMITS = { title: 100, body: 5000, keywords: 10, keywordLen: 20, images: 9, categoryName: 50 }
const LANG_TABS = [
  { key: 'zh', label: '简体中文 *' },
  { key: 'en', label: 'English *' },
  { key: 'zh-Hant', label: '繁體中文' },
  { key: 'ja', label: '日本語' },
  { key: 'es', label: 'Español' },
]
const LANGS = LANG_TABS.map(l => l.key)

const loading = ref(false)
const loadError = ref(false)
const categories = ref([])
const faqs = ref([])
const commonIds = ref([])

const subTab = ref('faq')

const categoryMap = computed(() => new Map(categories.value.map(c => [c.id, c])))
const scopeLabel = computed(() => (props.scopeType === 'general' ? '通用 FAQ' : `指定 APP：${props.appName || props.appCode}`))

function formatTs(ts) {
  return ts ? dayjs.unix(Number(ts)).format('YYYY-MM-DD HH:mm:ss') : '-'
}
function categoryDisplayName(cat) {
  if (!cat) return '-'
  return cat.content?.zh || cat.content?.en || '-'
}
function faqDisplayTitle(faq) {
  return faq?.content?.zh?.title || faq?.content?.en?.title || '-'
}
function blankLangContent() {
  return Object.fromEntries(LANGS.map(l => [l, { title: '', body: '', keywords: [], images: [] }]))
}
function normalizeLangContent(raw) {
  const out = {}
  for (const l of LANGS) {
    const c = raw?.[l] || {}
    out[l] = {
      title: c.title || '',
      body: c.body || '',
      keywords: Array.isArray(c.keywords) ? [...c.keywords] : [],
      images: Array.isArray(c.images) ? [...c.images] : [],
    }
  }
  return out
}

/* ---------------- 加载内容 ---------------- */
async function reload() {
  loading.value = true
  loadError.value = false
  try {
    const res = await getHelpCenterContent({
      scopeType: props.scopeType,
      appCode: props.scopeType === 'app' ? props.appCode : undefined,
    })
    if (!res || res.code !== 0) {
      loadError.value = true
      message.error(res?.msg || '加载失败，请稍后重试')
      return
    }
    categories.value = res.data?.categories || []
    faqs.value = res.data?.faqs || []
    commonIds.value = res.data?.commonIds || []
    selectedRowKeys.value = []
  } catch (e) {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.scopeType, props.appCode],
  () => {
    subTab.value = 'faq'
    page.value = 1
    resetFaqFilters(false)
    reload()
  },
)

/* ---------------- FAQ 管理 ---------------- */
const filters = reactive({ categoryId: '', status: '', common: '', keyword: '' })
const page = ref(1)
const pageSize = ref(20)
const selectedRowKeys = ref([])
const batching = ref(false)

const categoryFilterOptions = computed(() => [
  { value: '', label: '全部分类' },
  ...categories.value
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map(c => ({ value: c.id, label: `${categoryDisplayName(c)}${c.status === 1 ? '' : '（已停用）'}` })),
])
const categorySelectOptions = computed(() =>
  categories.value
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map(c => ({ value: c.id, label: `${categoryDisplayName(c)}${c.status === 1 ? '' : '（已停用）'}`, disabled: c.status !== 1 })),
)
const statusFilterOptions = [
  { value: '', label: '全部状态' },
  { value: '1', label: '已上架' },
  { value: '0', label: '已下架' },
]
const commonFilterOptions = [
  { value: '', label: '常见问题：全部' },
  { value: 'yes', label: '常见问题：是' },
  { value: 'no', label: '常见问题：否' },
]

function resetFaqFilters(reloadPage = true) {
  filters.categoryId = ''
  filters.status = ''
  filters.common = ''
  filters.keyword = ''
  if (reloadPage) page.value = 1
}
function applyFilters() {
  page.value = 1
}

const filteredFaqs = computed(() => {
  const kw = filters.keyword.trim().toLowerCase()
  return faqs.value
    .filter(f => {
      if (filters.categoryId && f.categoryId !== filters.categoryId) return false
      if (filters.status !== '' && String(f.status) !== filters.status) return false
      const isCommon = commonIds.value.includes(f.id)
      if (filters.common === 'yes' && !isCommon) return false
      if (filters.common === 'no' && isCommon) return false
      if (kw) {
        const title = `${f.content?.zh?.title || ''} ${f.content?.en?.title || ''}`.toLowerCase()
        const kws = [...(f.content?.zh?.keywords || []), ...(f.content?.en?.keywords || [])].join(' ').toLowerCase()
        if (!title.includes(kw) && !kws.includes(kw)) return false
      }
      return true
    })
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0) || (b.updatedAt || 0) - (a.updatedAt || 0))
})

watch(
  () => [filters.categoryId, filters.status, filters.common, filters.keyword],
  () => { page.value = 1 },
)
watch(filteredFaqs, (list) => {
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (page.value > totalPages) page.value = totalPages
})

const pagedFaqs = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredFaqs.value.slice(start, start + pageSize.value)
})
const faqPagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: filteredFaqs.value.length,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: t => `共 ${t} 条`,
}))
function handleFaqTableChange(pag) {
  if (!pag) return
  page.value = pag.current || 1
  pageSize.value = pag.pageSize || 20
}
const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: keys => { selectedRowKeys.value = keys },
}))
function clearSelection() {
  selectedRowKeys.value = []
}

const faqColumns = [
  { title: 'FAQ 标题', key: 'title', ellipsis: true },
  { title: '所属分类', key: 'category', width: 150 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '常见问题', key: 'common', width: 110, align: 'center' },
  { title: '排序', key: 'order', width: 80, align: 'center' },
  { title: '更新时间', key: 'updatedAt', width: 170 },
  { title: '操作', key: 'action', width: 320, fixed: 'right' },
]

function onSearchEnter() {
  applyFilters()
}

/* ---------------- FAQ 新增/编辑抽屉 ---------------- */
const faqDrawerOpen = ref(false)
const savingFaq = ref(false)
const activeLang = ref('zh')
const kwInput = ref('')
const faqSnapshot = ref('')
const faqForm = reactive({
  id: null,
  categoryId: '',
  order: 0,
  status: 1,
  common: false,
  content: blankLangContent(),
})
const currentLangContent = computed(() => faqForm.content[activeLang.value])
const activeLangLabel = computed(() => (LANG_TABS.find(l => l.key === activeLang.value) || {}).label.replace(' *', '') || '')
const faqDirty = computed(() => JSON.stringify(faqForm) !== faqSnapshot.value)

function resetFaqForm(data) {
  faqForm.id = data?.id || null
  faqForm.categoryId = data?.categoryId || ''
  faqForm.order = Number(data?.order) || 0
  faqForm.status = data?.status === 0 ? 0 : 1
  faqForm.common = Boolean(data?.common)
  faqForm.content = normalizeLangContent(data?.content)
}
function openCreateFaq() {
  if (!props.editable) return
  activeLang.value = 'zh'
  kwInput.value = ''
  resetFaqForm(null)
  faqSnapshot.value = JSON.stringify(faqForm)
  faqDrawerOpen.value = true
}
function openEditFaq(record) {
  if (!props.editable) return
  activeLang.value = 'zh'
  kwInput.value = ''
  resetFaqForm({ ...record, common: commonIds.value.includes(record.id) })
  faqSnapshot.value = JSON.stringify(faqForm)
  faqDrawerOpen.value = true
}
function requestFaqClose() {
  if (savingFaq.value) return
  if (faqDirty.value) {
    modal.confirm({
      title: '内容尚未保存，确定离开吗？',
      okText: '确定离开',
      cancelText: '取消',
      onOk: () => { faqDrawerOpen.value = false },
    })
    return
  }
  faqDrawerOpen.value = false
}

function addKeyword() {
  const raw = kwInput.value.trim()
  if (!raw) return
  if (raw.length > LIMITS.keywordLen) {
    message.warning(`单个关键词不超过 ${LIMITS.keywordLen} 字`)
    return
  }
  const list = currentLangContent.value.keywords
  if (list.includes(raw)) {
    kwInput.value = ''
    return
  }
  if (list.length >= LIMITS.keywords) {
    message.warning(`最多添加 ${LIMITS.keywords} 个关键词`)
    return
  }
  list.push(raw)
  kwInput.value = ''
}
function removeKeyword(index) {
  currentLangContent.value.keywords.splice(index, 1)
}
function handleImageUpload({ file, onSuccess, onError }) {
  if (!file) return
  if (!String(file.type || '').startsWith('image/')) {
    message.warning('仅支持上传图片文件')
    onError?.(new Error('invalid type'))
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    message.warning('单张图片大小不能超过 2MB')
    onError?.(new Error('too large'))
    return
  }
  const list = currentLangContent.value.images
  if (list.length >= LIMITS.images) {
    message.warning(`每个语言最多上传 ${LIMITS.images} 张图片`)
    onError?.(new Error('too many'))
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    if (currentLangContent.value.images.length >= LIMITS.images) {
      message.warning(`每个语言最多上传 ${LIMITS.images} 张图片`)
      return
    }
    currentLangContent.value.images.push(String(reader.result || ''))
    onSuccess?.({ url: 'mock' })
  }
  reader.onerror = () => {
    message.error('图片读取失败')
    onError?.(reader.error)
  }
  reader.readAsDataURL(file)
}
function removeImage(index) {
  currentLangContent.value.images.splice(index, 1)
}
function validateFaqForm() {
  if (!faqForm.categoryId) return '请选择所属分类'
  for (const lang of ['zh', 'en']) {
    const c = faqForm.content[lang]
    const label = lang === 'zh' ? '中文' : '英文'
    if (!c.title.trim()) return `请输入${label}标题`
    if (c.title.trim().length > LIMITS.title) return `标题不能超过 ${LIMITS.title} 字`
    if (!c.body.trim()) return `请输入${label}解答内容`
    if (c.body.trim().length > LIMITS.body) return `解答内容不能超过 ${LIMITS.body} 字`
    if (c.keywords.length > LIMITS.keywords) return `每条 FAQ 最多添加 ${LIMITS.keywords} 个关键词`
    if (c.keywords.some(k => k.length > LIMITS.keywordLen)) return `单个关键词不超过 ${LIMITS.keywordLen} 字`
    if (c.images.length > LIMITS.images) return `每个语言最多上传 ${LIMITS.images} 张图片`
  }
  for (const lang of LANGS.filter(l => l !== 'zh' && l !== 'en')) {
    const c = faqForm.content[lang]
    const t = c.title.trim()
    const b = c.body.trim()
    if ((t && !b) || (!t && b)) return '其他语言的标题与解答内容需同时填写'
    if (t.length > LIMITS.title) return `标题不能超过 ${LIMITS.title} 字`
    if (b.length > LIMITS.body) return `解答内容不能超过 ${LIMITS.body} 字`
    if (c.keywords.length > LIMITS.keywords) return `每条 FAQ 最多添加 ${LIMITS.keywords} 个关键词`
    if (c.keywords.some(k => k.length > LIMITS.keywordLen)) return `单个关键词不超过 ${LIMITS.keywordLen} 字`
    if (c.images.length > LIMITS.images) return `每个语言最多上传 ${LIMITS.images} 张图片`
  }
  const order = Number(faqForm.order)
  if (!Number.isInteger(order) || order < 0 || order > 9999) return '排序值需为 0–9999 的整数'
  return ''
}
function buildFaqPayload() {
  const content = {}
  for (const l of LANGS) {
    const c = faqForm.content[l]
    content[l] = {
      title: c.title.trim(),
      body: c.body.trim(),
      keywords: c.keywords.map(k => k.trim()).filter(Boolean),
      images: [...c.images],
    }
  }
  return {
    id: faqForm.id || undefined,
    categoryId: faqForm.categoryId,
    order: Number(faqForm.order),
    status: Number(faqForm.status) ? 1 : 0,
    content,
  }
}
async function saveFaq() {
  if (!props.editable || savingFaq.value) return
  const err = validateFaqForm()
  if (err) {
    message.warning(err)
    return
  }
  const willAddCommon = faqForm.common && !commonIds.value.includes(faqForm.id)
  if (willAddCommon && commonIds.value.length >= 10) {
    message.warning('常见问题最多设置 10 条，请先在「常见问题」中移除一条')
    return
  }
  savingFaq.value = true
  try {
    const payload = {
      scopeType: props.scopeType,
      appCode: props.scopeType === 'app' ? props.appCode : undefined,
      faq: buildFaqPayload(),
    }
    const res = faqForm.id ? await updateHelpFaq(payload) : await createHelpFaq(payload)
    if (!res || res.code !== 0) {
      message.error(res?.msg || '操作失败，请稍后重试')
      return
    }
    const saved = res.data
    const currentlyCommon = commonIds.value.includes(saved.id)
    if (faqForm.common && !currentlyCommon) {
      const cres = await saveHelpCommonQuestions({
        scopeType: props.scopeType,
        appCode: props.scopeType === 'app' ? props.appCode : undefined,
        commonIds: [...commonIds.value, saved.id],
      })
      if (!cres || cres.code !== 0) message.error(cres?.msg || '常见问题保存失败')
    } else if (!faqForm.common && currentlyCommon) {
      const cres = await saveHelpCommonQuestions({
        scopeType: props.scopeType,
        appCode: props.scopeType === 'app' ? props.appCode : undefined,
        commonIds: commonIds.value.filter(id => id !== saved.id),
      })
      if (!cres || cres.code !== 0) message.error(cres?.msg || '常见问题保存失败')
    }
    message.success(faqForm.id ? '保存成功' : '新增成功')
    faqSnapshot.value = JSON.stringify(faqForm)
    faqDrawerOpen.value = false
    await reload()
    emit('changed')
  } finally {
    savingFaq.value = false
  }
}

/* ---------------- FAQ 行操作 ---------------- */
function confirmDeleteFaq(record) {
  if (!props.editable) return
  modal.confirm({
    title: `确定删除「${faqDisplayTitle(record)}」吗？`,
    content: '删除后不可恢复，APP 端下次拉取将不再展示该内容。',
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteHelpFaq({
        scopeType: props.scopeType,
        appCode: props.scopeType === 'app' ? props.appCode : undefined,
        id: record.id,
      })
      if (!res || res.code !== 0) {
        message.error(res?.msg || '删除失败，请稍后重试')
        return
      }
      message.success('删除成功')
      await reload()
      emit('changed')
    },
  })
}
async function toggleFaqStatus(record) {
  if (!props.editable) return
  const next = record.status === 1 ? 0 : 1
  const res = await setHelpFaqStatus({
    scopeType: props.scopeType,
    appCode: props.scopeType === 'app' ? props.appCode : undefined,
    id: record.id,
    status: next,
  })
  if (!res || res.code !== 0) {
    message.error(res?.msg || '操作失败，请稍后重试')
    return
  }
  message.success(next === 1 ? '已上架' : '已下架')
  await reload()
  emit('changed')
}
async function toggleCommon(record) {
  if (!props.editable) return
  const isCommon = commonIds.value.includes(record.id)
  if (!isCommon && commonIds.value.length >= 10) {
    message.warning('常见问题最多设置 10 条，请先在「常见问题」中移除一条')
    return
  }
  const nextIds = isCommon ? commonIds.value.filter(id => id !== record.id) : [...commonIds.value, record.id]
  const res = await saveHelpCommonQuestions({
    scopeType: props.scopeType,
    appCode: props.scopeType === 'app' ? props.appCode : undefined,
    commonIds: nextIds,
  })
  if (!res || res.code !== 0) {
    message.error(res?.msg || '操作失败，请稍后重试')
    return
  }
  message.success(isCommon ? '已取消常见问题' : '已设为常见问题')
  await reload()
  emit('changed')
}
function handleBatchStatus(status) {
  if (!props.editable || !selectedRowKeys.value.length) return
  const ids = [...selectedRowKeys.value]
  modal.confirm({
    title: `确定${status === 1 ? '上架' : '下架'}选中的 ${ids.length} 条 FAQ 吗？`,
    okText: status === 1 ? '上架' : '下架',
    cancelText: '取消',
    onOk: async () => {
      batching.value = true
      try {
        const res = await batchSetHelpFaqStatus({
          scopeType: props.scopeType,
          appCode: props.scopeType === 'app' ? props.appCode : undefined,
          ids,
          status,
        })
        if (!res || res.code !== 0) {
          message.error(res?.msg || '操作失败，请稍后重试')
          return
        }
        message.success(`批量${status === 1 ? '上架' : '下架'}成功`)
        await reload()
        emit('changed')
      } finally {
        batching.value = false
      }
    },
  })
}

/* ---------------- 分类管理 ---------------- */
const categoryColumns = [
  { title: '分类名称（中文）', key: 'name', ellipsis: true },
  { title: '排序', key: 'order', width: 80, align: 'center' },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: 'FAQ 数量', key: 'faqCount', width: 150, align: 'center' },
  { title: '更新时间', key: 'updatedAt', width: 170 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' },
]
const sortedCategories = computed(() =>
  categories.value.slice().sort((a, b) => (a.order || 0) - (b.order || 0) || (a.updatedAt || 0) - (b.updatedAt || 0)),
)
function categoryFaqCount(catId) {
  const list = faqs.value.filter(f => f.categoryId === catId)
  return { total: list.length, online: list.filter(f => f.status === 1).length }
}
const catModalOpen = ref(false)
const catSaving = ref(false)
const catForm = reactive({ id: null, order: 0, status: 1, content: { zh: '', en: '', 'zh-Hant': '', ja: '', es: '' } })
function openCreateCategory() {
  if (!props.editable) return
  catForm.id = null
  catForm.order = 0
  catForm.status = 1
  catForm.content = { zh: '', en: '', 'zh-Hant': '', ja: '', es: '' }
  catModalOpen.value = true
}
function openEditCategory(record) {
  if (!props.editable) return
  catForm.id = record.id
  catForm.order = Number(record.order) || 0
  catForm.status = record.status === 0 ? 0 : 1
  catForm.content = {
    zh: record.content?.zh || '',
    en: record.content?.en || '',
    'zh-Hant': record.content?.['zh-Hant'] || '',
    ja: record.content?.ja || '',
    es: record.content?.es || '',
  }
  catModalOpen.value = true
}
async function saveCategory() {
  if (!props.editable || catSaving.value) return
  if (!catForm.content.zh.trim()) { message.warning('请输入中文分类名称'); return }
  if (!catForm.content.en.trim()) { message.warning('请输入英文分类名称'); return }
  if (catForm.content.zh.trim().length > LIMITS.categoryName || catForm.content.en.trim().length > LIMITS.categoryName) {
    message.warning(`分类名称不能超过 ${LIMITS.categoryName} 字`)
    return
  }
  const order = Number(catForm.order)
  if (!Number.isInteger(order) || order < 0 || order > 9999) { message.warning('排序值需为 0–9999 的整数'); return }
  catSaving.value = true
  try {
    const payload = {
      scopeType: props.scopeType,
      appCode: props.scopeType === 'app' ? props.appCode : undefined,
      category: {
        id: catForm.id || undefined,
        order,
        status: Number(catForm.status) ? 1 : 0,
        content: Object.fromEntries(LANGS.map(l => [l, String(catForm.content[l] || '').trim()])),
      },
    }
    const res = catForm.id ? await updateHelpCategory(payload) : await createHelpCategory(payload)
    if (!res || res.code !== 0) {
      message.error(res?.msg || '操作失败，请稍后重试')
      return
    }
    message.success('保存成功')
    catModalOpen.value = false
    await reload()
    emit('changed')
  } finally {
    catSaving.value = false
  }
}
function toggleCategoryStatus(record) {
  if (!props.editable) return
  const next = record.status === 1 ? 0 : 1
  if (next === 0) {
    modal.confirm({
      title: `确定停用分类「${categoryDisplayName(record)}」吗？`,
      content: '停用后该分类及其下 FAQ 将不在 APP 展示（相关常见问题会自动移出）。',
      okText: '停用',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        const res = await setHelpCategoryStatus({
          scopeType: props.scopeType,
          appCode: props.scopeType === 'app' ? props.appCode : undefined,
          id: record.id,
          status: 0,
        })
        if (!res || res.code !== 0) {
          message.error(res?.msg || '操作失败，请稍后重试')
          return
        }
        message.success('已停用')
        await reload()
        emit('changed')
      },
    })
    return
  }
  setHelpCategoryStatus({
    scopeType: props.scopeType,
    appCode: props.scopeType === 'app' ? props.appCode : undefined,
    id: record.id,
    status: 1,
  }).then(async res => {
    if (!res || res.code !== 0) {
      message.error(res?.msg || '操作失败，请稍后重试')
      return
    }
    message.success('已启用')
    await reload()
    emit('changed')
  })
}
function confirmDeleteCategory(record) {
  if (!props.editable) return
  const count = categoryFaqCount(record.id).total
  if (count > 0) {
    modal.warning({
      title: '无法删除分类',
      content: `该分类下存在 ${count} 条 FAQ，请先迁移或删除后再删除分类。`,
      okText: '知道了',
    })
    return
  }
  modal.confirm({
    title: `确定删除分类「${categoryDisplayName(record)}」吗？`,
    content: '删除后不可恢复，APP 端下次拉取将不再展示该分类。',
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteHelpCategory({
        scopeType: props.scopeType,
        appCode: props.scopeType === 'app' ? props.appCode : undefined,
        id: record.id,
      })
      if (!res || res.code !== 0) {
        message.error(res?.msg || '删除失败，请稍后重试')
        return
      }
      message.success('删除成功')
      await reload()
      emit('changed')
    },
  })
}

/* ---------------- 常见问题 ---------------- */
const commonColumns = [
  { title: '序号', key: 'index', width: 70, align: 'center' },
  { title: 'FAQ 标题', key: 'title', ellipsis: true },
  { title: '所属分类', key: 'category', width: 160 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '操作', key: 'action', width: 220, fixed: 'right' },
]
const commonFaqs = computed(() => {
  const map = new Map(faqs.value.map(f => [f.id, f]))
  return commonIds.value.map(id => map.get(id)).filter(Boolean)
})
async function moveCommon(index, delta) {
  if (!props.editable) return
  const next = [...commonIds.value]
  const target = index + delta
  if (target < 0 || target >= next.length) return
  ;[next[index], next[target]] = [next[target], next[index]]
  const res = await saveHelpCommonQuestions({
    scopeType: props.scopeType,
    appCode: props.scopeType === 'app' ? props.appCode : undefined,
    commonIds: next,
  })
  if (!res || res.code !== 0) {
    message.error(res?.msg || '操作失败，请稍后重试')
    return
  }
  message.success('已更新常见问题')
  await reload()
  emit('changed')
}
async function removeCommon(record) {
  if (!props.editable) return
  const res = await saveHelpCommonQuestions({
    scopeType: props.scopeType,
    appCode: props.scopeType === 'app' ? props.appCode : undefined,
    commonIds: commonIds.value.filter(id => id !== record.id),
  })
  if (!res || res.code !== 0) {
    message.error(res?.msg || '操作失败，请稍后重试')
    return
  }
  message.success('已移出常见问题')
  await reload()
  emit('changed')
}
const commonPickerOpen = ref(false)
const commonPickerSaving = ref(false)
const commonPickerKeyword = ref('')
const commonPickerCategory = ref('')
const commonPickerKeys = ref([])
const commonRemaining = computed(() => Math.max(0, 10 - commonIds.value.length))
const commonPickerColumns = [
  { title: 'FAQ 标题', key: 'title', ellipsis: true },
  { title: '所属分类', key: 'category', width: 160 },
  { title: '更新时间', key: 'updatedAt', width: 170 },
]
const commonPickerData = computed(() => {
  const kw = commonPickerKeyword.value.trim().toLowerCase()
  return faqs.value
    .filter(f => f.status === 1)
    .filter(f => categoryMap.value.get(f.categoryId)?.status === 1)
    .filter(f => !commonIds.value.includes(f.id))
    .filter(f => !commonPickerCategory.value || f.categoryId === commonPickerCategory.value)
    .filter(f => !kw || faqDisplayTitle(f).toLowerCase().includes(kw))
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
})
const commonPickerSelection = computed(() => ({
  selectedRowKeys: commonPickerKeys.value,
  onChange: keys => {
    if (keys.length > commonRemaining.value) {
      message.warning(`最多还能添加 ${commonRemaining.value} 条常见问题`)
      commonPickerKeys.value = keys.slice(0, commonRemaining.value)
    } else {
      commonPickerKeys.value = keys
    }
  },
}))
function openCommonPicker() {
  if (!props.editable) return
  if (commonIds.value.length >= 10) {
    message.warning('常见问题最多设置 10 条，请先移除一条再添加')
    return
  }
  commonPickerKeyword.value = ''
  commonPickerCategory.value = ''
  commonPickerKeys.value = []
  commonPickerOpen.value = true
}
async function confirmCommonPicker() {
  if (!commonPickerKeys.value.length) {
    message.warning('请选择要添加的 FAQ')
    return
  }
  commonPickerSaving.value = true
  try {
    const res = await saveHelpCommonQuestions({
      scopeType: props.scopeType,
      appCode: props.scopeType === 'app' ? props.appCode : undefined,
      commonIds: [...commonIds.value, ...commonPickerKeys.value].slice(0, 10),
    })
    if (!res || res.code !== 0) {
      message.error(res?.msg || '操作失败，请稍后重试')
      return
    }
    message.success('已更新常见问题')
    commonPickerOpen.value = false
    await reload()
    emit('changed')
  } finally {
    commonPickerSaving.value = false
  }
}

/* ---------------- 预览 ---------------- */
const previewOpen = ref(false)
const previewFaq = ref(null)
function previewParagraphs(faq) {
  const body = faq?.content?.zh?.body || faq?.content?.en?.body || ''
  return String(body).split(/\n+/).map(s => s.trim()).filter(Boolean)
}
function previewImages(faq) {
  return faq?.content?.zh?.images || faq?.content?.en?.images || []
}
function previewTitle(faq) {
  return faq?.content?.zh?.title || faq?.content?.en?.title || '未填写标题'
}
function previewCategoryName(faq) {
  return categoryDisplayName(categoryMap.value.get(faq?.categoryId)) || '未选择分类'
}
function openPreviewRecord(record) {
  previewFaq.value = { ...record, common: commonIds.value.includes(record.id) }
  previewOpen.value = true
}
function openPreviewForm() {
  previewFaq.value = { ...JSON.parse(JSON.stringify(faqForm)) }
  previewOpen.value = true
}

onMounted(reload)
defineExpose({ reload })
</script>

<template>
  <div class="hcm">
    <a-alert
      v-if="!editable"
      type="info"
      show-icon
      class="mb-12"
      message="当前为只读视图：企业管理员仅可查看通用 FAQ，如需修改通用内容请联系平台管理员。"
    />
    <a-tabs v-model:active-key="subTab" class="hcm-sub-tabs">
      <a-tab-pane key="faq" tab="FAQ 管理" />
      <a-tab-pane key="category" tab="分类管理" />
      <a-tab-pane key="common" tab="常见问题" />
    </a-tabs>

    <a-result v-if="loadError" status="error" title="FAQ 内容加载失败" sub-title="请检查网络后重试">
      <template #extra>
        <a-button type="primary" @click="reload">重试</a-button>
      </template>
    </a-result>

    <a-spin v-else :spinning="loading">
      <!-- FAQ 管理 -->
      <div v-if="subTab === 'faq'">
        <div class="filter-bar">
          <a-select v-model:value="filters.categoryId" :options="categoryFilterOptions" style="width: 190px" />
          <a-select v-model:value="filters.status" :options="statusFilterOptions" style="width: 130px" />
          <a-select v-model:value="filters.common" :options="commonFilterOptions" style="width: 160px" />
          <a-input
            v-model:value="filters.keyword"
            placeholder="搜索 FAQ 标题或关键词"
            allow-clear
            style="width: 240px"
            @press-enter="onSearchEnter"
          />
          <a-button type="primary" @click="applyFilters">
            <template #icon><SearchOutlined /></template>
            查询
          </a-button>
          <a-button @click="resetFaqFilters()">
            <template #icon><ReloadOutlined /></template>
            重置
          </a-button>
        </div>
        <div class="toolbar">
          <div class="text-13 text-gray-500">
            共 {{ filteredFaqs.length }} 条<span v-if="selectedRowKeys.length"> · 已选 {{ selectedRowKeys.length }} 条</span>
          </div>
          <a-space :size="8">
            <template v-if="selectedRowKeys.length && editable">
              <a-button :loading="batching" @click="handleBatchStatus(1)">批量上架</a-button>
              <a-button :loading="batching" @click="handleBatchStatus(0)">批量下架</a-button>
              <a-button @click="clearSelection">取消选择</a-button>
            </template>
            <a-button v-if="editable" type="primary" @click="openCreateFaq">
              <template #icon><PlusOutlined /></template>
              新增 FAQ
            </a-button>
          </a-space>
        </div>
        <a-table
          :columns="faqColumns"
          :data-source="pagedFaqs"
          :pagination="faqPagination"
          :row-selection="editable ? rowSelection : undefined"
          row-key="id"
          bordered
          size="small"
          :scroll="{ x: 1120 }"
          @change="handleFaqTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'title'">
              <span class="font-500">{{ faqDisplayTitle(record) }}</span>
            </template>
            <template v-else-if="column.key === 'category'">
              <span>{{ categoryDisplayName(categoryMap.get(record.categoryId)) }}</span>
              <a-tag v-if="categoryMap.get(record.categoryId)?.status === 0" color="warning" class="ml-4">已停用</a-tag>
            </template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="record.status === 1 ? 'green' : 'default'">{{ record.status === 1 ? '已上架' : '已下架' }}</a-tag>
            </template>
            <template v-else-if="column.key === 'common'">
              <a-tag v-if="commonIds.includes(record.id)" color="orange">是</a-tag>
              <span v-else class="text-gray-400">否</span>
            </template>
            <template v-else-if="column.key === 'order'">
              {{ record.order }}
            </template>
            <template v-else-if="column.key === 'updatedAt'">
              {{ formatTs(record.updatedAt) }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="0" wrap>
                <a-button type="link" size="small" :disabled="!editable" @click="openEditFaq(record)">编辑</a-button>
                <a-button type="link" size="small" :disabled="!editable" @click="toggleFaqStatus(record)">
                  {{ record.status === 1 ? '下架' : '上架' }}
                </a-button>
                <a-button type="link" size="small" :disabled="!editable" @click="toggleCommon(record)">
                  {{ commonIds.includes(record.id) ? '取消常见问题' : '设为常见问题' }}
                </a-button>
                <a-button type="link" size="small" @click="openPreviewRecord(record)">预览</a-button>
                <a-button type="link" size="small" danger :disabled="!editable" @click="confirmDeleteFaq(record)">删除</a-button>
              </a-space>
            </template>
          </template>
          <template #emptyText>
            <a-empty :description="filters.keyword || filters.categoryId || filters.status !== '' || filters.common ? '没有找到符合条件的 FAQ，试试调整筛选条件' : '暂无 FAQ，点击「新增 FAQ」开始配置'">
              <a-button v-if="editable && !(filters.keyword || filters.categoryId || filters.status !== '' || filters.common)" type="primary" @click="openCreateFaq">
                <template #icon><PlusOutlined /></template>
                新增 FAQ
              </a-button>
            </a-empty>
          </template>
        </a-table>
      </div>

      <!-- 分类管理 -->
      <div v-else-if="subTab === 'category'">
        <div class="toolbar">
          <div class="text-13 text-gray-500">共 {{ categories.length }} 个分类（最多 20 个）</div>
          <a-button v-if="editable && categories.length < 20" type="primary" @click="openCreateCategory">
            <template #icon><PlusOutlined /></template>
            新增分类
          </a-button>
        </div>
        <a-table
          :columns="categoryColumns"
          :data-source="sortedCategories"
          :pagination="false"
          row-key="id"
          bordered
          size="small"
          :scroll="{ x: 900 }"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">
              <div class="font-500">{{ record.content?.zh || '-' }}</div>
              <div class="text-12 text-gray-400">{{ record.content?.en || '-' }}</div>
            </template>
            <template v-else-if="column.key === 'order'">
              {{ record.order }}
            </template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="record.status === 1 ? 'green' : 'default'">{{ record.status === 1 ? '启用' : '停用' }}</a-tag>
            </template>
            <template v-else-if="column.key === 'faqCount'">
              {{ categoryFaqCount(record.id).total }} 条（已上架 {{ categoryFaqCount(record.id).online }} 条）
            </template>
            <template v-else-if="column.key === 'updatedAt'">
              {{ formatTs(record.updatedAt) }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="0">
                <a-button type="link" size="small" :disabled="!editable" @click="openEditCategory(record)">编辑</a-button>
                <a-button type="link" size="small" :disabled="!editable" @click="toggleCategoryStatus(record)">
                  {{ record.status === 1 ? '停用' : '启用' }}
                </a-button>
                <a-button type="link" size="small" danger :disabled="!editable" @click="confirmDeleteCategory(record)">删除</a-button>
              </a-space>
            </template>
          </template>
          <template #emptyText>
            <a-empty description="暂无分类">
              <a-button v-if="editable" type="primary" @click="openCreateCategory">
                <template #icon><PlusOutlined /></template>
                新增分类
              </a-button>
            </a-empty>
          </template>
        </a-table>
      </div>

      <!-- 常见问题 -->
      <div v-else>
        <div class="toolbar">
          <div class="text-13 text-gray-500">
            常见问题将展示在 APP 帮助与反馈页顶部，最多 10 条，可调整顺序（{{ commonIds.length }}/10）
          </div>
          <a-button v-if="editable" type="primary" :disabled="commonIds.length >= 10" @click="openCommonPicker">
            <template #icon><PlusOutlined /></template>
            添加常见问题
          </a-button>
        </div>
        <a-table
          :columns="commonColumns"
          :data-source="commonFaqs"
          :pagination="false"
          row-key="id"
          bordered
          size="small"
        >
          <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'index'">
              {{ index + 1 }}
            </template>
            <template v-else-if="column.key === 'title'">
              <span class="font-500">{{ faqDisplayTitle(record) }}</span>
            </template>
            <template v-else-if="column.key === 'category'">
              {{ categoryDisplayName(categoryMap.get(record.categoryId)) }}
            </template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="record.status === 1 ? 'green' : 'default'">{{ record.status === 1 ? '已上架' : '已下架' }}</a-tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="0">
                <a-button type="link" size="small" :disabled="!editable || index === 0" @click="moveCommon(index, -1)">
                  <template #icon><ArrowUpOutlined /></template>
                  上移
                </a-button>
                <a-button type="link" size="small" :disabled="!editable || index === commonFaqs.length - 1" @click="moveCommon(index, 1)">
                  <template #icon><ArrowDownOutlined /></template>
                  下移
                </a-button>
                <a-button type="link" size="small" danger :disabled="!editable" @click="removeCommon(record)">移出</a-button>
              </a-space>
            </template>
          </template>
          <template #emptyText>
            <a-empty description="暂无常见问题，点击「添加常见问题」添加">
              <a-button v-if="editable" type="primary" @click="openCommonPicker">
                <template #icon><PlusOutlined /></template>
                添加常见问题
              </a-button>
            </a-empty>
          </template>
        </a-table>
      </div>
    </a-spin>

    <!-- 新增/编辑 FAQ 抽屉 -->
    <a-drawer
      :open="faqDrawerOpen"
      placement="right"
      :size="720"
      :title="faqForm.id ? '编辑 FAQ' : '新增 FAQ'"
      :mask-closable="false"
      @close="requestFaqClose"
    >
      <div class="scope-hint mb-12">当前范围：{{ scopeLabel }}</div>
      <a-form layout="vertical">
        <div class="form-grid-2">
          <a-form-item label="所属分类" required>
            <a-select
              v-model:value="faqForm.categoryId"
              :options="categorySelectOptions"
              placeholder="请选择所属分类"
              style="width: 100%"
            />
          </a-form-item>
          <a-form-item label="排序值">
            <a-input-number v-model:value="faqForm.order" :min="0" :max="9999" :precision="0" style="width: 100%" />
          </a-form-item>
        </div>
        <div class="form-grid-2">
          <a-form-item label="状态">
            <a-radio-group v-model:value="faqForm.status">
              <a-radio :value="1">上架</a-radio>
              <a-radio :value="0">下架</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="常见问题">
            <a-switch v-model:checked="faqForm.common" />
            <span class="ml-8 text-12 text-gray-400">展示在 APP 帮助与反馈页顶部（最多 10 条）</span>
          </a-form-item>
        </div>

        <a-divider style="margin: 4px 0 8px">多语言内容</a-divider>
        <a-tabs v-model:active-key="activeLang" size="small">
          <a-tab-pane v-for="lang in LANG_TABS" :key="lang.key" :tab="lang.label" />
        </a-tabs>

        <a-form-item :label="`标题（${activeLangLabel}）`" required>
          <a-input
            v-model:value="currentLangContent.title"
            :maxlength="LIMITS.title"
            show-count
            placeholder="请输入标题（用户提问句式更佳）"
          />
        </a-form-item>
        <a-form-item :label="`解答内容（${activeLangLabel}）`" required>
          <a-textarea
            v-model:value="currentLangContent.body"
            :rows="7"
            :maxlength="LIMITS.body"
            show-count
            placeholder="支持换行分段/步骤编号，如：1. 点击「我的」&#10;2. 进入设置"
          />
        </a-form-item>
        <a-form-item :label="`关键词（${activeLangLabel}）`">
          <div class="kw-wrap">
            <a-tag
              v-for="(k, i) in currentLangContent.keywords"
              :key="k + i"
              closable
              @close="removeKeyword(i)"
            >
              {{ k }}
            </a-tag>
            <a-input
              v-model:value="kwInput"
              size="small"
              style="width: 210px"
              :maxlength="LIMITS.keywordLen"
              placeholder="输入关键词后回车，单个≤20字"
              @press-enter="addKeyword"
            />
            <a-button size="small" @click="addKeyword">添加</a-button>
            <span class="text-12 text-gray-400">最多 {{ LIMITS.keywords }} 个</span>
          </div>
        </a-form-item>
        <a-form-item :label="`图片（${activeLangLabel}，最多 ${LIMITS.images} 张）`">
          <div class="img-grid">
            <div v-for="(src, i) in currentLangContent.images" :key="i" class="img-item">
              <img :src="src" alt="FAQ 图片" />
              <button type="button" class="img-remove" @click="removeImage(i)">
                <CloseOutlined />
              </button>
            </div>
            <a-upload
              v-if="currentLangContent.images.length < LIMITS.images"
              :show-upload-list="false"
              accept="image/*"
              :custom-request="handleImageUpload"
            >
              <div class="img-add">
                <PlusOutlined />
                <span>上传图片</span>
                <small>{{ currentLangContent.images.length }}/{{ LIMITS.images }}</small>
              </div>
            </a-upload>
          </div>
        </a-form-item>
      </a-form>
      <div class="drawer-footer">
        <a-space>
          <a-button @click="requestFaqClose">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button @click="openPreviewForm">
            <template #icon><EyeOutlined /></template>
            预览
          </a-button>
          <a-button type="primary" :loading="savingFaq" @click="saveFaq">
            <template #icon><CheckOutlined /></template>
            保存
          </a-button>
        </a-space>
      </div>
    </a-drawer>

    <!-- 新增/编辑分类弹窗 -->
    <a-modal
      v-model:open="catModalOpen"
      :title="catForm.id ? '编辑分类' : '新增分类'"
      :width="560"
      :footer="null"
      destroy-on-hidden
    >
      <a-form layout="vertical">
        <a-form-item label="简体中文名称" required>
          <a-input v-model:value="catForm.content.zh" :maxlength="50" show-count placeholder="请输入中文分类名称" />
        </a-form-item>
        <a-form-item label="English Name" required>
          <a-input v-model:value="catForm.content.en" :maxlength="50" show-count placeholder="Please enter English category name" />
        </a-form-item>
        <div class="form-grid-2">
          <a-form-item label="排序值">
            <a-input-number v-model:value="catForm.order" :min="0" :max="9999" :precision="0" style="width: 100%" />
          </a-form-item>
          <a-form-item label="状态">
            <a-radio-group v-model:value="catForm.status">
              <a-radio :value="1">启用</a-radio>
              <a-radio :value="0">停用</a-radio>
            </a-radio-group>
          </a-form-item>
        </div>
        <a-divider style="margin: 4px 0 12px">其他语言（选填）</a-divider>
        <a-form-item label="繁體中文">
          <a-input v-model:value="catForm.content['zh-Hant']" :maxlength="50" placeholder="可選" />
        </a-form-item>
        <a-form-item label="日本語">
          <a-input v-model:value="catForm.content.ja" :maxlength="50" placeholder="任意（省略可）" />
        </a-form-item>
        <a-form-item label="Español">
          <a-input v-model:value="catForm.content.es" :maxlength="50" placeholder="Opcional" />
        </a-form-item>
      </a-form>
      <div class="dialog-footer">
        <a-space>
          <a-button @click="catModalOpen = false">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="catSaving" @click="saveCategory">
            <template #icon><CheckOutlined /></template>
            保存
          </a-button>
        </a-space>
      </div>
    </a-modal>

    <!-- 添加常见问题弹窗 -->
    <a-modal
      v-model:open="commonPickerOpen"
      title="添加常见问题"
      :width="760"
      :footer="null"
      destroy-on-hidden
    >
      <div class="filter-bar">
        <a-select v-model:value="commonPickerCategory" :options="categoryFilterOptions" style="width: 190px" />
        <a-input v-model:value="commonPickerKeyword" allow-clear placeholder="搜索 FAQ 标题" style="width: 240px" />
        <span class="text-12 text-gray-500">最多还能添加 {{ commonRemaining }} 条</span>
      </div>
      <a-table
        :columns="commonPickerColumns"
        :data-source="commonPickerData"
        :pagination="{ pageSize: 8, showTotal: t => `共 ${t} 条` }"
        :row-selection="commonPickerSelection"
        row-key="id"
        bordered
        size="small"
        :scroll="{ y: 360 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'title'">
            <span class="font-500">{{ faqDisplayTitle(record) }}</span>
          </template>
          <template v-else-if="column.key === 'category'">
            {{ categoryDisplayName(categoryMap.get(record.categoryId)) }}
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ formatTs(record.updatedAt) }}
          </template>
        </template>
        <template #emptyText>
          <a-empty description="当前范围暂无可添加的已上架 FAQ" />
        </template>
      </a-table>
      <div class="dialog-footer">
        <a-space>
          <a-button @click="commonPickerOpen = false">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="commonPickerSaving" @click="confirmCommonPicker">
            <template #icon><CheckOutlined /></template>
            确定添加
          </a-button>
        </a-space>
      </div>
    </a-modal>

    <!-- FAQ 预览 -->
    <a-modal v-model:open="previewOpen" title="FAQ 预览（APP 效果）" :width="420" :footer="null">
      <div v-if="previewFaq" class="preview-wrap">
        <div class="preview-phone">
          <div class="preview-head">常见问题</div>
          <div class="preview-body">
            <div class="preview-tags">
              <a-tag color="orange">{{ previewCategoryName(previewFaq) }}</a-tag>
              <a-tag v-if="previewFaq.common" color="red">热门</a-tag>
            </div>
            <h3 class="preview-title">{{ previewTitle(previewFaq) }}</h3>
            <div class="preview-content">
              <p v-for="(p, i) in previewParagraphs(previewFaq)" :key="i">
                <b class="preview-step">{{ i + 1 }}.</b> {{ p }}
              </p>
            </div>
            <div v-for="(src, i) in previewImages(previewFaq)" :key="i" class="preview-img">
              <img :src="src" alt="FAQ 图片" />
            </div>
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.hcm :deep(.hcm-sub-tabs) {
  margin-bottom: 4px;
}
.filter-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.scope-hint {
  padding: 8px 12px;
  border-radius: 8px;
  background: #f5f7fa;
  color: #555;
  font-size: 13px;
}
.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}
.kw-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.img-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.img-item {
  position: relative;
  width: 96px;
  height: 96px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #f0f0f0;
  background: #fafafa;
}
.img-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.img-remove {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 0;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 11px;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.img-add {
  width: 96px;
  height: 96px;
  border-radius: 8px;
  border: 1px dashed #d9d9d9;
  background: #fafafa;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: #666;
  font-size: 12px;
  cursor: pointer;
}
.img-add:hover {
  border-color: #f2612e;
  color: #f2612e;
}
.drawer-footer,
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 16px;
}
.preview-wrap {
  display: flex;
  justify-content: center;
  padding: 4px 0 8px;
}
.preview-phone {
  width: 100%;
  max-width: 340px;
  border: 1px solid #eee;
  border-radius: 16px;
  overflow: hidden;
  background: #fff7f1;
}
.preview-head {
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 16px;
  background: #fff;
  border-bottom: 1px solid #f2dfd3;
}
.preview-body {
  padding: 14px 16px 18px;
  max-height: 480px;
  overflow: auto;
}
.preview-tags {
  margin-bottom: 8px;
}
.preview-title {
  margin: 0 0 10px;
  font-size: 17px;
  line-height: 24px;
  color: #2b1b15;
}
.preview-content p {
  margin: 0 0 8px;
  font-size: 14px;
  line-height: 22px;
  color: #2b1b15;
}
.preview-step {
  color: #f2612e;
}
.preview-img {
  margin-top: 10px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #ffd9c8;
}
.preview-img img {
  width: 100%;
  display: block;
}
.ml-4 { margin-left: 4px; }
.ml-8 { margin-left: 8px; }
.mb-12 { margin-bottom: 12px; }
</style>
