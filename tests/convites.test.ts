/**
 * A ordem dos convites (utils/convites.ts): a tabela do C1Ordem, quem abre
 * sozinho, uma janela por visita, o Converse fora da visita em que a conta
 * nasceu, o recado na frente do Converse, as rotas sem janela e o rótulo de
 * origem.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CHAVE_VISITA, ORDEM, lerVisita, marcarContaNasceu, marcarJanela, origemDoConvite, perfilDe, podeAbrirSozinho, rotaSemJanela,
  type Perfil, type Visita,
} from '../app/utils/convites.ts'

function memoria() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, m }
}

const visitaNova: Visita = { janela: null, contaNasceu: false }
const base = { perfil: 'conta' as Perfil, caminho: '/', visita: visitaNova, jaViu: false, recadoNoAr: false }

test('a tabela inteira do C1Ordem', () => {
  assert.deepEqual(ORDEM, {
    'cookies': { visitante: 'sozinho', conta: 'nunca', assinante: 'nunca' },
    'converse': { visitante: 'nunca', conta: 'sozinho', assinante: 'sozinho' },
    'recado': { visitante: 'no-clique', conta: 'sozinho', assinante: 'sozinho' },
    'resumo': { visitante: 'nunca', conta: 'no-clique', assinante: 'no-clique' },
    'na-pagina': { visitante: 'na-pagina', conta: 'na-pagina', assinante: 'nunca' },
    'folha': { visitante: 'no-clique', conta: 'nunca', assinante: 'nunca' },
    'muro': { visitante: 'nunca', conta: 'no-clique', assinante: 'nunca' },
    'quiz': { visitante: 'nunca', conta: 'no-clique', assinante: 'nunca' },
  })
})

test('para o visitante, nenhuma janela abre sozinha (a faixa de cookies fica no fluxo)', () => {
  for (const [peca, modos] of Object.entries(ORDEM)) {
    if (peca !== 'cookies') assert.notEqual(modos.visitante, 'sozinho', peca)
  }
  for (const peca of ['converse', 'recado'] as const) {
    assert.equal(podeAbrirSozinho(peca, { ...base, perfil: 'visitante', recadoNoAr: peca === 'recado' }), false, peca)
  }
})

test('o perfil: na dúvida sobre a assinatura, não vende', () => {
  assert.equal(perfilDe(false, null), 'visitante')
  assert.equal(perfilDe(false, true), 'visitante')
  assert.equal(perfilDe(true, false), 'conta')
  assert.equal(perfilDe(true, true), 'assinante')
  assert.equal(perfilDe(true, null), 'assinante')
})

test('o Converse abre no Início e na carteira, uma vez', () => {
  assert.equal(podeAbrirSozinho('converse', base), true)
  assert.equal(podeAbrirSozinho('converse', { ...base, perfil: 'assinante', caminho: '/carteira' }), true)
  assert.equal(podeAbrirSozinho('converse', { ...base, caminho: '/carteira/' }), true)
  assert.equal(podeAbrirSozinho('converse', { ...base, caminho: '/?utm_source=x' }), true)
  assert.equal(podeAbrirSozinho('converse', { ...base, caminho: '/noticias' }), false)
  assert.equal(podeAbrirSozinho('converse', { ...base, jaViu: true }), false)
})

test('no máximo uma janela por visita', () => {
  const s = memoria()
  assert.deepEqual(lerVisita(s), visitaNova)
  marcarJanela(s, 'folha')
  const v = lerVisita(s)
  assert.equal(v.janela, 'folha')
  assert.equal(podeAbrirSozinho('converse', { ...base, visita: v }), false)
  assert.equal(podeAbrirSozinho('recado', { ...base, visita: v, recadoNoAr: true }), false)
})

test('Converse (e recado) nunca na visita em que a conta nasceu', () => {
  const s = memoria()
  marcarContaNasceu(s)
  const v = lerVisita(s)
  assert.deepEqual(v, { janela: null, contaNasceu: true })
  assert.equal(podeAbrirSozinho('converse', { ...base, visita: v }), false)
  assert.equal(podeAbrirSozinho('recado', { ...base, visita: v, recadoNoAr: true }), false)
  // a marca da janela não apaga a do nascimento
  marcarJanela(s, 'folha')
  assert.deepEqual(lerVisita(s), { janela: 'folha', contaNasceu: true })
})

test('o recado passa na frente do Converse', () => {
  assert.equal(podeAbrirSozinho('converse', { ...base, recadoNoAr: true }), false)
  assert.equal(podeAbrirSozinho('recado', { ...base, recadoNoAr: true }), true)
  assert.equal(podeAbrirSozinho('recado', { ...base, recadoNoAr: true, caminho: '/noticias' }), true, 'o recado não fica preso ao Início')
  assert.equal(podeAbrirSozinho('recado', { ...base, recadoNoAr: false }), false, 'sem recado no ar, não há o que abrir')
})

test('forçado (?converse=1) abre sempre', () => {
  assert.equal(podeAbrirSozinho('converse', {
    perfil: 'visitante', caminho: '/guias/x', visita: { janela: 'muro', contaNasceu: true }, jaViu: true, recadoNoAr: true, forcado: true,
  }), true)
})

test('rotas onde nada abre sozinho', () => {
  for (const sim of [
    '/calculadora', '/calculadoras', '/calculadoras/juros-compostos', '/calculadora-de-dividendos',
    '/ranking', '/rankings', '/rankings/maiores-dividendos', '/dividendos', '/dividendos/PETR4',
    '/asset/PETR4', '/guias', '/guias/como-investir', '/setor/bancos', '/setores', '/tesouro', '/tesouro-direto',
    '/assinar', '/assinar/', '/assinar?origem=muro', '/ASSET/vale3',
  ]) assert.equal(rotaSemJanela(sim), true, sim)
  for (const nao of ['/', '/carteira', '/noticias', '/teses', '/conta', '/asset', '/assinatura-x']) assert.equal(rotaSemJanela(nao), false, nao)
  assert.equal(podeAbrirSozinho('recado', { ...base, recadoNoAr: true, caminho: '/asset/PETR4' }), false)
})

test('a visita aguenta storage ausente, vazio ou estragado', () => {
  assert.deepEqual(lerVisita(null), visitaNova)
  assert.deepEqual(lerVisita({ getItem: () => '{não é json' }), visitaNova)
  assert.deepEqual(lerVisita({ getItem: () => JSON.stringify({ janela: 'outra', contaNasceu: 'sim' }) }), visitaNova)
  assert.deepEqual(lerVisita({ getItem: () => { throw new Error('bloqueado') } }), visitaNova)
  const s = memoria()
  marcarJanela(s, 'quiz')
  assert.ok(s.m.has(CHAVE_VISITA))
  assert.equal(CHAVE_VISITA, 'nu:visita-convites')
  marcarJanela(null, 'quiz') // não explode
})

test('origemDoConvite separa visitante de quem tem conta, em até 24 caracteres', () => {
  assert.equal(origemDoConvite('home', 'visitante'), 'home')
  assert.equal(origemDoConvite('home', 'conta'), 'home-conta')
  assert.equal(origemDoConvite('muro', 'visitante'), 'muro')
  assert.notEqual(origemDoConvite('home', 'visitante'), origemDoConvite('home', 'assinante'))
  assert.equal(origemDoConvite('Preço Teto', 'visitante'), 'preco-teto')
  for (const perfil of ['visitante', 'conta', 'assinante'] as Perfil[]) {
    const o = origemDoConvite('calculadora-de-juros-compostos-mensal', perfil)
    assert.ok(o.length <= 24, `${o} (${o.length})`)
    assert.ok(!o.includes('--'))
    assert.equal(perfil === 'visitante', !o.endsWith('-conta'), o)
  }
})
