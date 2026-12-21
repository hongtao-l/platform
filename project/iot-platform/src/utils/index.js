import { logoutAPI } from "@/api/login.js";
import router from "@/router/index.js";
import SparkMD5 from "spark-md5";
import { syncLocalCatch, useAppStore } from "@/stores/app.js";
import { useCookies } from "@vueuse/integrations/useCookies";
import dayjs from "dayjs";
/**
 * @description 初始化应用 同步登录信息
 * */
export async function initApp() {
  // await syncLocalCatch()
}

export function formatDate(time) {
  return dayjs(time).format("YYYY-MM-DD HH:mm:ss");
}

/**
 * @description Unix 时间戳格式化（秒级时间戳 → 本地时区）
 */
export function fmtUnix(ts) {
  return ts ? dayjs.unix(ts).format("YYYY-MM-DD HH:mm:ss") : "-";
}

/**
 * @description Unix 时间戳格式化（秒级时间戳 → UTC 时间）
 */
export function fmtUnixUTC(ts) {
  return ts ? dayjs.unix(ts).utc().format("YYYY-MM-DD HH:mm:ss") : "-";
}

/**
 * @description UTC 时间字符串 → 本地时区格式化
 * @param {string} utcStr 后端返回的 UTC 时间字符串，如 "2026-07-21 03:18:54"
 * @returns {string} 本地时区格式化后的字符串，如 "2026-07-21 11:18:54"
 */
export function formatUtcTime(utcStr) {
  return utcStr ? dayjs.utc(utcStr).local().format("YYYY-MM-DD HH:mm:ss") : "-";
}

export async function loginOut() {
  console.log("触发退出登录");
  const appStore = useAppStore();

  // 在 reset 之前捕获品牌参数，登出后跳转到品牌化登录页
  const brandCode = appStore.brand?.brandCode
  const isBrandEnabled = appStore.brand?.isEnabled

  const res = await logoutAPI();
  appStore.reset();

  const loginPath = { path: "/login" }
  if (brandCode && isBrandEnabled) {
    loginPath.query = { brand: brandCode }
  }
  const rou = router.resolve(loginPath);
  location.href = rou.href;
}

/**
 * @description 判断是否有权限
 * */
export function hasRole(role) {
  const appStore = useAppStore();
  const super_admin = "admin";
  const roles = appStore.roles;
  if (role && role.length > 0) {
    return roles.some((v) => {
      return super_admin === v || v === role;
    });
  } else {
    return false;
  }
}

export function parseTime(time, pattern = "{y}-{m}-{d} {h}:{i}:{s}") {
  if (arguments.length === 0 || !time) {
    return null;
  }

  // 将自定义格式转换为 dayjs 支持的格式
  const formatMap = {
    "{y}": "YYYY",
    "{m}": "MM",
    "{d}": "DD",
    "{h}": "HH",
    "{i}": "mm",
    "{s}": "ss",
    "{a}": "ddd",
  };

  let format = pattern;
  Object.keys(formatMap).forEach((key) => {
    format = format.replace(new RegExp(key, "g"), formatMap[key]);
  });

  // 处理星期的本地化显示
  if (format.includes("ddd")) {
    const week = ["日", "一", "二", "三", "四", "五", "六"];
    const weekday = dayjs(time).day();
    return dayjs(time).format(format.replace("ddd", `[${week[weekday]}]`));
  }

  return dayjs(time).format(format);
}

/**
 * @description 禁止变量输入空格
 * */
export function disableUserInputSpace(text) {
  return typeof text === "string" ? text.replace(/\s/g, "") : text;
}
/**
 * @description 只允许输入数字
 * */
export function disableUserInputNumber(text) {
  return typeof text === "string" ? text.replace(/[^0-9]/g, "") : text;
}

/**
 * @description 文件转json
 * @param {File} file
 * @returns {Promise<Object>} 返回解析后的JSON对象
 * */
export function file2Json(file) {
  console.log(file, "file2Json");
  return new Promise((resolve, reject) => {
    // 检查文件是否存在
    if (!file) {
      reject(new Error("文件不能为空"));
      return;
    }

    // 检查文件类型
    const validTypes = ["application/json", "text/plain", "text/json"];
    const isValidType =
      validTypes.includes(file.type) ||
      file.name.toLowerCase().endsWith(".json") ||
      file.name.toLowerCase().endsWith(".txt");

    if (!isValidType) {
      reject(new Error("文件类型不支持，请上传 JSON 或 TXT 文件"));
      return;
    }

    // 创建 FileReader 实例
    const reader = new FileReader();

    // 读取成功回调
    reader.onload = function (event) {
      const content = event.target.result;
      resolve(content);
    };

    // 读取失败回调
    reader.onerror = function () {
      reject(new Error("文件读取失败"));
    };

    // 开始读取文件内容为文本
    reader.readAsText(file, "UTF-8");
  });
}

