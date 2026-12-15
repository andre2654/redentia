/**
 * /calculadora/ipca: correção de um valor pelo IPCA (app/utils/ipca.ts).
 * Os três fatores abaixo são os da Calculadora do Cidadão do Banco Central
 * (Correção de valores, IPCA), lidos em 14/12/2026 com R$ 1.000,00:
 *   01/2020 a 12/2020 → 1,04517340
 *   07/1994 a 11/2026 → 9,02200300
 *   01/2015 a 11/2026 → 1,90507420
 *   01/2016 a 11/2026 → 1,72134630 (R$ 1.721,35, o exemplo da página)
 * O mês inicial e o mês final entram na conta.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  SERIE_IPCA_GUARDADA,
  corrigirPeloIpca,
  curvaIpca,
  escolherSerieIpca,
  ipca12Meses,
  ipcaDoAno,
  lerSerieDoSgs,
  mesDoLink,
  mesPorExtenso,
  mesesEntre,
  porAnoIpca,
  somarMeses,
  ultimoMesIpca,
  type SerieIpca,
} from '../app/utils/ipca.ts'
import { IPCA_INICIO, IPCA_VARIACOES_GUARDADAS } from '../app/utils/ipca-serie.ts'
import { NAV_DO_TOPO } from '../app/utils/topo.ts'
import { indiceDePaginas, paginasQueCasam } from '../app/utils/buscaPaginas.ts'
import { SUFIXO_MARCA, TETO_DESCRICAO, TETO_TITULO } from '../app/utils/serp.ts'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)
const S = SERIE_IPCA_GUARDADA

test('a série guardada começa em julho de 1994 e vai, sem buraco, pelo menos até novembro de 2026', () => {
  assert.equal(IPCA_INICIO, 199407)
  assert.equal(IPCA_VARIACOES_GUARDADAS[0], 6.84)
  assert.ok(IPCA_VARIACOES_GUARDADAS.length >= 389)
  assert.ok(ultimoMesIpca(S) >= 202611)
  assert.ok(IPCA_VARIACOES_GUARDADAS.every((v) => Number.isFinite(v) && v > -5 && v < 10))
})

test('os três fatores batem com a Calculadora do Cidadão do Banco Central', () => {
  perto(corrigirPeloIpca(S, 1000, 202001, 202012)!.fator, 1.0451734, 5e-8)
  perto(corrigirPeloIpca(S, 1000, 199407, 202611)!.fator, 9.022003, 5e-8)
  perto(corrigirPeloIpca(S, 1000, 201501, 202611)!.fator, 1.9050742, 5e-8)
  perto(corrigirPeloIpca(S, 1000, 201601, 202611)!.fator, 1.7213463, 5e-8)
  perto(corrigirPeloIpca(S, 1000, 201501, 202611)!.corrigido, 1905.07)
  perto(corrigirPeloIpca(S, 1000, 201601, 202611)!.corrigido, 1721.35)
})

test('um mês só aplica a inflação daquele mês: o inicial e o final entram', () => {
  const c = corrigirPeloIpca(S, 100, 199407, 199407)!
  assert.equal(c.meses, 1)
  perto(c.corrigido, 106.84, 1e-9)
})

test('a média ao ano de um ano fechado é o próprio IPCA do ano', () => {
  const c = corrigirPeloIpca(S, 1000, 202001, 202012)!
  assert.equal(c.meses, 12)
  perto(c.mediaAnual, c.variacao, 1e-12)
  perto(ipcaDoAno(S, 2020)!, c.variacao, 1e-12)
  perto(ipcaDoAno(S, 2020)! * 100, 4.52)
})

test('poder de compra: o equivalente no início vezes o fator devolve o valor', () => {
  const c = corrigirPeloIpca(S, 1000, 201601, 202611)!
  perto(c.equivalenteNoInicio * c.fator, 1000, 1e-9)
  perto(c.perdaDoPoderDeCompra, 1 - 1 / c.fator, 1e-12)
})

test('recusa valor não positivo, mês fora da série e intervalo invertido', () => {
  assert.equal(corrigirPeloIpca(S, 0, 202001, 202012), null)
  assert.equal(corrigirPeloIpca(S, -5, 202001, 202012), null)
  assert.equal(corrigirPeloIpca(S, 1000, 199406, 202012), null)
  assert.equal(corrigirPeloIpca(S, 1000, 202001, somarMeses(ultimoMesIpca(S), 1)), null)
  assert.equal(corrigirPeloIpca(S, 1000, 202012, 202001), null)
  assert.equal(corrigirPeloIpca(S, 1000, 202013, 202101), null)
})

test('ano a ano: os meses somam o prazo e o último valor é o corrigido', () => {
  const c = corrigirPeloIpca(S, 1000, 201607, 202611)!
  const linhas = porAnoIpca(S, 1000, 201607, 202611)
  assert.equal(linhas[0]!.ano, 2016)
  assert.equal(linhas[0]!.meses, 6)
  assert.equal(linhas.at(-1)!.ano, 2026)
  assert.equal(linhas.at(-1)!.meses, 11)
  assert.equal(linhas.reduce((s, l) => s + l.meses, 0), c.meses)
  perto(linhas.at(-1)!.valor, c.corrigido, 1e-9)
  perto(linhas.find((l) => l.ano === 2020)!.variacao, ipcaDoAno(S, 2020)!, 1e-12)
})

test('a curva mês a mês começa no valor e termina no corrigido', () => {
  const c = corrigirPeloIpca(S, 1000, 201601, 202611)!
  const curva = curvaIpca(S, 1000, 201601, 202611)
  assert.equal(curva.length, c.meses + 1)
  assert.equal(curva[0], 1000)
  perto(curva.at(-1)!, c.corrigido, 1e-9)
})

test('12 meses: o acumulado até o último mês publicado', () => {
  const ate = ultimoMesIpca(S)
  perto(ipca12Meses(S)!, corrigirPeloIpca(S, 1, somarMeses(ate, -11), ate)!.variacao, 1e-12)
})

test('meses: soma, distância e nome', () => {
  assert.equal(somarMeses(202611, 1), 202612)
  assert.equal(somarMeses(202612, 1), 202701)
  assert.equal(somarMeses(202601, -1), 202512)
  assert.equal(mesesEntre(202001, 202012), 12)
  assert.equal(mesesEntre(199407, 202611), 389)
  assert.equal(mesPorExtenso(201601), 'janeiro de 2016')
})

test('o mês do link: 201601, 2016-01 e 01/2016; lixo vira NaN', () => {
  assert.equal(mesDoLink('201601'), 201601)
  assert.equal(mesDoLink('2016-01'), 201601)
  assert.equal(mesDoLink('01/2016'), 201601)
  assert.ok(Number.isNaN(mesDoLink('201613')))
  assert.ok(Number.isNaN(mesDoLink('abc')))
  assert.ok(Number.isNaN(mesDoLink('')))
})

test('SGS: lê a resposta do Banco Central e recusa série com buraco ou valor quebrado', () => {
  const bruto = [
    { data: '01/06/1994', valor: '47.43' },
    { data: '01/07/1994', valor: '6.84' },
    { data: '01/08/1994', valor: '1.86' },
  ]
  assert.deepEqual(lerSerieDoSgs(bruto), { inicio: 199407, variacoes: [6.84, 1.86] })
  assert.equal(lerSerieDoSgs([{ data: '01/07/1994', valor: '6.84' }, { data: '01/09/1994', valor: '1.53' }]), null)
  assert.equal(lerSerieDoSgs([{ data: '01/07/1994', valor: 'x' }]), null)
  assert.equal(lerSerieDoSgs([{ data: '01/08/1994', valor: '1.86' }]), null)
  assert.equal(lerSerieDoSgs({ erro: true }), null)
  assert.equal(lerSerieDoSgs([]), null)
})

test('entre a série do Banco Central e a guardada, vale a mais comprida que concorda com a guardada', () => {
  const maior: SerieIpca = { inicio: IPCA_INICIO, variacoes: [...IPCA_VARIACOES_GUARDADAS, 0.4] }
  assert.equal(escolherSerieIpca(maior).fonte, 'bcb')
  assert.equal(escolherSerieIpca(maior).serie.variacoes.length, IPCA_VARIACOES_GUARDADAS.length + 1)
  const menor: SerieIpca = { inicio: IPCA_INICIO, variacoes: IPCA_VARIACOES_GUARDADAS.slice(0, 100) }
  assert.equal(escolherSerieIpca(menor).fonte, 'guardada')
  const diferente: SerieIpca = { inicio: IPCA_INICIO, variacoes: [9.99, ...IPCA_VARIACOES_GUARDADAS.slice(1), 0.4] }
  assert.equal(escolherSerieIpca(diferente).fonte, 'guardada')
  assert.equal(escolherSerieIpca(null).fonte, 'guardada')
})

test('a página está registrada: lista de calculadoras, sitemap, llms.txt, busca e menu', () => {
  const ferramentas = NAV_DO_TOPO.find((i) => i.label === 'Ferramentas')!.children!.map((c) => c.to)
  assert.equal(ferramentas[ferramentas.indexOf('/calculadora/selic') + 1], '/calculadora/ipca')
  const indice = indiceDePaginas()
  assert.equal(paginasQueCasam('ipca', indice)[0]?.href, '/calculadora/ipca')
  assert.ok(paginasQueCasam('inflação', indice).some((p) => p.href === '/calculadora/ipca'))
  assert.match(ler('app/pages/calculadoras.vue'), /to: '\/calculadora\/ipca'/)
  assert.match(ler('server/utils/site-pages.ts'), /path: '\/calculadora\/ipca'/)
  assert.match(ler('server/routes/llms.txt.ts'), /\/calculadora\/ipca\)/)
  assert.match(ler('app/utils/buscaPaginas.ts'), /href: '\/calculadora\/ipca'/)
})

test('título e descrição cabem na SERP', () => {
  const pagina = ler('app/pages/calculadora/ipca/index.vue')
  const titulo = /usePageSeo\(\{\s*title: '([^']+)'/.exec(pagina)?.[1] ?? ''
  const descricao = /description: '([^']+)',\s*path: '\/calculadora\/ipca'/.exec(pagina)?.[1] ?? ''
  assert.ok(titulo.length > 0 && (titulo + SUFIXO_MARCA).length <= TETO_TITULO, `título com ${(titulo + SUFIXO_MARCA).length}`)
  assert.ok(descricao.length > 0 && descricao.length <= TETO_DESCRICAO, `descrição com ${descricao.length}`)
})
