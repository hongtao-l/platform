import { request } from "./request.js";
import { saveAs as fileSaveAs } from "file-saver"


export function saveAs(blob, filename) {
    fileSaveAs(blob, filename, {})
}
function zip() {

}

/**
 * @description 通过链接下载文件，若链接为 http:// 开头则自动替换为 https://
 * @param {string} url 下载地址
 * */
export function downloadByUrl(url) {
    if (!url) return
    // 仅当链接以 http:// 开头时替换协议前缀，链接中间的 http:// 保持不变
    const targetUrl = /^http:\/\//i.test(url) ? `https://${url.slice(7)}` : url
    window.open(targetUrl)
}