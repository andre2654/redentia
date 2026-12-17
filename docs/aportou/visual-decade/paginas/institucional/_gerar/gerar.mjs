// node gerar.mjs: escreve as oito páginas a partir do site atual e confere títulos e contagens
import { writeFileSync, mkdirSync } from 'node:fs'
import { legal } from './legal.mjs'
import { about } from './about.mjs'
import { how } from './how.mjs'
import { contact } from './contact.mjs'
import { mcp } from './mcp.mjs'
import { planilha } from './planilha.mjs'
const RAIZ = new URL('..', import.meta.url).pathname
const PAGINAS = {
  about: () => about(),
  'how-works': () => how(),
  contact: () => contact(),
  mcp: () => mcp(),
  'planilha-preco-teto': () => planilha(),
  privacy: () => legal('app/pages/institucional/privacy.vue', '/institucional/privacy', { abertura: 'frase' }),
  terms: () => legal('app/pages/institucional/terms.vue', '/institucional/terms', { abertura: 'capitulos' }),
  cookies: () => legal('app/pages/institucional/cookies.vue', '/institucional/cookies', { cookies: true, abertura: 'escolha' }),
}
const so = process.argv.slice(2)
for (const [nome, fazer] of Object.entries(PAGINAS)) {
  if (so.length && !so.includes(nome)) continue
  const { html, info, conta } = await fazer()
  mkdirSync(RAIZ + nome, { recursive: true }); writeFileSync(RAIZ + nome + '/index.html', html)
  const n = (t) => (html.match(new RegExp(`<${t}[\\s>]`, 'g')) || []).length
  const t = html.match(/<title>([^<]*)<\/title>/)[1]
  const ok = conta.h1 === n('h1') && conta.h2 === n('h2') && conta.h3 === n('h3') && t === info.seo.titulo.replace(/&/g, '&amp;')
  console.log(`${ok ? 'ok ' : 'ERRO'} ${nome}: title "${t}" | h1 ${n('h1')}/${conta.h1} h2 ${n('h2')}/${conta.h2} h3 ${n('h3')}/${conta.h3} | ld ${info.ld.map((x) => x['@type']).join(',')}`)
}
