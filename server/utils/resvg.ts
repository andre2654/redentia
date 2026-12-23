/**
 * O desenhista de PNG (resvg em WASM) numa carga só. `initWasm` aceita uma chamada por processo:
 * o gráfico de /graficos e o cartão do link dividem esta promessa. O .wasm é lido pelo nome do
 * pacote (traceInclude no nuxt.config), sem caminho de disco relativo.
 */
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { initWasm } from '@resvg/resvg-wasm'

const require = createRequire(import.meta.url)

let wasm: Promise<void> | null = null

export function iniciarResvg(): Promise<void> {
  if (!wasm) {
    wasm = initWasm(readFileSync(require.resolve('@resvg/resvg-wasm/index_bg.wasm'))).catch((erro) => {
      wasm = null
      throw erro
    })
  }
  return wasm
}

/** O que o armazenamento do Nitro devolve para um arquivo binário, em bytes. */
export function paraBytes(bruto: unknown): Uint8Array | null {
  if (bruto instanceof Uint8Array) return bruto
  if (bruto instanceof ArrayBuffer) return new Uint8Array(bruto)
  return null
}

export function ehPng(bytes: Uint8Array): boolean {
  return Buffer.from(bytes.subarray(0, 8)).toString('hex') === '89504e470d0a1a0a'
}
