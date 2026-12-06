/**
 * "Converse com o seu dinheiro" (utils/converse.ts): quando a janela pode
 * abrir sozinha, o link do WhatsApp, e as conversas de exemplo (a ordem do
 * motor: a reação vem antes do digitando, e os arquivos existem).
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import {
  CENAS_DO_CONVERSE, CONVERSE_ABRE_SOZINHO, RESPIRO_DO_CONVERSE, WHATSAPP_DA_APORTOU, duracaoDaCena, linkDoWhatsapp, numeroDoWhatsapp, pausaDoPasso, pedacosDoTexto,
  podeAbrirConverse, rotaDoConverse,
} from '../app/utils/converse.ts'

const base = { forcado: false, ligado: true, logado: true, caminho: '/', jaViu: false, outroDialogo: false }

test('abre sozinha só com a chave, para quem entrou, uma vez, sem outro diálogo', () => {
  assert.equal(podeAbrirConverse(base), true)
  assert.equal(podeAbrirConverse({ ...base, ligado: false }), false, 'com a chave desligada, não abre para ninguém')
  assert.equal(podeAbrirConverse({ ...base, logado: false }), false)
  assert.equal(podeAbrirConverse({ ...base, jaViu: true }), false)
  assert.equal(podeAbrirConverse({ ...base, outroDialogo: true }), false)
  assert.equal(podeAbrirConverse({ ...base, caminho: '/calculadoras/juros-compostos' }), false)
})

test('?converse=1 abre sempre, para conferir em produção', () => {
  assert.equal(podeAbrirConverse({ forcado: true, ligado: false, logado: false, caminho: '/guias/x', jaViu: true, outroDialogo: true }), true)
})

test('só as telas do produto: nada de entrada, assinatura, calculadora ou guia', () => {
  for (const sim of ['/', '/carteira', '/noticias', '/teses', '/conta', '/avisos', '/asset/PETR4']) assert.equal(rotaDoConverse(sim), true, sim)
  for (const nao of ['/login', '/assinar', '/guias/dividendos', '/calculadoras/preco-teto', '/carteira/x', '/asset']) assert.equal(rotaDoConverse(nao), false, nao)
})

test('o número: só dígitos, com o 55; lixo vira vazio', () => {
  assert.equal(numeroDoWhatsapp('+55 (11) 91234-5678'), '5511912345678')
  assert.equal(numeroDoWhatsapp('11912345678'), '5511912345678')
  assert.equal(numeroDoWhatsapp('1132345678'), '551132345678')
  for (const lixo of ['', null, undefined, '123', 'abc', '55119123456789012']) assert.equal(numeroDoWhatsapp(lixo), '', String(lixo))
})

test('o link abre a conversa com a mensagem pronta; sem número, não há link', () => {
  assert.equal(linkDoWhatsapp('11912345678'), 'https://wa.me/5511912345678?text=oi')
  assert.equal(linkDoWhatsapp('11912345678', 'quanto cai de provento?'), 'https://wa.me/5511912345678?text=quanto%20cai%20de%20provento%3F')
  assert.equal(linkDoWhatsapp(''), null)
  assert.equal(linkDoWhatsapp(), 'https://wa.me/5511940804337?text=oi', 'sem argumento, o número da Aportou')
  assert.equal(numeroDoWhatsapp(WHATSAPP_DA_APORTOU), WHATSAPP_DA_APORTOU)
})

test('o negrito vira pedaço, sem HTML', () => {
  assert.deepEqual(pedacosDoTexto('**R$ 912,07** em dezembro'), [{ texto: 'R$ 912,07', forte: true }, { texto: ' em dezembro', forte: false }])
  assert.deepEqual(pedacosDoTexto('sem nada'), [{ texto: 'sem nada', forte: false }])
  assert.deepEqual(pedacosDoTexto('<b>x</b>'), [{ texto: '<b>x</b>', forte: false }], 'tag fica como texto')
})

test('três conversas, cada uma com a pessoa falando e a Aportou respondendo', () => {
  assert.equal(CENAS_DO_CONVERSE.length, 3)
  assert.equal(new Set(CENAS_DO_CONVERSE.map((c) => c.id)).size, 3)
  for (const c of CENAS_DO_CONVERSE) {
    const tipos = c.passos.map((p) => p.tipo)
    assert.ok(tipos.includes('eu') && tipos.includes('ela'), c.id)
    assert.ok(c.chamada.length <= 34, `${c.id}: a chamada cabe numa linha no celular`)
  }
})

test('a ordem do motor: a reação vem logo depois da mensagem da pessoa e antes do digitando', () => {
  for (const c of CENAS_DO_CONVERSE) {
    c.passos.forEach((p, i) => {
      if (p.tipo !== 'reacao') return
      assert.equal(c.passos[i - 1]?.tipo, 'eu', `${c.id}: reação sem mensagem antes`)
      assert.equal(c.passos[i + 1]?.tipo, 'digitando', `${c.id}: o digitando vem depois da reação`)
    })
    c.passos.forEach((p, i) => {
      if (p.tipo === 'desliza') assert.ok(c.passos.slice(0, i).some((a) => a.tipo === 'carrossel'), `${c.id}: desliza sem carrossel`)
    })
  }
})

test('toda imagem das conversas existe em public/ e é leve', () => {
  const imgs = CENAS_DO_CONVERSE.flatMap((c) => c.passos.flatMap((p) =>
    p.tipo === 'foto' || p.tipo === 'figurinha' ? [p.img] : p.tipo === 'carrossel' ? p.cartoes.map((k) => k.img) : []))
  assert.equal(imgs.length, 4)
  for (const img of imgs) {
    const caminho = new URL(`../public${img}`, import.meta.url)
    assert.ok(existsSync(caminho), img)
    assert.ok(readFileSync(caminho).length < 300_000, `${img} passa de 300 KB`)
  }
})

test('a duração da cena é a soma dos passos mais os respiros, e cabe em 12 s', () => {
  for (const c of CENAS_DO_CONVERSE) {
    const soma = c.passos.reduce((s, p) => s + pausaDoPasso(p), 0)
    assert.equal(duracaoDaCena(c), soma + RESPIRO_DO_CONVERSE.antes + RESPIRO_DO_CONVERSE.depois)
    assert.ok(duracaoDaCena(c) <= 12_000, c.id)
  }
})

test('a janela está no layout e nasce sem abrir sozinha', () => {
  assert.match(readFileSync(new URL('../app/layouts/default.vue', import.meta.url), 'utf8'), /<NuConverse \/>/)
  assert.equal(CONVERSE_ABRE_SOZINHO, false, 'ligar é decisão do dono, junto com abrir o motor novo para todos')
})
