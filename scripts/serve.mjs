import http from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const dist = fileURLToPath(new URL('../dist/', import.meta.url)),
  port = Number(process.env.PORT || 4173)
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost'),
      pathname = decodeURIComponent(url.pathname)
    const dest = path.resolve(
      dist,
      '.' + (pathname === '/' ? '/index.html' : pathname),
    )
    if (!dest.startsWith(path.resolve(dist) + path.sep)) {
      res.writeHead(404).end()
      return
    }
    const bytes = await readFile(dest)
    res
      .writeHead(200, {
        'Content-Type': types[path.extname(dest)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      .end(bytes)
  } catch {
    res.writeHead(404).end('File non trovato')
  }
})
server.on('error', (e) => {
  console.error(e.message)
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () =>
  console.log('Live Match Tagger: http://127.0.0.1:' + port + '/'),
)
