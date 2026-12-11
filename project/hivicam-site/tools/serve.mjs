/**
 * 零依赖本地静态服务器，用于预览官网。
 * 用法：node tools/serve.mjs [端口]
 * 默认 http://localhost:8080
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import url from 'node:url'

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.argv[2] || 8080)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
}

const server = http.createServer((req, res) => {
  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  } catch {
    res.writeHead(400).end('Bad Request')
    return
  }

  if (pathname.endsWith('/')) pathname += 'index.html'

  const filePath = path.join(ROOT, pathname)

  // 防目录穿越
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403).end('Forbidden')
    return
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(`<h1>404</h1><p>${pathname} 不存在</p><p><a href="/">返回首页</a></p>`)
      return
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' })
    res.end(data)
  })
})

server.listen(PORT, () => {
  console.log(`\n  汇视爱官网预览：http://localhost:${PORT}\n`)
  console.log(`  中文：http://localhost:${PORT}/?lang=zh`)
  console.log(`  英文：http://localhost:${PORT}/?lang=en\n`)
  console.log('  Ctrl+C 停止\n')
})
