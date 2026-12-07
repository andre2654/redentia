<script setup lang="ts">
// SÓ NO DEV (07/12/2026): a /carteira de quem assina na moldura nova
// (K1Carteira), sem sessão, com o mock de app/dev/carteiraVisaoMock.ts. Serve
// para desenhar e tirar foto sem entrar na conta de ninguém: o dev server local
// fala com a API de produção, e a /carteira de verdade pede um token real.
// As posições são as do mock da visão; o dia, o preço médio e o banco de cada
// uma são inventados aqui (semente fixa: a foto não muda), só para o desenho.
// ?cenario=normal|calmo|velho|semgasto troca os avisos do motor.
// Fora do `nuxi dev` a rota nem existe (pages/dev/ sai no nuxt.config).
import type { AtivoDaCarteira, CarteiraPayload } from '~/types/carteira'
import type { SeriesPoint } from '~/types/acao'
import { heatmapMock, movimentosMock, visaoMock, type CenarioVisao } from '~/dev/carteiraVisaoMock'
import { brl2, marcaNaResposta } from '~/utils/carteiraVisao'
import { marcaNoTexto } from '~/utils/marcaNoTexto'
import K1Carteira from '~/components/carteira/k1/K1Carteira.vue'

definePageMeta({
  azul: true,
  conversaPropria: true,
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})
useSeoMeta({ title: 'Carteira K1 (dev)', robots: 'noindex, nofollow' })

const route = useRoute()
const cenario = computed(() => String(route.query.cenario ?? 'normal') as CenarioVisao)
const visao = computed(() => marcaNaResposta(visaoMock(cenario.value), marcaNoTexto))

let s = 7
const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const BANCOS = ['XP Investimentos', 'XP Investimentos', 'Itaú', 'Nubank']
const ativos: AtivoDaCarteira[] = visaoMock('normal').posicoes.map((p) => {
  const temDia = p.classe !== 'TREASURY'
  const diaPct = temDia ? Math.round((rnd() - 0.45) * 300) / 100 : null
  const preco = p.classe === 'TREASURY' ? 3000 : 20 + rnd() * 80
  const quantidade = Math.max(1, Math.round(p.valor / preco))
  return {
    ticker: p.ticker, nome: p.nome, classe: p.classe, valor: p.valor, quantidade,
    precoMedio: (p.valor / quantidade) * (0.85 + rnd() * 0.3),
    instituicao: BANCOS[Math.floor(rnd() * BANCOS.length)]!,
    diaPct, diaValor: diaPct != null ? (p.valor * diaPct) / (100 + diaPct) : null,
  }
}).sort((a, b) => b.valor - a.valor)
const total = ativos.reduce((x, a) => x + a.valor, 0)
const custo = ativos.reduce((x, a) => x + (a.precoMedio as number) * a.quantidade, 0)
const diaTotal = ativos.reduce((x, a) => x + (a.diaValor ?? 0), 0)
const diaPct = (diaTotal / (total - diaTotal)) * 100
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** uma curva que anda sem saltar e termina em `fim` */
function serie(dias: number, inicio: number, fim: number, ruido: number, semente: number): SeriesPoint[] {
  let x = semente
  const r = () => { x = (x * 16807) % 2147483647; return x / 2147483647 - 0.5 }
  const bruto: number[] = []
  let acc = 0
  for (let i = 0; i <= dias; i++) { acc += r() * ruido; bruto.push(acc) }
  const hoje = new Date()
  return bruto.map((b, i) => {
    const t = i / dias
    const d = new Date(hoje)
    d.setDate(d.getDate() - (dias - i))
    return { t: d.toISOString().slice(0, 10), v: (inicio + (fim - inicio) * t) * (1 + b - bruto[dias]! * t) }
  })
}

const payload = {
  hero: { state: 'patrimonio', patrimonio: brl2(total), hojeTxt: null, hojeDir: 'up', metaLine: null, stats: [
    { label: 'Rendimento em 12 meses', value: '+R$ 42.770 (+7,1%)', tone: 'green' },
    { label: 'Proventos em 12 meses', value: 'R$ 12.940', tone: 'ink' },
  ] },
  agora: {
    priceDate: '2026-12-04', carteiraPct: diaPct, bolsaPct: -0.24,
    diaValor: `${diaTotal < 0 ? '−' : '+'}R$ ${nf2.format(Math.abs(diaTotal))}`, diaPct: `${diaPct < 0 ? '−' : '+'}${nf2.format(Math.abs(diaPct))}%`, diaDir: diaTotal < 0 ? 'down' : 'up',
    alerta: null, patrimonio: brl2(total), ativos: `${ativos.length} ativos`, atualizado: null, provento: false, proventoDoDia: null,
  },
  ativos,
  resultado: { linhas: ativos, ganho: total - custo, ganhoPct: (total / custo - 1) * 100, custo, comCusto: ativos.length, cobertura: 1, sobem: [], caem: [], nSobem: 0, nCaem: 0 },
  posicoesMundo: ativos.map((a) => ({ ticker: a.ticker, classe: a.classe, valor: a.valor, nome: a.nome })),
  proventos12mValor: 12940,
  allocation: [], groups: [], positionsSub: null, raiox: null, income: null, movements: movimentosMock(), heatmap: heatmapMock(),
  chart: { points: serie(365, total / 1.071, total, 0.006, 7), collecting: false, currentLabel: brl2(total), ibov12m: serie(365, 128000, 141200, 0.009, 11), cdiRate: 14.9 },
} as unknown as CarteiraPayload
</script>

<template>
  <K1Carteira :payload="payload" :visao="visao" mock />
</template>
