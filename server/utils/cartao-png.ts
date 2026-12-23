/**
 * PNG do cartão do link. As letras são três pesos fixos da Figtree em server/assets/cartao
 * (scripts/fontes-do-cartao.py): a fonte variável do site só desenha no peso padrão.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Resvg } from '@resvg/resvg-wasm'
import { svgDoCartao, type Cartao, type FormatoDoCartao } from '../../app/utils/cartao/desenho.ts'
import { iniciarResvg, paraBytes } from './resvg.ts'

const ARQUIVOS = ['figtree-500.ttf', 'figtree-700.ttf', 'figtree-800.ttf'] as const

let letras: Promise<Uint8Array[]> | null = null

async function lerLetras(): Promise<Uint8Array[]> {
  if (typeof useStorage !== 'function') {
    // no teste, do arquivo do repositório
    return ARQUIVOS.map(nome => new Uint8Array(readFileSync(fileURLToPath(new URL(`../assets/cartao/${nome}`, import.meta.url)))))
  }
  const pasta = useStorage('assets:server')
  return Promise.all(ARQUIVOS.map(async (nome) => {
    const bytes = paraBytes(await pasta.getItemRaw(`cartao:${nome}`))
    if (!bytes?.byteLength) throw new Error(`letra do cartão ausente no bundle: ${nome}`)
    return bytes
  }))
}

function letrasDoCartao(): Promise<Uint8Array[]> {
  letras ??= lerLetras().catch((erro) => {
    letras = null
    throw erro
  })
  return letras
}

export async function pngDoCartao(cartao: Cartao, formato: FormatoDoCartao = 'link'): Promise<Buffer> {
  const [fontBuffers] = await Promise.all([letrasDoCartao(), iniciarResvg()])
  const resvg = new Resvg(svgDoCartao(cartao, formato), {
    font: { fontBuffers, defaultFontFamily: 'Figtree' },
    fitTo: { mode: 'original' },
  })
  try {
    const imagem = resvg.render()
    try {
      return Buffer.from(imagem.asPng())
    } finally {
      imagem.free()
    }
  } finally {
    resvg.free()
  }
}
