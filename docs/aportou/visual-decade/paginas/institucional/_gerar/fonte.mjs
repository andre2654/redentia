// Lê as páginas atuais do site (origin/redentia-v2, sem checkout) e devolve os dados delas, avaliando
// o próprio <script setup> com o TypeScript tirado pelo esbuild do Frontend. Assim o texto de busca,
// o texto legal e os dados estruturados vêm do arquivo, não redigitados.
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
const FRONT = '/Users/saraiva/Documents/GitHub/Redentia/Frontend'
const esbuild = createRequire(FRONT + '/package.json')('esbuild')
export const ler = (caminho) => execFileSync('git', ['-C', FRONT, 'show', `origin/redentia-v2:${caminho}`], { encoding: 'utf8', maxBuffer: 1 << 26 })
const semTipos = (ts) => esbuild.transformSync(ts, { loader: 'ts', charset: 'utf8' }).code

// um módulo .ts de constantes e funções: devolve o que ele exporta
export function modulo(caminho, ctx = {}) {
  let js = semTipos(ler(caminho)).replace(/^import [\s\S]*?from ['"][^'"]+['"];?$/gm, '')
  const nomes = [...js.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => m[1])
  js = js.replace(/^export /gm, '')
  return new Function(...Object.keys(ctx), `${js}\nreturn { ${nomes.join(', ')} }`)(...Object.values(ctx))
}

const MARCA = modulo('shared/utils/marca.ts').MARCA
const EMPRESA = modulo('shared/utils/empresa.ts').EMPRESA
const JSONLD = modulo('app/utils/json-ld.ts', { MARCA, EMPRESA })
export { MARCA, EMPRESA, JSONLD }
const SITE = 'https://aportou.com.br'

