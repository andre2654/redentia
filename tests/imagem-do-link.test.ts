/**
 * A imagem do link de quem não tem uma própria (public/og-aportou.png). Desde 23/12/2026 a etiqueta diz
 * "2.000 cenários testados". As páginas de preço teto não mudam até 25/01/2027, imagem do link inclusive:
 * elas ficam com a figura anterior, guardada noutro arquivo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { computed, toValue } from 'vue'
import { MARCA } from '../shared/utils/marca.ts'
import { IMAGEM_PADRAO } from '../server/routes/cartao/[arquivo].ts'

const SITE = 'https://aportou.com.br'
const arquivo = (caminho: string) => readFileSync(new URL(`../public${caminho}`, import.meta.url))

let meta: Record<string, unknown> = {}
Object.assign(globalThis, {
  computed,
  toValue,
  MARCA,
  useRoute: () => ({ path: '/' }),
  useSiteOrigin: () => SITE,
  useRuntimeConfig: () => ({ public: { siteUrl: SITE } }),
  useSeoMeta: (m: Record<string, unknown>) => { meta = m },
  useHead: () => {},
})
const { usePageSeo } = await import('../app/composables/usePageSeo.ts')

/** As etiquetas da prévia que a página escreve. */
function previa(path: string, resto: Partial<Parameters<typeof usePageSeo>[0]> = {}) {
  usePageSeo({ title: 'Título', description: 'Descrição', path, ...resto })
  assert.equal(meta.twitterImage, meta.ogImage, path)
  return { imagem: meta.ogImage, largura: meta.ogImageWidth, altura: meta.ogImageHeight, alt: meta.ogImageAlt }
}
const padrao = (caminho: string) => ({ imagem: `${SITE}${caminho}`, largura: 1200, altura: 630, alt: `${MARCA.nome}: investir fica mais claro` })

test('página sem imagem própria mostra a imagem padrão, com as medidas', () => {
  for (const path of ['/', '/graficos', '/calculadora/dividend-yield', '/calculadora', '/guias/preco-teto', '/planilha']) {
    assert.deepEqual(previa(path), padrao('/og-aportou.png'), path)
  }
  assert.equal(IMAGEM_PADRAO, '/og-aportou.png')
})

test('as páginas de preço teto seguem com a figura de antes', () => {
  for (const path of ['/calculadora/preco-teto', '/calculadora/preco-teto/PETR4', '/calculadora/preco-teto/bazin', '/calculadora/preco-teto/fii', '/planilha/preco-teto']) {
    assert.deepEqual(previa(path), padrao('/og-aportou-preco-teto.png'), path)
  }
  // o mesmo arquivo, byte a byte, que elas mostravam até 23/12/2026
  assert.equal(
    createHash('sha256').update(arquivo('/og-aportou-preco-teto.png')).digest('hex'),
    '622d21e33cd4fce47e0fbbb0434792ba6233f458e8ef441e4c2d2ecb08ade3eb',
  )
})

test('a imagem da página e o cartão da conta continuam na frente da padrão', () => {
  assert.equal(previa('/tese/x', { image: `${SITE}/teses/x.webp` }).imagem, `${SITE}/teses/x.webp`)
  const cartao = { src: '/cartao/juros-compostos.png', consulta: '', frase: null, descricao: null }
  assert.equal(previa('/calculadora/juros-compostos', { cartao }).imagem, `${SITE}/cartao/juros-compostos.png`)
})

test('a imagem padrão é um PNG de 1200×630, leve, e não é a de antes', () => {
  const png = arquivo('/og-aportou.png')
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630])
  assert.ok(png.length <= 200 * 1024, `${png.length} bytes`)
  assert.ok(!png.equals(arquivo('/og-aportou-preco-teto.png')))
})
