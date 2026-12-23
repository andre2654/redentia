/**
 * O texto pronto para a discriminação em /imposto-de-renda/{TICKER}: a
 * pessoa digita quantidade e custo, a página completa o resto. O texto vai ser
 * colado no programa da Receita, então a forma dele é o contrato.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CADASTRO_IR, type TipoDoPapel } from '../app/content/imposto-de-renda/cadastro.ts'
import { faltaNaDiscriminacao, lerNumeroDigitado, textoDaDiscriminacao } from '../app/utils/impostoRendaTexto.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const papel = (ticker: string) => ({ ticker, ...CADASTRO_IR[ticker]! })

test('a frase tem quantidade, tipo, nome, código, CNPJ e custo', () => {
  assert.equal(
    textoDaDiscriminacao(papel('ITSA4'), 100, 1050),
    '100 ações preferenciais de Itaúsa (ITSA4), CNPJ 61.532.644/0001-15, custo de R$ 1.050,00',
  )
  assert.equal(
    textoDaDiscriminacao(papel('HGLG11'), 1200, 187_432.5),
    '1.200 cotas do fundo imobiliário Pátria Log (HGLG11), CNPJ 11.728.688/0001-47, custo de R$ 187.432,50',
  )
})

test('cada tipo de papel tem a sua palavra, no singular e no plural', () => {
  const comeco: Record<TipoDoPapel, [ticker: string, um: string, varios: string]> = {
    on: ['PETR3', '1 ação ordinária de Petrobras (PETR3)', '2 ações ordinárias de Petrobras (PETR3)'],
    pn: ['PETR4', '1 ação preferencial de Petrobras (PETR4)', '2 ações preferenciais de Petrobras (PETR4)'],
    pna: ['USIM5', '1 ação preferencial classe A de Usiminas (USIM5)', '2 ações preferenciais classe A de Usiminas (USIM5)'],
    pnb: ['UNIP6', '1 ação preferencial classe B de Unipar (UNIP6)', '2 ações preferenciais classe B de Unipar (UNIP6)'],
    pnc: ['AXIA7', '1 ação preferencial classe C de Axia Energia (AXIA7)', '2 ações preferenciais classe C de Axia Energia (AXIA7)'],
    unit: ['TAEE11', '1 unit de Taesa (TAEE11)', '2 units de Taesa (TAEE11)'],
    bdr: ['AURA33', '1 BDR de Aura Minerals (AURA33)', '2 BDRs de Aura Minerals (AURA33)'],
    bonus: ['PINE14', '1 bônus de subscrição de Banco Pine (PINE14)', '2 bônus de subscrição de Banco Pine (PINE14)'],
    fii: ['MXRF11', '1 cota do fundo imobiliário Maxi Renda (MXRF11)', '2 cotas do fundo imobiliário Maxi Renda (MXRF11)'],
  }
  for (const [ticker, um, varios] of Object.values(comeco)) {
    assert.ok(textoDaDiscriminacao(papel(ticker), 1, 10).startsWith(`${um}, CNPJ `), textoDaDiscriminacao(papel(ticker), 1, 10))
    assert.ok(textoDaDiscriminacao(papel(ticker), 2, 10).startsWith(`${varios}, CNPJ `), textoDaDiscriminacao(papel(ticker), 2, 10))
  }
})

test('o que falta vira lacuna, nunca zero nem número inventado', () => {
  assert.equal(
    textoDaDiscriminacao(papel('ITSA4'), null, null),
    '____ ações preferenciais de Itaúsa (ITSA4), CNPJ 61.532.644/0001-15, custo de R$ ____',
  )
  const semCnpj = { ...papel('ITSA4'), cnpj: null }
  assert.equal(
    textoDaDiscriminacao(semCnpj, 100, 1050),
    '100 ações preferenciais de Itaúsa (ITSA4), CNPJ ____, custo de R$ 1.050,00',
  )
})

test('o aviso da cópia diz o que ainda é lacuna, na ordem do texto', () => {
  const semCnpj = { ...papel('ITSA4'), cnpj: null }
  assert.equal(faltaNaDiscriminacao(papel('ITSA4'), 100, 1050), '')
  assert.equal(faltaNaDiscriminacao(papel('ITSA4'), null, 1050), 'a quantidade')
  assert.equal(faltaNaDiscriminacao(papel('ITSA4'), 100, null), 'o custo')
  assert.equal(faltaNaDiscriminacao(papel('ITSA4'), null, null), 'a quantidade e o custo')
  assert.equal(faltaNaDiscriminacao(semCnpj, 100, 1050), 'o CNPJ')
  assert.equal(faltaNaDiscriminacao(semCnpj, null, null), 'a quantidade, o CNPJ e o custo')
  // falta exatamente quando o texto tem lacuna
  for (const p of [papel('ITSA4'), semCnpj]) {
    for (const [q, c] of [[null, null], [100, null], [null, 1050], [100, 1050]] as const) {
      assert.equal(faltaNaDiscriminacao(p, q, c) !== '', textoDaDiscriminacao(p, q, c).includes('____'), `${p.cnpj} ${q} ${c}`)
    }
  }
})

test('o número digitado do jeito brasileiro vira número; vazio, zero e letra não', () => {
  assert.equal(lerNumeroDigitado('100'), 100)
  assert.equal(lerNumeroDigitado(' 1.200 '), 1200)
  assert.equal(lerNumeroDigitado('1.050,5'), 1050.5)
  assert.equal(lerNumeroDigitado('R$ 187.432,50'), 187_432.5)
  for (const vazio of ['', '   ', '0', '0,00', '-5', 'abc', 'R$', '.', ',']) assert.equal(lerNumeroDigitado(vazio), null, vazio)
})

test('nos 262, o texto só leva letra e sinal comuns', () => {
  for (const [ticker, p] of Object.entries(CADASTRO_IR)) {
    const texto = textoDaDiscriminacao({ ticker, ...p }, 1234, 56_789.1)
    // sem o espaço especial do Intl depois do R$, sem travessão nem aspas curvas: só o alfabeto latino comum
    assert.match(texto, /^[\x20-\x7E\u00C0-\u00FF]+$/, `${ticker}: ${texto}`)
    assert.ok(texto.startsWith('1.234 '), texto)
    assert.ok(texto.endsWith(', custo de R$ 56.789,10'), texto)
    assert.ok(texto.includes(`(${ticker}), CNPJ ${p.cnpj}`), texto)
    assert.ok(texto.length <= 200, `${ticker} ${texto.length}`)
  }
})

test('a página tem o bloco com os dois campos e o botão, e o digitado não sai do navegador', () => {
  const bloco = ler('app/components/imposto-de-renda/ImpostoRendaTexto.vue')
  assert.match(ler('app/pages/imposto-de-renda/[ticker].vue'), /<ImpostoRendaTexto :papel="pacote\.papel" \/>/)
  assert.match(bloco, /Quantidade em 31 de dezembro/)
  assert.match(bloco, /Custo total/)
  assert.match(bloco, /'Copiar texto'/)
  assert.match(bloco, /navigator\.clipboard\.writeText\(texto\.value\)/)
  // a frase aparece na tela com o que a pessoa tem: a gravação de tela não lê, e
  // o chat, que recebe o pedaço da página apontado, fica com o texto em branco
  assert.match(bloco, /data-clarity-mask="true"/)
  assert.match(bloco, /<CalcSplit v-contexto-chat="contexto"/)
  assert.match(bloco, /texto: textoDaDiscriminacao\(props\.papel, null, null\)/)
  // nada de rede, endereço, armazenamento ou medição
  assert.doesNotMatch(bloco, /\$fetch|useFetch|fetch\(|localStorage|sessionStorage|useCookie|navigateTo|useRouter|gtag|dataLayer|<form[\s>]/)
})