// uma página .vue: roda o <script setup> com as funções do Nuxt trocadas por coletores
export function pagina(caminho, extra = {}) {
  const src = ler(caminho)
  const script = src.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1]
  let js = semTipos(script).replace(/^import [\s\S]*?from ['"][^'"]+['"];?$/gm, '')
  const nomes = [...new Set([...js.matchAll(/^(?:const|let|function) (\w+)/gm)].map((m) => m[1]))]
  const coleta = { seo: null, semSufixo: false }
  const ctx = {
    MARCA, EMPRESA, ...JSONLD,
    usePageSeo: (o) => { coleta.seo = o },
    useHead: (o) => { if (o && 'titleTemplate' in o && o.titleTemplate === null) coleta.semSufixo = true },
    definePageMeta: () => {}, useChatDaPagina: () => {}, contextoDaConta: () => null, onMounted: () => {},
    useAuthState: () => ({ isAuthenticated: { value: false } }), useRuntimeConfig: () => ({ public: { siteUrl: SITE } }),
    ref: (v) => ({ value: v }), computed: (f) => ({ get value() { return f() } }),
    ...extra,
  }
  const dados = new Function(...Object.keys(ctx), `${js}\nreturn { ${nomes.join(', ')} }`)(...Object.values(ctx))
  const seo = coleta.seo
  const v = (x) => (x && typeof x === 'object' && 'value' in x ? x.value : x)
  const titulo = coleta.semSufixo ? seo.title : `${seo.title} · ${MARCA.nome}`
  const ld = [JSONLD.organizacaoJsonLd(SITE)]
  for (const item of v(seo.structuredData) ?? []) ld.push({ '@context': 'https://schema.org', ...item })
  if (seo.breadcrumbs?.length) ld.push(JSONLD.breadcrumbJsonLd(SITE, seo.breadcrumbs))
  if (seo.dateModified) ld.push({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': SITE + seo.path, url: SITE + seo.path, name: seo.title, dateModified: seo.dateModified, inLanguage: 'pt-BR', isPartOf: { '@type': 'WebSite', name: MARCA.nome, url: SITE }, publisher: JSONLD.referenciaOrganizacao(SITE) })
  return { src, template: src.match(/<template>([\s\S]*)<\/template>/)[1], dados, seo: { titulo, descricao: seo.description, path: seo.path, canonical: SITE + seo.path }, ld }
}

// ——— do HTML do template para HTML de página: NuxtLink vira <a>, {{ }} é avaliado ———
export function vueHtml(frag, ctx = {}) {
  const ev = (expr) => new Function(...Object.keys(ctx), `return (${expr})`)(...Object.values(ctx))
  return frag
    .replace(/<NuxtLink\s+([^>]*?)>/g, (_, at) => { const to = at.match(/(?:^|\s)to="([^"]+)"/) || ((d) => d && [0, ev(d[1])])(at.match(/:to="([^"]+)"/)); const cls = at.match(/class="([^"]+)"/); return `<a href="${to ? to[1] : '#'}"${cls ? ` class="${cls[1]}"` : ''}>` })
    .replace(/<\/NuxtLink>/g, '</a>')
    .replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => esc(String(ev(e.trim()))))
    .replace(/\s+/g, ' ').trim()
}
// o miolo de um elemento do template, achado pelo começo da tag (balanceando tags do mesmo nome)
export function miolo(tpl, abre) {
  const i = tpl.indexOf(abre); if (i < 0) throw new Error('não achei ' + abre)
  const tag = abre.match(/^<([\w-]+)/)[1], ini = tpl.indexOf('>', i) + 1
  const re = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g'); re.lastIndex = ini; let prof = 1, m
  while ((m = re.exec(tpl))) { prof += m[0].startsWith('</') ? -1 : 1; if (!prof) return tpl.slice(ini, m.index) }
  throw new Error('sem fim ' + abre)
}
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// o texto legal (LegalText): string ou sequência de trechos com negrito e link
export const semQuebra = (h) => h.replace(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g, (m) => `<span style="white-space:nowrap">${m}</span>`)
export function legalTexto(t) {
  if (typeof t === 'string') return semQuebra(esc(t))
  return semQuebra(t.map((r) => { let h = esc(r.text); if (r.bold) h = `<strong>${h}</strong>`; if (r.href) h = `<a href="${esc(r.href)}"${r.external ? ' target="_blank" rel="noopener"' : ''}>${h}</a>`; return h }).join(''))
}
export function legalBlocos(blocos, lede = false) {
  return blocos.map((b) => {
    if (b.kind === 'p') return `<p${lede ? ' class="ad-lede"' : ''}>${legalTexto(b.text)}</p>`
    if (b.kind === 'list') { const tag = b.ordered === false ? 'ul' : 'ol'; return `<${tag} class="ad-lista-l">${b.items.map((it) => `<li>${legalTexto(it.text)}${it.children?.length ? `<ol class="ad-lista-l ad-lista-l--sub">${it.children.map((c) => `<li>${legalTexto(c.text)}</li>`).join('')}</ol>` : ''}</li>`).join('')}</${tag}>` }
    if (b.kind === 'subsection') return `<div class="ad-sub"><h3${b.id ? ` id="${b.id}"` : ''}>${esc(b.title)}</h3>${legalBlocos(b.blocks)}</div>`
    throw new Error('bloco ' + b.kind)
  }).join('\n')
}
// o texto puro de um LegalText (para o FAQ e contagens)
export const textoPuro = (t) => (typeof t === 'string' ? t : t.map((r) => r.text).join(''))

// o cabeçalho comum: title, descrição, canônico e JSON-LD da página de origem
export function cabeca(info, extraCss = '') {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(info.seo.titulo)}</title>
<meta name="description" content="${esc(info.seo.descricao)}">
<link rel="canonical" href="${esc(info.seo.canonical)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=JetBrains+Mono:wght@400&family=Newsreader:opsz,wght@6..72,300;6..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../_base/ad.css">
${info.ld.map((n) => `<script type="application/ld+json">${JSON.stringify(n).replace(/</g, '\\u003c')}</script>`).join('\n')}
<style>
${extraCss}
</style>
</head>`
}
