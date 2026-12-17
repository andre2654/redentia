// Acha o playwright-core do projeto em que você está e um Chromium para usar.
import { createRequire } from 'node:module'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export function carregarChromium() {
  for (const base of [process.cwd(), process.env.PLAYWRIGHT_DE || '']) {
    if (!base) continue
    try { return createRequire(join(base, 'x.js'))('playwright-core').chromium } catch {}
    try { return createRequire(join(base, 'x.js'))('playwright').chromium } catch {}
  }
  console.error('Não achei o playwright-core. Rode de uma pasta que o tenha (npm i -D playwright-core), ou aponte PLAYWRIGHT_DE=/pasta/com/node_modules.')
  process.exit(1)
}

export function acharExecutavel() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME
  const cache = [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].find(existsSync)
  if (cache) {
    const pastas = readdirSync(cache).filter(n => /^chromium/.test(n)).sort().reverse()
    for (const p of pastas) {
      for (const rel of ['chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell', 'chrome-headless-shell-linux/chrome-headless-shell', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-linux/chrome']) {
        if (existsSync(join(cache, p, rel))) return join(cache, p, rel)
      }
    }
  }
  for (const c of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) if (existsSync(c)) return c
  return undefined // deixa o Playwright tentar o dele
}

export function opcoes(args) {
  const o = { _: [] }
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a.startsWith('--')) { const k = a.slice(2); const v = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : 'sim'; o[k] = v } else o._.push(a)
  }
  return o
}
