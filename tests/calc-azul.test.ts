// O topo azul das outras calculadoras (site novo, 07/12/2026): o tamanho do
// número gigante e o "Esta conta" da conversa. Nenhuma conta das calculadoras
// mora em utils/calc-azul.ts: só desenho e texto. E as páginas: o resultado no
// azul, a conversa própria e as perguntas num acordeão só.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { contextoDaConta, tamanhoDoAzul } from '../app/utils/calc-azul.ts'
import { partesDoNumero } from '../app/utils/rankingCalmo.ts'

const ler = (c: string) => readFileSync(new URL(`../${c}`, import.meta.url), 'utf8')

test('número curto vai no tamanho cheio do quadro; número longo encolhe para caber', () => {
  const curto = tamanhoDoAzul(partesDoNumero('R$ 32,41'))
  assert.equal(curto.maximo, 156)
  assert.equal(curto.minimo, 72)
  const longo = tamanhoDoAzul(partesDoNumero('R$ 3.256.514'))
  assert.ok(longo.maximo < 156 && longo.maximo >= 64, String(longo.maximo))
  assert.ok(longo.minimo < 72 && longo.minimo >= 40, String(longo.minimo))
  // a largura estimada cabe na coluna (600px no computador, 330 no celular)
  const ems = 9 * 0.58 + 0.5
  assert.ok(ems * longo.maximo <= 600 && ems * longo.minimo <= 330)
  // o piso nunca passa do teto
  const enorme = tamanhoDoAzul({ valor: '1.000.000.000.000', moeda: 'R$' })
  assert.ok(enorme.minimo <= enorme.maximo)
})

test('o corte do número separa moeda e sufixo (o mesmo dos rankings)', () => {
  assert.deepEqual(partesDoNumero('R$ 412.335'), { valor: '412.335', moeda: 'R$', tom: 'neutro' })
  const p = partesDoNumero('6,00%')
  assert.equal(p.valor, '6,00')
  assert.equal(p.sufixo, '%')
})

test('o "Esta conta" leva o resumo e lembra que não é recomendação', () => {
  const c = contextoDaConta('juros-1', 'Juros compostos', '/calculadora/juros-compostos', ['Resultado: R$ 412.335.', ''])
  assert.equal(c.rotulo, 'Esta conta')
  assert.equal(c.icone, 'calculadoras')
  assert.equal(c.chat.tipo, 'calculadora')
  assert.equal(c.chat.rota, '/calculadora/juros-compostos')
  assert.match(c.chat.texto, /^Resultado: R\$ 412\.335\. É a conta/)
  assert.match(c.chat.texto, /não recomendação de compra ou venda/)
})

test('as calculadoras declaram a conversa própria e usam o topo azul', () => {
  const paginas = [
    'app/pages/calculadora/juros-compostos/index.vue',
    'app/pages/calculadora/juros-compostos/[scenario].vue',
    'app/pages/calculadora/aposentadoria/index.vue',
    'app/pages/calculadora/aposentadoria/[scenario].vue',
    'app/pages/calculadora/quanto-investir/index.vue',
    'app/pages/calculadora/quanto-investir/[scenario].vue',
    'app/pages/calculadora/dividend-yield.vue',
    'app/pages/calculadora/imposto-renda.vue',
    'app/pages/calculadora/ir-dividendos-jcp.vue',
    'app/pages/calculadora/acoes.vue',
    'app/pages/calculadora/planejamento.vue',
    'app/pages/calculadora/preco-teto/fii.vue',
    'app/pages/planilha/preco-teto.vue',
    'app/pages/quanto-rende/[ticker].vue',
    'app/pages/quanto-rende/tesouro/[slug].vue',
  ]
  for (const p of paginas) {
    const src = ler(p)
    assert.match(src, /definePageMeta\(\{[\s\S]*?azul: true/, p)
    // a caixa em linha saiu (08/12/2026): a conversa mora no lançador do canto
    assert.doesNotMatch(src, /<NuConversa|titulo-conversa/, p)
    assert.match(src, /:trilha="trilha"/, p)
    // o H1 é um só, no slot h1 do azul
    assert.equal(src.match(/<template #h1>/g)?.length ?? 0, 1, p)
    assert.doesNotMatch(src, /<CalcTopo\b/, p)
  }
  const casca = ler('app/components/calc/CalcPaginaAzul.vue')
  assert.match(casca, /<h1 class="cpa__h1/)
  assert.doesNotMatch(casca, /<NuConversa/)
  assert.match(casca, /<NuAzulNumero/)
  // a pergunta escrita a partir do resultado vai para o campo do painel (rascunho), a conta anexada
  assert.match(casca, /useChatDaPagina\(\(\) => \(\{\n  contexto: props\.contexto,\n  sugestoes: props\.sugestoes \?\? \[\],\n  rascunho: props\.pergunta,/)
})
