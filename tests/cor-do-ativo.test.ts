/**
 * A cor do cartão de ativo (utils/corDoAtivo.ts, 06/12/2026): o porte da regra
 * `coresDoCartao` do chat-service (src/render/cor.ts), que pinta o PNG do
 * WhatsApp. O que este teste segura:
 *  - os neutros em hex são o espelho exato dos tokens (o componente pinta o
 *    neutro com os tokens; a conta de contraste precisa dos hex);
 *  - sem cor, cor cinza ou fora do formato: neutro;
 *  - amarelo, laranja e cor clara viram fundo claro com tinta escura; o resto, escuro
 *    com tinta branca;
 *  - nenhuma cor sai sem AA (4,5:1) na tinta e na tinta de apoio, contra as
 *    duas pontas do degradê;
 *  - casos fixos, para a regra não divergir da do PNG sem alguém ver.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NEUTRO_DO_CARTAO, coresDoAtivo, contraste, hexParaOklch } from '../app/utils/corDoAtivo.ts'

const tokens = readFileSync(new URL('../app/assets/css/tokens.css', import.meta.url), 'utf8')
const token = (nome: string) => (tokens.match(new RegExp(`--${nome}:\\s*(#[0-9a-fA-F]{6})`))?.[1] ?? '').toLowerCase()

test('os neutros do cartão são os tokens da marca', () => {
  assert.equal(NEUTRO_DO_CARTAO.fundo.toLowerCase(), token('nu-navy-2'))
  assert.equal(NEUTRO_DO_CARTAO.fundoFim.toLowerCase(), token('nu-navy'))
  assert.equal(NEUTRO_DO_CARTAO.tinta.toLowerCase(), token('nu-cream-text'))
  assert.equal(NEUTRO_DO_CARTAO.tintaEscura.toLowerCase(), token('nu-ink'))
  assert.equal(NEUTRO_DO_CARTAO.tintaClara.toLowerCase(), token('nu-white'))
})

test('sem cor, cinza ou fora do formato: o neutro', () => {
  for (const cor of [undefined, null, '', 'verde', '#12345', '#808080', '#ffffff', '#000000']) {
    assert.equal(coresDoAtivo(cor).modo, 'neutro', String(cor))
  }
})

test('amarelo, laranja e cor clara: fundo claro com tinta escura; o resto: escuro com tinta branca', () => {
  for (const cor of ['#FCF000', '#FFD400', '#9FE6FF', '#F58220', '#F7931A']) {
    const k = coresDoAtivo(cor)
    assert.equal(k.modo, 'claro', cor)
    assert.equal(k.tinta, NEUTRO_DO_CARTAO.tintaEscura)
    const l = hexParaOklch(k.fundo).l
    assert.ok(l >= 0.735 && l <= 1, `${cor}: L ${l}`)
  }
  for (const cor of ['#008542', '#003A70', '#EC0000', '#6E2B90']) {
    const k = coresDoAtivo(cor)
    assert.equal(k.modo, 'escuro', cor)
    assert.equal(k.tinta, NEUTRO_DO_CARTAO.tintaClara)
    // o degradê desce para um tom mais fundo da mesma cor
    assert.ok(hexParaOklch(k.fundoFim).l < hexParaOklch(k.fundo).l, cor)
    // o croma fica no teto (0,16; o fim do degradê, 0,17)
    assert.ok(hexParaOklch(k.fundo).c <= 0.1605, `${cor}: C ${hexParaOklch(k.fundo).c}`)
  }
})

test('nenhuma cor sai sem AA: a tinta e a de apoio contra as duas pontas', () => {
  const amostra: string[] = []
  for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) {
    amostra.push(`#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`)
  }
  for (const cor of amostra) {
    const k = coresDoAtivo(cor)
    for (const f of [k.fundo, k.fundoFim]) {
      assert.ok(contraste(k.tinta, f) >= 4.5, `${cor} (${k.modo}): tinta ${contraste(k.tinta, f).toFixed(2)}`)
      assert.ok(contraste(k.tintaSuave, f) >= 4.5, `${cor} (${k.modo}): apoio ${contraste(k.tintaSuave, f).toFixed(2)}`)
    }
  }
})

test('casos fixos (iguais aos do PNG do chat-service)', () => {
  // conferidos contra coresDoCartao de src/render/cor.ts em 06/12/2026, com os mesmos neutros
  // (4.096 cores de uma grade do RGB deram resultado idêntico nas duas pontas)
  assert.deepEqual(coresDoAtivo('#008542'), { modo: 'escuro', fundo: '#007e3e', fundoFim: '#006731', tinta: '#FFFFFF', tintaSuave: '#e6f2ec' })
  assert.deepEqual(coresDoAtivo('#FCF000'), { modo: 'claro', fundo: '#eae46e', fundoFim: '#dbd350', tinta: '#111827', tintaSuave: '#3c4135' })
  const neutro = coresDoAtivo(undefined)
  assert.deepEqual({ fundo: neutro.fundo, fundoFim: neutro.fundoFim, tinta: neutro.tinta }, { fundo: '#1B2434', fundoFim: '#111827', tinta: '#F6F2E9' })
})
