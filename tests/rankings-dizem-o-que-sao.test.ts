/**
 * Os textos dos rankings dizem o que a lista é: a métrica, o período e a
 * ordem. Uma lista de quedas não é uma lista de compras, e uma alta de 12 meses
 * não promete a alta seguinte. As palavras que a pessoa busca continuam.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import baixasDoMes from '../app/content/rankings/copy/maiores-baixas-mes.ts'
import { RANKINGS } from '../app/content/rankings/registry.ts'
import { textoDaEdicao } from '../app/utils/anoDaEdicao.ts'
import { TETO_DESCRICAO } from '../app/utils/serp.ts'

const CONVITE = /oportunidade|turnaround|continuação de alta|value plays?|pechincha|barganha|hora de comprar|comprar gradualmente|zonas? de entrada|entrada de baixo risco|compra com desconto/i

test('nenhum ranking se apresenta como lista de oportunidades', () => {
  for (const m of Object.values(RANKINGS)) {
    const texto = [m.title, textoDaEdicao(m.metaTitle, 2026), textoDaEdicao(m.h1, 2026), m.metaDescription, m.lead, ...m.chips].join('\n')
    assert.doesNotMatch(texto, CONVITE, m.slug)
  }
})

test('a página das maiores quedas do mês não convida a comprar', () => {
  assert.doesNotMatch(JSON.stringify(baixasDoMes), CONVITE)
  const comprar = baixasDoMes.faqItems.find(f => f.q === 'Devo comprar a ação que mais caiu?')
  assert.ok(comprar, 'a pergunta que as pessoas fazem continua na página')
  assert.match(comprar.a, /não um sinal de compra nem de venda/)
  assert.doesNotMatch(comprar.a, /\bsim\b/i)
})

test('as palavras que a pessoa busca continuam nos textos', () => {
  const { 'maior-potencial-upside': upside, 'maiores-baixas-mes': mes, 'maiores-altas-12-meses': altas, 'maiores-baixas-12-meses': baixas } = RANKINGS
  assert.match(upside!.metaDescription, /upside.*preço justo.*Graham.*Bazin/)
  assert.match(mes!.metaDescription, /mais caíram em 30 dias na B3/)
  assert.match(altas!.metaDescription, /mais subiram nos últimos 12 meses na B3/)
  assert.match(baixas!.metaDescription, /mais caíram nos últimos 12 meses na B3/)
  for (const m of [upside!, mes!, altas!, baixas!]) assert.ok(m.metaDescription.length <= TETO_DESCRICAO, `${m.slug}: ${m.metaDescription.length}`)

  const guia = JSON.stringify(baixasDoMes)
  for (const termo of ['armadilha de valor', 'value trap', 'Stop loss', 'Ibovespa', 'mais caíram']) assert.ok(guia.includes(termo), termo)
})
