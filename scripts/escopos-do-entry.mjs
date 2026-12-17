/**
 * Escopos protegidos da poda do CSS embutido (auditoria 17/12/2026, N2; revisão
 * da leva 1, R-M1): os `data-v-…` do `entry.*.css` do build QUE ESTÁ RODANDO.
 *
 * Lê só a pasta que o build de fato usa (`<buildDir>/dist/client/_nuxt` durante o
 * empacotamento; `<publicDir>/_nuxt` na conferência pós-build), nunca une pastas
 * (um `.nuxt/dist` velho daria escopos errados) e exige exatamente um entry.css.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** @param {string} dir @returns {string} o conteúdo do único entry.*.css da pasta */
export function lerEntryCss(dir) {
  let arquivos
  try { arquivos = readdirSync(dir).filter(f => /^entry\..*\.css$/.test(f)) }
  catch { throw new Error(`[escopos-do-entry] pasta do cliente não existe: ${dir}`) }
  if (arquivos.length !== 1)
    throw new Error(`[escopos-do-entry] esperava exatamente 1 entry.*.css em ${dir}, achei ${arquivos.length}${arquivos.length ? ': ' + arquivos.join(', ') : ''}`)
  return readFileSync(join(dir, arquivos[0]), 'utf8')
}

/** @param {string} css @returns {string[]} */
export function escoposDoEntry(css) {
  const lista = [...new Set(css.match(/data-v-[0-9a-f]{8}/g) ?? [])]
  if (!css.trim()) throw new Error('[escopos-do-entry] entry.css vazio')
  return lista
}
