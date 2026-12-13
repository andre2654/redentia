// servidor estático das páginas refeitas e do índice: node servir.mjs [porta]
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
const raiz = fileURLToPath(new URL('..', import.meta.url)), porta = +(process.argv[2] || 3520)
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.md': 'text/plain; charset=utf-8' }
createServer(async (req, res) => {
  let caminho = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')
  let arquivo = join(raiz, caminho)
  try { if ((await stat(arquivo)).isDirectory()) arquivo = join(arquivo, 'index.html') } catch {}
  try { const corpo = await readFile(arquivo); res.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] || 'application/octet-stream', 'cache-control': 'no-store' }); res.end(corpo) }
  catch { res.writeHead(404); res.end('não achei') }
}).listen(porta, () => console.log(`páginas em http://localhost:${porta}`))
