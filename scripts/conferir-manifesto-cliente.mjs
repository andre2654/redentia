/**
 * Conferência pós-build (auditoria 17/12/2026, N1): o manifesto do cliente
 * precisa ter a chave `layouts/default.vue`.
 *
 * Quando o Rollup junta no chunk do layout um módulo que outro chunk preguiçoso
 * também usa (foi o caso da ChatPilula), ele passa a exportar o layout como
 * namespace e o manifesto perde a chave. O HTML então só faz `prefetch`
 * (prioridade mínima) do JS e do CSS do layout, que a hidratação de toda página
 * espera. Nada quebra à vista; só fica mais lento. Por isso o build falha.
 *
 *   node scripts/conferir-manifesto-cliente.mjs [caminho do client.manifest.mjs ou client.precomputed.mjs]
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { escoposDoEntry, lerEntryCss } from './escopos-do-entry.mjs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** As entradas que o HTML de toda página precisa pré-carregar com `modulepreload`. */
export const ENTRADAS_OBRIGATORIAS = ['layouts/default.vue']

/**
 * Devolve a lista de problemas do manifesto (vazia quando está bom). Aceita o
 * manifesto do Vite (client.manifest.mjs: chave → { file }) e o pré-calculado
 * que o servidor usa para montar o HTML (client.precomputed.mjs: { dependencies }).
 * @param {Record<string, any> | null | undefined} manifesto
 * @returns {string[]}
 */
export function problemasDoManifesto(manifesto) {
  if (!manifesto || typeof manifesto !== 'object' || Object.keys(manifesto).length === 0)
    return ['manifesto do cliente vazio ou ilegível']
  const precalculado = manifesto.dependencies && typeof manifesto.dependencies === 'object'
  const chaves = precalculado ? manifesto.dependencies : manifesto
  const problemas = []
  for (const chave of ENTRADAS_OBRIGATORIAS) {
    const item = chaves[chave]
    if (!item) {
      problemas.push(`a chave "${chave}" sumiu do manifesto do cliente: o HTML deixa de fazer modulepreload do layout (veja o manualChunks do nuxt.config.ts)`)
      continue
    }
    if (!precalculado && (typeof item.file !== 'string' || !item.file.endsWith('.js')))
      problemas.push(`a chave "${chave}" não aponta para um arquivo .js (file: ${JSON.stringify(item.file)})`)
  }
  return problemas
}

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * Onde o build deixa os manifestos. O Nuxt 4 de produção escreve em
 * node_modules/.cache/nuxt/.nuxt; o .nuxt/dist pode ser de um build antigo.
 * Vale o arquivo mais novo de cada tipo: o manifesto do Vite e o pré-calculado
 * que vai no servidor (.output ou .vercel/output).
 */
export const CANDIDATOS = {
  manifesto: ['node_modules/.cache/nuxt/.nuxt/dist/server/client.manifest.mjs', '.nuxt/dist/server/client.manifest.mjs'],
  precalculado: ['.output/server/chunks/build/client.precomputed.mjs', '.vercel/output/functions/__fallback.func/chunks/build/client.precomputed.mjs', '.vercel/output/functions/index.func/chunks/build/client.precomputed.mjs'],
}

function maisNovo(relativos) {
  return relativos.map(r => join(RAIZ, r)).filter(existsSync).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0]
}

/**
 * O resumo que o próprio build grava (nuxt.config.ts, módulo dos escopos):
 * as pastas REAIS deste build (buildDir, publicDir e serverDir de qualquer
 * preset) e os escopos protegidos que ele injetou. Revisão da leva 1, R-M1.
 */
export const RESUMO_DO_BUILD = 'node_modules/.cache/aportou-build.json'

/** Problemas dos escopos protegidos: o que foi injetado tem de ser o do entry.css publicado. */
export function problemasDosEscopos(resumo, publicados) {
  const a = [...(resumo?.escopos ?? [])].sort().join(','), b = [...publicados].sort().join(',')
  return a === b ? [] : [`escopos protegidos injetados (${resumo?.escopos?.length ?? 0}) diferentes dos do entry.css publicado (${publicados.length})`]
}

function caminhosDoResumo() {
  const arquivo = join(RAIZ, RESUMO_DO_BUILD)
  if (!existsSync(arquivo)) return null
  const resumo = JSON.parse(readFileSync(arquivo, 'utf8'))
  return { resumo, caminhos: [join(resumo.buildDir, 'dist/server/client.manifest.mjs'), join(resumo.serverDir, 'chunks/build/client.precomputed.mjs')].filter(existsSync) }
}

async function principal() {
  const doResumo = process.argv[2] ? null : caminhosDoResumo()
  if (doResumo) {
    const publicados = escoposDoEntry(lerEntryCss(join(doResumo.resumo.publicDir, '_nuxt')))
    const problemas = problemasDosEscopos(doResumo.resumo, publicados)
    for (const p of problemas) console.error(`[conferir-manifesto-cliente] ${p}`)
    if (problemas.length) process.exit(1)
    console.log(`[conferir-manifesto-cliente] ok: ${publicados.length} escopos protegidos = entry.css publicado (${doResumo.resumo.preset})`)
  }
  const caminhos = process.argv[2]
    ? [resolve(process.argv[2])]
    : doResumo?.caminhos.length ? doResumo.caminhos
    : [maisNovo(CANDIDATOS.manifesto), maisNovo(CANDIDATOS.precalculado)].filter(Boolean)
  if (!caminhos.length) {
    console.error('[conferir-manifesto-cliente] nenhum manifesto encontrado: o build rodou?')
    process.exit(1)
  }
  let falhou = false
  for (const caminho of caminhos) {
    const manifesto = (await import(pathToFileURL(caminho).href)).default
    const problemas = problemasDoManifesto(manifesto)
    for (const p of problemas) console.error(`[conferir-manifesto-cliente] ${caminho.replace(RAIZ + '/', '')}: ${p}`)
    if (problemas.length) falhou = true
    else console.log(`[conferir-manifesto-cliente] ok: ${ENTRADAS_OBRIGATORIAS.join(', ')} em ${caminho.replace(RAIZ + '/', '')}`)
  }
  if (falhou) process.exit(1)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await principal()
