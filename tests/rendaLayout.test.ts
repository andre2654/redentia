/**
 * A legenda opcional e os pagamentos não podem criar uma terceira coluna
 * nem sobrepor os rótulos das barras. A visão atual agrupa resumo e gráfico
 * na grade. O detalhamento do mês abre em uma janela fora dela.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ref } from 'vue'
import { parse } from 'vue/compiler-sfc'
import { globais, renderizar, urlDe } from './montar-sfc.ts'
import { visaoMock } from '../app/dev/carteiraVisaoMock.ts'

const arquivo = 'app/components/carteira/visao/VisaoRenda.vue'
const fonte = readFileSync(new URL('../' + arquivo, import.meta.url), 'utf8')
const oculto = ref(false)
globais({
  useHiddenValues: () => ({ mask: (v: string) => oculto.value ? '••••' : v, hidden: oculto }),
  useState: (_chave: string, inicial: () => number) => ref(inicial()),
})
const VisaoRenda = (await import(urlDe(arquivo))).default

async function montar(comLegenda: boolean, esconder = false) {
  const visao = visaoMock()
  assert.ok(visao.renda)
  visao.renda.meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'].map(mes => ({
    mes, renda: 1234, gasto: null, porClasse: comLegenda ? { acoes: 234, fii: 1000 } : undefined,
  }))
  visao.renda.marcados = [{ data: '2099-12-10', tickers: ['ITUB4'], valor: 77 }]
  oculto.value = esconder
  return renderizar(VisaoRenda, { visao }, { NuLinkSeta: () => null })
}

test('a legenda fica com as barras, o próximo pagamento com o resumo e o detalhe fora da grade', async () => {
  for (const comLegenda of [false, true]) {
    const html = await montar(comLegenda)
    const { descriptor, errors } = parse('<template>' + html + '</template>')
    assert.deepEqual(errors, [])
    const raiz = descriptor.template!.ast!.children[0]!
    assert.ok('tag' in raiz)
    const grade = raiz.children.find(c => c.loc.source.startsWith('<div id="renda"'))
    assert.ok(grade && 'tag' in grade)
    const partes = grade.children.filter(c => 'tag' in c).map(c => c.loc.source)
    assert.equal(partes.length, 2)
    assert.match(partes[0]!, /class="renda__resumo".*Próximo pagamento.*77,00/s)
    assert.match(partes[1]!, /class="renda__evolucao".*class="renda__grafico"/s)
    assert.equal(partes[1]!.includes('Fundos imobiliários'), comLegenda)
    assert.equal(partes[1]!.includes('Ações'), comLegenda)
    assert.doesNotMatch(grade.loc.source, /id="pagamentos"|Ver detalhes/)
  }
  assert.match(fonte, /@click="abrir\('pagamentos',\s*m\.mes\)/)
  assert.match(fonte, /<AtivosJanela\b[^>]*:pagina="aba"[^>]*>[\s\S]*id="pagamentos"[\s\S]*v-model="escolha"[\s\S]*<\/AtivosJanela>/)
})

test('a grade de duas colunas se empilha em espaço estreito e redistribui mais de seis meses', () => {
  const grade = fonte.match(/\.renda__grade\s*\{[^}]*\}/)?.[0] ?? ''
  assert.match(grade, /display: grid/)
  assert.match(grade, /grid-template-columns: minmax\(0,\s*[.\d]+fr\) minmax\(0,\s*1fr\)/)
  assert.doesNotMatch(grade, /grid-auto-flow|grid-template-rows/)
  assert.match(fonte, /@container secao \(max-width: 720px\)\s*\{\s*\.renda__grade\s*\{\s*grid-template-columns: minmax\(0,\s*1fr\)/)
  assert.match(fonte, /@container recebido \(max-width: 490px\)\s*\{\s*\.renda__grafico:has\(button:nth-child\(7\)\)[^{]*\{[^}]*grid-template-columns: repeat\(6,\s*1fr\)/)
})

test('cada barra tem só o mês no rótulo curto e o valor acessível respeita o olho fechado', async () => {
  const html = await montar(true)
  assert.equal(html.match(/<button\b[^>]*aria-label="[^"]+,\sR\$\s1\.234,00"[^>]*aria-haspopup="dialog"/g)?.length, 12)
  assert.match(html, /aria-label="janeiro, R\$\s1\.234,00"/)
  assert.match(html, /<span>jan<\/span><\/button>/)
  assert.match(html, /<span>dez<\/span><\/button>/)
  assert.match(fonte, /\.renda__grafico button\s*\{[^}]*min-width: 0/)
  assert.match(fonte, /\.renda__valor\s*\{[^}]*white-space: nowrap/)
  const privado = await montar(true, true)
  assert.match(privado, /aria-label="janeiro, ••••"/)
  assert.doesNotMatch(privado, /1\.234,00|77,00/)
})
