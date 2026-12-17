import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RANKING_SLUGS } from '../app/content/rankings/registry.ts'
import { conversaRanking } from '../app/utils/conversasRankings.ts'

const papeis = ['PETR4','WEGE3','BBDC4']

test('cada ranking parte de uma pergunta própria e oferece um próximo passo', () => {
  const paginas = [...RANKING_SLUGS, 'rankings','acoes-baratas','fiis','small-caps','acoes-que-pagam-dividendos','acoes-que-pagam-dividendos-mensais']
  const cenas = paginas.map(s => conversaRanking(s,papeis))
  assert.equal(new Set(cenas.map(c => c.chamada)).size, paginas.length)
  for (const c of cenas) {
    assert.match(c.chamada, /\?$/)
    assert.ok(c.acao && c.destaque && c.pergunta && c.beneficio && c.detalhe)
    assert.doesNotMatch(c.acao, /Ver no WhatsApp/)
  }
})

test('somente a pergunta pessoal inclui os primeiros códigos válidos e o período escolhido', () => {
  const c = conversaRanking('maiores-baixas-mes', ['PETR4', 'PETR4', 'R$ 900', 'WEGE3', 'BBDC4', 'ITUB4'])
  assert.match(c.pessoal, /30 dias.*PETR4, WEGE3, BBDC4\.$/)
  assert.doesNotMatch(c.pessoal, /900|ITUB4/)
  assert.doesNotMatch(c.pergunta + c.destaque + c.detalhe, /PETR4/)
  assert.match(conversaRanking('maiores-altas-12-meses',papeis).pessoal,/12 meses/)
  assert.doesNotMatch(conversaRanking('mais-baratas-graham',[]).pessoal, /primeiro papel/)
})

test('trocar classe e critério muda o benefício e a continuação', () => {
  assert.equal(conversaRanking('rankings',[], 'renda-fixa').canal,'rank-prefixado')
  assert.equal(conversaRanking('rankings',papeis, 'bdrs').canal,'rank-peso')
  assert.equal(conversaRanking('maiores-dividend-yield',papeis).canal,'rank-renda')
  assert.equal(conversaRanking('maiores-dividend-yield',papeis,'fiis').canal,'calc-fii')
  assert.equal(conversaRanking('fiis',['MXRF11'],'volume').canal,'rank-volume')
  assert.equal(conversaRanking('mais-baratas-graham',papeis).canal,'rank-preco')
  assert.equal(conversaRanking('mais-baratas-bazin',papeis).canal,'rank-renda')
})
