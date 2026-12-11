/* ============================================================
   汇视爱 / Hivicam 官网 —— 双语切换
   默认中文；切换后整页文案替换，并记住用户选择
   ============================================================ */

(function () {
  'use strict';

  var I18N = {
    zh: {
      'brand.name': '汇视爱',

      'nav.features': '核心功能',
      'nav.scenes': '应用场景',
      'nav.support': '支持',

      'hero.eyebrow': '智能摄像机管理应用',
      'hero.title': '随时随地，<br class="br-desktop">掌握现场动态。',
      'hero.sub': '通过汇视爱连接摄像机，可实时查看现场画面、回放历史录像，并在发生异常时及时收到通知。',
      'hero.cta1': '查看功能',
      'hero.cta2': '联系我们',

      'features.title': '核心功能',
      'features.sub': '覆盖设备接入、日常查看与异常提醒的完整流程。',
      'features.f1.t': '实时远程查看',
      'features.f1.d': '通过移动端随时调取设备画面，不受地点限制。',
      'features.f2.t': '智能告警',
      'features.f2.d': '设备识别到人形、移动或声音异常时，向移动端推送通知。',
      'features.f3.t': '录像回放',
      'features.f3.d': '按时间检索云端或设备本地的历史录像。',
      'features.f4.t': '多设备管理',
      'features.f4.d': '在单一账号下集中管理多台设备。',
      'features.f5.t': '夜间画面',
      'features.f5.d': '低照度环境下仍可清晰成像，保障夜间看护。',
      'features.f6.t': '设备共享',
      'features.f6.d': '将设备查看权限共享给家庭成员或授权人员。',

      'scenes.title': '应用场景',
      'scenes.sub': '同一套流程，适配不同场所的使用需求。',
      'scenes.s1.t': '家庭',
      'scenes.s1.d': '适用于居所日常看护，可关注家人动态与访客情况。',
      'scenes.s2.t': '商铺',
      'scenes.s2.d': '适用于门店经营场景，可覆盖收银、出入口与仓储区域。',
      'scenes.s3.t': '户外',
      'scenes.s3.d': '适用于院落、车位等开阔区域，支持夜间监控。',

      'support.title': '服务与支持',
      'support.desc': '如需使用协助或希望提出意见，请通过以下邮箱与我们联系，我们将尽快回复。',

      'footer.org': '深圳市汇云通讯科技有限公司',
      'footer.icp': '粤ICP备18044354号'
    },

    en: {
      'brand.name': 'Hivicam',

      'nav.features': 'Features',
      'nav.scenes': 'Use cases',
      'nav.support': 'Support',

      'hero.eyebrow': 'SMART CAMERA MANAGEMENT',
      'hero.title': 'Monitor your premises,<br class="br-desktop">anywhere.',
      'hero.sub': 'Connect your cameras with Hivicam to view live footage, review recorded video, and receive a notification when an event occurs.',
      'hero.cta1': 'View features',
      'hero.cta2': 'Contact us',

      'features.title': 'Core capabilities',
      'features.sub': 'A complete flow covering device onboarding, daily viewing and event notification.',
      'features.f1.t': 'Live remote viewing',
      'features.f1.d': 'Access camera feeds from your mobile device at any time.',
      'features.f2.t': 'Intelligent alerts',
      'features.f2.d': 'A push notification is sent when a person, motion or sound is detected.',
      'features.f3.t': 'Video playback',
      'features.f3.d': 'Search recorded footage by time, from the cloud or device storage.',
      'features.f4.t': 'Multi-device management',
      'features.f4.d': 'Manage multiple devices under a single account.',
      'features.f5.t': 'Night vision',
      'features.f5.d': 'Maintains clear imaging in low-light conditions.',
      'features.f6.t': 'Device sharing',
      'features.f6.d': 'Share viewing access with family members or authorised users.',

      'scenes.title': 'Use cases',
      'scenes.sub': 'One workflow, adapted to the requirements of each environment.',
      'scenes.s1.t': 'Home',
      'scenes.s1.d': 'For everyday monitoring of family members and visitors.',
      'scenes.s2.t': 'Retail',
      'scenes.s2.d': 'For storefront operations, covering the counter, entrance and stockroom.',
      'scenes.s3.t': 'Outdoors',
      'scenes.s3.d': 'For yards and parking areas, with night-time monitoring support.',

      'support.title': 'Service and support',
      'support.desc': 'For assistance or feedback, please contact us by email and we will respond as soon as possible.',

      'footer.org': 'Shenzhen Hui Yun Communication Technology Co., Ltd.',
      'footer.icp': ''
    }
  };

  var STORAGE_KEY = 'hivicam-lang';

  // 浏览器语言既不是中文也不是英文时使用哪种（'zh' 或 'en'）
  var FALLBACK_LANG = 'en';

  // 用户手动切换过的语言；没切过返回 null
  function readSavedLang() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (e) { /* 隐私模式等场景忽略 */ }
    return null;
  }

  function saveLang(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* 忽略 */ }
  }

  // ?lang=zh / ?lang=en 优先，方便测试与分享链接
  function readQueryLang() {
    var m = /[?&]lang=(zh|en)(?:&|$)/.exec(window.location.search);
    return m ? m[1] : null;
  }

  // 按浏览器/系统语言推断
  function detectBrowserLang() {
    var list = (navigator.languages && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || ''];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || '').toLowerCase();
      if (code.indexOf('zh') === 0) return 'zh';
      if (code.indexOf('en') === 0) return 'en';
    }
    return null;
  }

  // 优先级：URL 参数 > 用户手动选择 > 浏览器语言 > 兜底
  function resolveLang() {
    return readQueryLang() || readSavedLang() || detectBrowserLang() || FALLBACK_LANG;
  }

  function apply(lang) {
    var dict = I18N[lang] || I18N[DEFAULT_LANG];

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      var text = dict[key];
      if (typeof text === 'string') el.innerHTML = text;
    });

    var isEn = lang === 'en';
    document.documentElement.lang = isEn ? 'en' : 'zh-CN';
    document.title = isEn
      ? 'Hivicam — Smart camera management app'
      : '汇视爱 Hivicam — 智能摄像机管理应用';
    document.body.classList.toggle('lang-en', isEn);
  }

  function init() {
    var lang = resolveLang();
    apply(lang);

    var btn = document.getElementById('langBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        lang = lang === 'zh' ? 'en' : 'zh';
        saveLang(lang);
        apply(lang);
      });
    }

    var year = document.getElementById('year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
