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
 *   node scripts/conferir-manifesto-cliente.mjs [caminho do client.manifest.mjs]
 */
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** As entradas que o HTML de toda página precisa pré-carregar com `modulepreload`. */
export const ENTRADAS_OBRIGATORIAS = ['layouts/default.vue']

/**
 * Devolve a lista de problemas do manifesto (vazia quando está bom).
 * @param {Record<string, { file?: string, isDynamicEntry?: boolean }> | null | undefined} manifesto
 * @returns {string[]}
 */
export function problemasDoManifesto(manifesto) {
  if (!manifesto || typeof manifesto !== 'object' || Object.keys(manifesto).length === 0)
    return ['manifesto do cliente vazio ou ilegível']
  const problemas = []
  for (const chave of ENTRADAS_OBRIGATORIAS) {
    const item = manifesto[chave]
    if (!item) {
      problemas.push(`a chave "${chave}" sumiu do manifesto do cliente: o HTML deixa de fazer modulepreload do layout (veja o manualChunks do nuxt.config.ts)`)
      continue
    }
    if (typeof item.file !== 'string' || !item.file.endsWith('.js'))
      problemas.push(`a chave "${chave}" não aponta para um arquivo .js (file: ${JSON.stringify(item.file)})`)
  }
  return problemas
}

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function principal() {
  const caminho = resolve(process.argv[2] ?? join(RAIZ, '.nuxt/dist/server/client.manifest.mjs'))
  if (!existsSync(caminho)) {
    console.error(`[conferir-manifesto-cliente] manifesto não encontrado: ${caminho}`)
    process.exit(1)
  }
  const manifesto = (await import(pathToFileURL(caminho).href)).default
  const problemas = problemasDoManifesto(manifesto)
  if (problemas.length) {
    for (const p of problemas) console.error(`[conferir-manifesto-cliente] ${p}`)
    process.exit(1)
  }
  console.log(`[conferir-manifesto-cliente] ok: ${ENTRADAS_OBRIGATORIAS.join(', ')} no manifesto do cliente`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await principal()
