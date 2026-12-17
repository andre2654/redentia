// servidor estático mínimo do protótipo: node servir.mjs [porta]
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
const raiz = fileURLToPath(new URL('.', import.meta.url)), porta = +(process.argv[2] || 3497)
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm' }
createServer(async (req, res) => {
  const caminho = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')
  const arquivo = join(raiz, caminho === '/' ? 'index.html' : caminho)
  try { const corpo = await readFile(arquivo); res.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(corpo) }
  catch { res.writeHead(404); res.end('não achei') }
}).listen(porta, () => console.log(`protótipo em http://localhost:${porta}`))
