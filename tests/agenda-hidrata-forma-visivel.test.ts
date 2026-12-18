/**
 * Agenda de dividendos: o HTML leva cartões e tabela como antes; o navegador hidrata só a forma
 * que a largura mostra (auditoria 17/12/2026, N10).
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { h } from 'vue'
import { globais, renderizar, urlDe } from './montar-sfc.ts'

globais({})
const ev = (ticker: string, classe: string, href: string | null) => ({
  ticker, nome: `${ticker} SA`, tipo: 'Dividendo', valor: 'R$ 1,00', rate: 1, classe, pagamento: '2026-12-20', pagamentoTexto: '20/12',
  dataCom: '2026-12-01', dataComTexto: '01/12', dataEx: '2026-12-02', dataExTexto: '02/12', href,
})
const dia = { data: '2026-12-20', titulo: '20 de dezembro', eventos: [ev('PETR4', 'acao', '/asset/PETR4'), ev('HGLG11', 'fii', null)] }
const NuAssetLogo = { props: ['ticker'], render(this: { ticker: string }) { return h('i', this.ticker) } }
const NuxtLink = { props: ['to'], render(this: { to: string, $slots: Record<string, () => unknown> }) { return h('a', { href: this.to }, this.$slots.default?.() as never) } }
const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('cada forma hidrata na largura em que aparece (o mesmo corte de 800 px do CSS)', () => {
  const lista = ler('app/components/dividendos/AgendaLista.vue')
  assert.match(lista, /<LazyAgendaCartoes hydrate-on-media-query="\(max-width: 800px\)" :dia="dia" :filtro="filtro" \/>/)
  // complemento exato da condição dos cartões (e do CSS): sem buraco em largura fracionária
  // (800,5 px com zoom não casava nem max-width: 800px nem min-width: 801px; revisão da leva 2a)
  assert.match(lista, /<LazyAgendaTabela hydrate-on-media-query="not all and \(max-width: 800px\)" :dia="dia" :filtro="filtro" \/>/)
  assert.doesNotMatch(lista, /min-width: 801px/)
  assert.match(lista, /@media \(max-width: 800px\) \{\s*\.agl \.agl__cards \{ display: flex; flex-direction: column; \}\s*\.agl \.agl__scroll \{ display: none; \}/)
})

test('o SSR leva as duas formas com todos os pagamentos; o filtro esconde sem tirar do HTML', async () => {
  const Lista = (await import(urlDe('app/components/dividendos/AgendaLista.vue'))).default
  const Cartoes = (await import(urlDe('app/components/dividendos/AgendaCartoes.vue'))).default
  const Tabela = (await import(urlDe('app/components/dividendos/AgendaTabela.vue'))).default
  const comoNoNuxt = (c: unknown) => (_: unknown, { attrs }: { attrs: Record<string, unknown> }) => h(c as never, { dia: attrs.dia, filtro: attrs.filtro })
  const html = await renderizar(Lista, { dias: [dia], contagens: { acao: 1, fii: 1, bdr: 0, outro: 0 } },
    { NuAssetLogo, NuxtLink, LazyAgendaCartoes: comoNoNuxt(Cartoes), LazyAgendaTabela: comoNoNuxt(Tabela) })
  assert.equal(html.match(/class="agl__card"/g)?.length, 2)
  assert.equal(html.match(/<tr>/g)?.length, 3) // cabeçalho + 2
  assert.equal(html.match(/<a href="\/asset\/PETR4" class="agl__ticker">PETR4<\/a>/g)?.length, 2)
  assert.equal(html.match(/<span class="agl__ticker">HGLG11<\/span>/g)?.length, 2)
  assert.match(html, /aria-label="Pagamentos em 20 de dezembro"/)

  const soFii = await renderizar(Cartoes, { dia, filtro: 'fii' }, { NuAssetLogo, NuxtLink })
  assert.equal(soFii.match(/class="agl__card"/g)?.length, 2)
  assert.equal(soFii.match(/display:none/g)?.length, 1)
})