/**
 * @param {File} file
 * @returns {Promise<string>} 返回文件的MD5值
 * */
export function getFileMd5(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(undefined);
    }
    const blobSlice =
      File.prototype.slice ||
      File.prototype.mozSlice ||
      File.prototype.webkitSlice;
    const chunkSize = 2097152 * 50; // Read in chunks of 2MB * 50
    const chunks = Math.ceil(file.size / chunkSize);
    let currentChunk = 0;
    const spark = new SparkMD5.ArrayBuffer();
    let fileReader = new FileReader();

    fileReader.onload = function (e) {
      //   console.log('read chunk nr', currentChunk + 1, 'of', chunks)
      spark.append(e.target.result); // Append array buffer
      currentChunk++;

      if (currentChunk < chunks) {
        loadNext();
      } else {
        // console.log('finished loading')
        const md5 = `${spark.end()}`;
        // console.info('computed hash', md5) // Compute hash
        spark.reset();
        spark.destroy();
        fileReader = null;
        resolve(md5);
      }
    };

    fileReader.onerror = function () {
      //   console.warn('oops, something went wrong.')
      // file read error
      reject(undefined);
    };

    function loadNext() {
      const start = currentChunk * chunkSize;
      const end =
        start + chunkSize >= file.size ? file.size : start + chunkSize;
      fileReader.readAsArrayBuffer(blobSlice.call(file, start, end));
    }

    loadNext();
  });
}

/**
 * @param {number} time
 * @returns {string} 返回格式化后的日期时间字符串
 * */
export function formatDateTime(time) {
  if (!time || time < 0) {
    return "--";
  }
  return dayjs(time * 1000).format("YYYY-MM-DD HH:mm:ss");
}

/**
 * 格式化支付费率展示：费率% + 固定金额币种
 * @param {number} feeRate - 小数形式的费率（如 0.015 = 1.5%）
 * @param {number} fixedFeeCny - CNY固定金额（分），0=不收取
 * @param {number} fixedFeeUsd - USD固定金额（美分），0=不收取
 * @returns {string} 如 "1.5%+$0.05/¥0.30"
 */
export function formatFeeRateDisplay(feeRate, fixedFeeCny, fixedFeeUsd) {
  const ratePart = `${parseFloat(((feeRate || 0) * 100).toFixed(2))}%`
  const parts = []
  if (fixedFeeUsd > 0) parts.push(`$${(fixedFeeUsd / 100).toFixed(2)}`)
  if (fixedFeeCny > 0) parts.push(`¥${(fixedFeeCny / 100).toFixed(2)}`)
  if (parts.length === 0) return ratePart
  return `${ratePart}+${parts.join('/')}`
}

/**
 * 格式化账单订单支付费率展示：rate% + 固定金额币种
 * @param {object} row - 订单行数据，含 paymentRate, fixedFee, currency
 * @returns {string}
 */
export function formatBillFeeRateDisplay(row) {
  if (row.paymentRate == null) return '—'
  let text = `${row.paymentRate}%`
  if (row.fixedFee > 0) {
    const currency = row.currency || row.orderCurrency || ''
    const symbol = currency === 'CNY' ? '¥' : '$'
    text += `+${symbol}${(row.fixedFee / 100).toFixed(2)}`
  }
  return text
}

// 金额分转元保留两位小数
export function fen2yuan(fen) {
  if (fen == null || fen === '') {
    return '0.00';
  }
  return (Number(fen) / 100).toFixed(2);
}

// 金额分转元 + 千分位（看板类大额展示用），如 3560000(分) → "35,600.00"
export function fen2yuanK(fen) {
  const v = fen2yuan(fen);
  const [int, dec] = v.split('.');
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + dec;
}

// 千分位整数（数量/设备规模等），如 2100 → "2,100"
export function toThousand(num) {
  if (num == null || num === '') return '0';
  const n = Number(num);
  if (Number.isNaN(n)) return String(num);
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}


/**
 * @description 从URL中提取文件名
 * @param {string} url - 文件的URL地址
 * @returns {string} - 提取的文件名
 * */
export function getUrlFileName(url = "") {
  let str = url.split("/");
  str = str[str.length - 1];
  if (!str) str = "-";
  return str
}


/**
 * @param time {number} 时间戳，单位秒
 * @returns {number} 返回对应的时间戳，单位时间戳
 * @description 获取时间范围的起止时间戳
 * */
export function getEndTimeStamp(time) {
  if (!time) return time
  let newTime = time ? time : undefined
  if (typeof newTime !== "number" && newTime) newTime = parseInt(newTime);
  newTime += (24 * 60 * 60);
  return newTime
}

/**
 * @description 手动等待时间
 * @param {number} [time=0] 等待时间
 * */
export function deploy(time = 0) {
  return new Promise((r, v) => {
    setTimeout(r, time)
  })
}