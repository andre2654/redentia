/**
 * Revisão da leva 2c (testes que só liam o fonte): a tela da tese só abre com conta E com a
 * forma completa. Monta TeseAtivos e TeseDiary de verdade (tests/montar-sfc.ts), com o
 * TESE_ABERTA que a página provê (teseAberta), nos três estados: visitante; com conta e a
 * forma do visitante ainda na mão (entrou sem recarregar e a completa não chegou ou falhou);
 * com conta e a completa.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as vue from 'vue'
import { renderToString } from 'vue/server-renderer'
import { globais, urlDe } from './montar-sfc.ts'
import * as format from '../app/utils/format.ts'
import * as chatPainel from '../app/utils/chat-painel.ts'
import { TESE_ABERTA, teseAberta, teseDoVisitante } from '../app/utils/teseDoVisitante.ts'
import type { TesePayload } from '../app/types/tese.ts'

const sessao = vue.ref(false)
globais(format, chatPainel, {
  inject: vue.inject,
  useSobreDoContexto: () => 'Bancos',
  useChatPainel: () => ({ abrir: () => {} }),
  useAuthState: () => ({ isAuthenticated: sessao }),
  useRoute: () => ({ fullPath: '/tese/s', path: '/tese/s' }),
  useCadastroFolha: () => ({ abrir: () => {} }),
})
const carregar = async (p: string) => (await import(urlDe(p))).default
const TeseAtivos = await carregar('app/components/tese/TeseAtivos.vue')
const TeseDiary = await carregar('app/components/tese/TeseDiary.vue')
const toco = (nome: string, render: (p: Record<string, unknown>) => vue.VNodeChild = () => null) =>
  vue.defineComponent({ name: nome, inheritAttrs: false, props: { linha: Object, ticker: String }, setup: (p, { slots }) => () => vue.h('span', { class: `toco-${nome}` }, [render(p) as never, slots.default?.()]) })
const registrados = {
  // a linha aberta: o código e o porquê (o que só a forma completa traz depois do 2º)
  TeseAtivoLinha: toco('TeseAtivoLinha', (p) => `${(p.linha as { ticker: string }).ticker}|${(p.linha as { porque: { inicio: string } }).porque.inicio}`),
  NuAssetLogo: toco('NuAssetLogo'), NuEyebrow: toco('NuEyebrow'), NuSelo: toco('NuSelo'), NuAcordeao: toco('NuAcordeao'),
  NuBotaoSeta: toco('NuBotaoSeta'), NuFaixaMarca: toco('NuFaixaMarca'), MarcaCorte: toco('MarcaCorte'), NuLinkSeta: toco('NuLinkSeta'), NuxtLink: toco('NuxtLink'), NuDayModal: toco('NuDayModal'), LazyNuDayModal: toco('LazyNuDayModal'),
}

const tickers = ['AAAA3', 'BBBB4', 'CCCC3', 'DDDD3', 'EEEE3', 'FFFF3', 'GGGG3']
const completa = {
  slug: 's', title: 'T', hero: { cat: 'c', titlePre: 'T', titleHi: '', titlePost: '', subtitle: 's', image: null, convBadge: null, sinceBadge: null, ativosBadge: '7 ativos', revalBadge: null },
  ativos: tickers.map((t) => ({ ticker: t, name: `Nome ${t}`, role: `Papel ${t}`, status: 'Núcleo', rationale: `Porque ${t}.`, catalyst: '' })),
  verdicts: [], monitoring: null, editorial: null, numbers: null, evalSection: null, studiesCount: 9, drivers: null,
  diary: { metaLine: 'm', moreLabel: null, studies: Array.from({ length: 9 }, (_, i) => ({ id: i, dateBadge: `${i} dez`, isToday: false, conv: null, title: `Título ${i}`, summary: `Resumo ${i}`, decisions: [], sources: [], rowDate: `${i} dez` })) },
  report: null, seo: { title: 't', description: 'd', image: null, datePublished: null, dateModified: null, wordCount: null },
} as unknown as TesePayload

async function montar(comConta: boolean, tese: TesePayload) {
  sessao.value = comConta
  const conta = vue.ref(comConta)
  const t = vue.shallowRef(tese)
  const raiz = vue.defineComponent({
    setup() {
      vue.provide(TESE_ABERTA, teseAberta(conta, t))
      return () => [
        vue.h(TeseAtivos, { ativos: t.value.ativos, cards: [], ultimoEstudo: t.value.diary!.studies[0], metaLine: null, studiesCount: 9 }),
        vue.h(TeseDiary, { diary: t.value.diary }),
      ]
    },
  })
  const app = vue.createSSRApp(raiz)
  for (const [n, c] of Object.entries(registrados)) app.component(n, c)
  app.directive('revelar', { getSSRProps: () => ({}) })
  const avisos: string[] = []
  app.config.warnHandler = (m) => { avisos.push(m) }
  const html = await renderToString(app)
  assert.deepEqual(avisos, [])
  const abertas = [...html.matchAll(/class="toco-TeseAtivoLinha"[^>]*>([^<]*)/g)].map((m) => m[1])
  return {
    abertas,
    trancadas: (html.match(/class="tat__trancada"/g) ?? []).length,
    convite: html.includes('Você viu'),
    diarioTrancado: html.includes('tdi__locked'),
    estudos: (html.match(/class="tdi__item/g) ?? []).length,
  }
}

test('visitante: 2 linhas abertas, 3 trancadas, o convite e o diário embaçado', async () => {
  const r = await montar(false, teseDoVisitante(completa))
  assert.deepEqual(r.abertas, ['AAAA3|Porque AAAA3.', 'BBBB4|Porque BBBB4.'])
  assert.equal(r.trancadas, 3)
  assert.equal(r.convite, true)
  assert.equal(r.diarioTrancado, true)
  assert.equal(r.estudos, 5)
})

test('com conta e só a forma do visitante na mão: continua a tela do visitante (nenhuma linha aberta vazia)', async () => {
  const r = await montar(true, teseDoVisitante(completa))
  assert.deepEqual(r.abertas, ['AAAA3|Porque AAAA3.', 'BBBB4|Porque BBBB4.'])
  assert.equal(r.trancadas, 3)
  assert.equal(r.convite, true)
  assert.equal(r.diarioTrancado, true)
})

test('com conta e a forma completa: tudo aberto, sem convite', async () => {
  const r = await montar(true, completa)
  assert.deepEqual(r.abertas, tickers.map((t) => `${t}|Porque ${t}.`))
  assert.equal(r.trancadas, 0)
  assert.equal(r.convite, false)
  assert.equal(r.diarioTrancado, false)
})

test('a forma completa sem conta (chegou atrasada depois de sair) não abre a tela', async () => {
  const r = await montar(false, completa)
  assert.equal(r.abertas.length, 2)
  assert.equal(r.trancadas, 3)
})
