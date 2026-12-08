/**
 * Acabamento das páginas de mercado (Aportou, 2ª rodada, 11/11/2026): o que a
 * lapidação combinou e não pode se desfazer numa edição futura.
 *  - um filtro só (o NuTrilho da base, desde a robustez de 11/11/2026; antes o
 *    MercadoTrilho) e um fecho só (MercadoFecho, com o corte pela
 *    classe global .nu-corte-fundo: regra do dono, o corte sai do canto de cima
 *    à esquerda e ninguém o reposiciona);
 *  - as tabelas põem a métrica do ranking logo depois do ativo;
 *  - o cartão da /teses fala a língua da tela de tese (o NuSelo, que era o TeseSelo) e não inventa selo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('o fecho das páginas de mercado é o cartão branco com o botão azul (identidade nova)', () => {
  const fecho = ler('app/components/ranking/MercadoFecho.vue')
  // 07/12/2026: o painel cobalto com o corte virou o cartão branco do canvas
  assert.match(fecho, /class="mfe__cartao nu-cartao-b"/)
  assert.match(fecho, /<NuBotaoSeta [^>]*tamanho="m"/)
  assert.doesNotMatch(fecho, /--nu-grad-cobalto|MarcaCorte|variante="creme"/)
  // os rankings saíram em 07/12/2026: o desenho novo (R1Rankings) termina nos rankings irmãos
  for (const p of ['app/pages/setor/index.vue', 'app/pages/setor/[slug].vue', 'app/pages/tesouro/index.vue', 'app/pages/tesouro/[slug].vue']) {
    const src = ler(p)
    assert.match(src, /<MercadoFecho\b/, p)
    assert.doesNotMatch(src, /<NuCtaPhoto\b/, p)
  }
})

test('os filtros das páginas de mercado usam o mesmo trilho', () => {
  const trilho = ler('app/components/nu/NuTrilho.vue')
  assert.match(trilho, /--ntr-h: 36px/) // alvo de toque do contrato (no tamanho p o toque também chega a 44px)
  assert.match(trilho, /--ntr-pilula: var\(--nu-white\)/) // a escolhida branca sobre o trilho creme (C5Calc, segunda passada)
  // a cópia local saiu: uma peça só para a mesma função
  assert.equal(existsSync(new URL('../app/components/ranking/MercadoTrilho.vue', import.meta.url)), false)
  for (const p of ['app/pages/noticias.vue', 'app/components/teses/TesesGrade.vue']) {
    const src = ler(p)
    assert.match(src, /<NuTrilho\b/, p)
    assert.doesNotMatch(src, /<NuFilterPills\b/, p)
  }
  // filtrar uma lista é a pílula da base (NuFiltro, segunda passada): o tipo do ranking e a classe do hub
  for (const p of ['app/pages/rankings/index.vue', 'app/pages/tesouro/index.vue', 'app/components/ranking/RankTypeTabs.vue', 'app/components/ranking/RankSeletor.vue']) {
    assert.match(ler(p), /<NuFiltro\b/, p)
  }
})

test('a tabela do ranking põe a métrica principal logo depois do ativo, sem perder coluna', () => {
  const tabela = ler('app/components/ranking/RankTable.vue')
  assert.match(tabela, /primary\?: RankingColumnKey/)
  const cab = tabela.slice(tabela.indexOf('<thead>'), tabela.indexOf('</thead>'))
  assert.ok(cab.indexOf('rkt__th--asset') < cab.indexOf('rkt__th--main'), 'ativo antes da principal')
  // a variação é texto colorido da .nu-tabela, nunca selo cheio (segunda passada)
  assert.doesNotMatch(tabela, /<NuSelo/)
  assert.match(tabela, /nu-tabela__var--/)
  assert.ok(cab.indexOf('rkt__th--main') < cab.indexOf('>Cotação<'), 'principal antes da cotação')
  assert.match(tabela, /demais = computed\(\(\) => defs\.value\.filter\(\(c\) => c\.key !== principal\.value\?\.key\)\)/)
  assert.match(ler('app/pages/ranking/[slug].vue'), /:primary="meta\.primaryMetric"/)
})

test('o cartão da /teses: convicção e retorno em texto, papéis no NuTicker, só o que a lista traz', () => {
  const grade = ler('app/components/teses/TesesGrade.vue')
  // segunda passada (08/12/2026): um chip só no site; o cartão leva a meta em texto e os papéis no NuTicker
  assert.match(grade, /<span v-if="t\.conviccao != null">Convicção <b>\{\{ t\.conviccao \}\} de 100<\/b><\/span>/)
  assert.match(grade, /<span v-if="extras\[t\.slug\]\?\.retorno"/)
  assert.match(grade, /<span v-if="extras\[t\.slug\]\?\.ativos" class="tgr__ativos">/)
  assert.match(grade, /<NuTicker v-for="\(tk, k\) in t\.tickers\.slice\(0, QUANTOS_PAPEIS\)"/)
  // a capa só entra quando a tese tem imagem
  assert.match(grade, /<span v-if="t\.capa && !falhouImagem\[t\.slug\]" class="tgr__capa">/)
  assert.match(grade, /Abrir tese</)
})
