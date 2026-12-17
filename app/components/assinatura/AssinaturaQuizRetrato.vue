<script setup lang="ts">
// O retrato do resultado do quiz (Q1QuizResultado, 07/12/2026): um cartão
// sem interação, com o selo "Ilustração" e uma carteira fictícia, um por resposta do
// "O que você quer ver primeiro?" (proventos, indo bem, risco, tudo somado).
// Decisão do dono: é um retrato, não uma tela. Nada aqui é clicável, nada
// rola, nada abre: sem botão, sem link, sem hover. Os números são de exemplo
// e o selo diz isso antes de qualquer número.
// Ao lado (no celular, embaixo) vem o aviso de exemplo, no jeito de chamar
// que a pessoa escolheu (avisoDoResultado).
import { PROVENTOS_EXEMPLO } from '~/content/home/exemplo'
import { ABAIXO_EQUILIBRADA, RESUMO_EQUILIBRADA } from '~/content/home/resumo'
import type { AvisoDeExemplo, Retrato } from '~/utils/quizAssinatura'
import { nomeCurtoDoBanco } from '~/utils/quizAssinatura'

const props = withDefaults(defineProps<{
  retrato: Retrato
  aviso: AvisoDeExemplo
  conversa?: boolean
  /** os bancos marcados no quiz (slugs): o retrato "tudo somado" divide a carteira entre eles */
  bancos?: string[]
}>(), { bancos: () => [] })

const { meses: MESES, barras: BARRAS } = PROVENTOS_EXEMPLO
const A_RECEBER = [
  { nome: 'Taesa', ticker: 'TAEE11', data: '29/12', valor: 'R$ 348,00', letra: 'T', fundo: 'var(--nu-tile-blue-bg)', tinta: 'var(--nu-blue-deep)' },
  { nome: 'Maxi Renda', ticker: 'MXRF11', data: '15/12', valor: 'R$ 225,00', letra: 'M', fundo: 'var(--nu-tile-mxrf-bg)', tinta: 'var(--nu-tile-mxrf-fg)' },
  { nome: 'CSHG Logística', ticker: 'HGLG11', data: '15/12', valor: 'R$ 188,45', letra: 'H', fundo: 'var(--nu-tile-green-bg)', tinta: 'var(--nu-green-2)' },
]

// indo bem: a carteira e a bolsa, 12 meses (pontos de 0 a 100 no eixo do desenho)
const CARTEIRA = [50, 52, 49, 55, 58, 56, 61, 64, 62, 67, 70, 73]
const BOLSA = [50, 51, 47, 50, 53, 50, 54, 56, 53, 57, 58, 61]
// as duas linhas ocupam a altura do desenho (de 47 a 73 nos pontos)
const linha = (pts: number[]) => pts.map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * 600) / (pts.length - 1)} ${112 - (v - 46) * 3.6}`).join(' ')
const CLASSES_INDO = [
  { nome: 'Ações', d: 'na carteira, em 12 meses', valor: '+18,9%' },
  { nome: 'Fundos imobiliários', d: 'na carteira, em 12 meses', valor: '+7,4%' },
  { nome: 'Renda fixa', d: 'na carteira, em 12 meses', valor: '+11,1%' },
]

// risco: o leque dos 2.000 cenários (p10, p50, p90), parado
const P90 = [60, 66, 73, 80, 88, 96, 104]
const P50 = [60, 63, 66, 69, 72, 76, 79]
const P10 = [60, 58, 57, 56, 56, 57, 58]
const xLeque = (i: number) => (i * 600) / (P50.length - 1)
// o leque ocupa a altura inteira do desenho: hoje embaixo à esquerda, abrindo para a direita
const yLeque = (v: number) => 112 - (v - 54) * 2
const faixa = [
  ...P90.map((v, i) => `${i === 0 ? 'M' : 'L'}${xLeque(i)} ${yLeque(v)}`),
  ...[...P10].reverse().map((v, i) => `L${xLeque(P10.length - 1 - i)} ${yLeque(v)}`),
  'Z',
].join(' ')
const meioDoLeque = P50.map((v, i) => `${i === 0 ? 'M' : 'L'}${xLeque(i)} ${yLeque(v)}`).join(' ')

// tudo somado: as classes e os bancos (os do quiz; sem eles, três de exemplo)
const CLASSES = [
  { nome: 'Ações', parte: 46, cor: 'var(--nu-alloc-stock)' },
  { nome: 'Renda fixa', parte: 27, cor: 'var(--nu-alloc-fixed)' },
  { nome: 'Fundos imobiliários', parte: 22, cor: 'var(--nu-alloc-fii)' },
  { nome: 'Caixa', parte: 5, cor: 'var(--nu-alloc-cash)' },
]
const VALORES_POR_BANCO = ['R$ 98.210,40', 'R$ 41.870,12', 'R$ 23.400,00']
const porBanco = computed(() => {
  const slugs = props.bancos.length ? props.bancos : ['xp', 'itau', 'nubank']
  // um banco só: o patrimônio inteiro nele
  if (slugs.length === 1) return [{ nome: nomeCurtoDoBanco(slugs[0]!), valor: 'R$ 163.480,52' }]
  if (slugs.length === 2) return [{ nome: nomeCurtoDoBanco(slugs[0]!), valor: 'R$ 121.610,40' }, { nome: nomeCurtoDoBanco(slugs[1]!), valor: 'R$ 41.870,12' }]
  return slugs.slice(0, 3).map((s, i) => ({
    nome: i === 2 && slugs.length > 3 ? `Outros ${slugs.length - 2} bancos` : nomeCurtoDoBanco(s),
    valor: VALORES_POR_BANCO[i]!,
  }))
})
const quantosBancos = computed(() => props.bancos.length || porBanco.value.length)

const rotuloDaFigura = computed(() => ({
  proventos: `Carteira fictícia. ${PROVENTOS_EXEMPLO.total} de janeiro a novembro e R$ 761,45 a receber em dezembro.`,
  indo: 'Ilustração com uma carteira fictícia: +14,2% em 12 meses, contra +9,8% da bolsa.',
  risco: 'Ilustração com uma carteira fictícia: os 2.000 cenários dos próximos 5 anos.',
  somado: 'Ilustração com uma carteira fictícia: R$ 163.480,52 somados de todos os bancos.',
}[props.retrato]))
</script>

<template>
  <figure class="aqr" :aria-label="rotuloDaFigura">
    <div class="aqr__selo">
      <span class="aqr__ilustracao">Ilustração</span>
      <span class="aqr__ficticia">Carteira fictícia</span>
    </div>

    <!-- proventos -->
    <template v-if="retrato === 'proventos'">
      <div class="aqr__numero">
        <span class="aqr__numero-col">
          <span class="aqr__rotulo">Proventos de janeiro a novembro</span>
          <span class="aqr__grande">{{ PROVENTOS_EXEMPLO.total }}</span>
        </span>
        <span class="aqr__rotulo aqr__rotulo--pe">Dezembro · R$ 150,62 recebidos</span>
      </div>
      <div class="aqr__barras" aria-hidden="true">
        <span v-for="(h, i) in BARRAS" :key="i" class="aqr__barra-col">
          <span class="aqr__barra" :class="{ 'aqr__barra--agora': i === BARRAS.length - 1 }" :style="{ height: `${h}px`, animationDelay: `${180 + i * 36}ms` }" />
          <span class="aqr__mes">{{ MESES[i] }}</span>
        </span>
      </div>
    </template>

    <!-- indo bem -->
    <template v-else-if="retrato === 'indo'">
      <div class="aqr__numero">
        <span class="aqr__numero-col">
          <span class="aqr__rotulo">A carteira em 12 meses</span>
          <span class="aqr__grande">+14,2%</span>
        </span>
        <span class="aqr__rotulo aqr__rotulo--pe">A bolsa, no mesmo período: +9,8%.</span>
      </div>
      <div class="aqr__grafico" aria-hidden="true">
        <svg viewBox="0 0 600 120" preserveAspectRatio="none" class="aqr__svg">
          <path :d="linha(BOLSA)" class="aqr__linha aqr__linha--bolsa" vector-effect="non-scaling-stroke" />
          <path :d="linha(CARTEIRA)" class="aqr__linha" vector-effect="non-scaling-stroke" />
        </svg>
        <span class="aqr__legenda">
          <span><i class="aqr__ponto" />Sua carteira</span>
          <span><i class="aqr__ponto aqr__ponto--bolsa" />Ibovespa</span>
        </span>
      </div>
    </template>

    <!-- risco -->
    <template v-else-if="retrato === 'risco'">
      <div class="aqr__numero">
        <span class="aqr__numero-col">
          <span class="aqr__rotulo">Em 5 anos, no cenário do meio</span>
          <span class="aqr__grande">{{ RESUMO_EQUILIBRADA[1] }}</span>
        </span>
        <span class="aqr__rotulo aqr__rotulo--pe">Pessimista {{ RESUMO_EQUILIBRADA[2] }} · otimista {{ RESUMO_EQUILIBRADA[0] }}.</span>
      </div>
      <div class="aqr__grafico" aria-hidden="true">
        <svg viewBox="0 0 600 120" preserveAspectRatio="none" class="aqr__svg">
          <path :d="faixa" class="aqr__leque" />
          <path :d="meioDoLeque" class="aqr__linha" vector-effect="non-scaling-stroke" />
        </svg>
        <span class="aqr__legenda">
          <span>hoje</span>
          <span>daqui a 5 anos</span>
        </span>
      </div>
    </template>

    <!-- tudo somado -->
    <template v-else>
      <div class="aqr__numero">
        <span class="aqr__numero-col">
          <span class="aqr__rotulo">Patrimônio somado</span>
          <span class="aqr__grande">R$ 163.480,52</span>
        </span>
        <span class="aqr__rotulo aqr__rotulo--pe">{{ quantosBancos === 1 ? 'Num banco.' : `Em ${quantosBancos} bancos.` }}</span>
      </div>
      <div class="aqr__classes" aria-hidden="true">
        <span class="aqr__pilha">
          <span v-for="c in CLASSES" :key="c.nome" :style="{ width: `${c.parte}%`, background: c.cor }" />
        </span>
        <span class="aqr__legenda aqr__legenda--classes">
          <span v-for="c in CLASSES" :key="c.nome"><i class="aqr__ponto" :style="{ background: c.cor }" />{{ c.nome }} {{ c.parte }}%</span>
        </span>
      </div>
    </template>

    <div class="aqr__fio" />

    <div class="aqr__baixo">
      <div class="aqr__lista-col">
        <template v-if="retrato === 'proventos'">
          <div class="aqr__lista-topo"><span>A receber em dezembro</span><span>R$ 761,45</span></div>
          <ul class="aqr__lista">
            <li v-for="p in A_RECEBER" :key="p.ticker" class="aqr__item">
              <NuAssetLogo class="aqr__logo" :ticker="p.ticker" :letter="p.letra" :tile-bg="p.fundo" :tile-fg="p.tinta" :size="32" :radius="9" />
              <span class="aqr__item-txt"><span class="aqr__item-t">{{ p.nome }}</span><span class="aqr__item-d">{{ p.ticker }} · {{ p.data }}</span></span>
              <span class="aqr__item-v">{{ p.valor }}</span>
            </li>
          </ul>
        </template>
        <template v-else-if="retrato === 'indo'">
          <div class="aqr__lista-topo"><span>Por classe</span><span>12 meses</span></div>
          <ul class="aqr__lista">
            <li v-for="c in CLASSES_INDO" :key="c.nome" class="aqr__item">
              <span class="aqr__item-txt"><span class="aqr__item-t">{{ c.nome }}</span><span class="aqr__item-d">{{ c.d }}</span></span>
              <span class="aqr__item-v aqr__item-v--alta">{{ c.valor }}</span>
            </li>
          </ul>
        </template>
        <template v-else-if="retrato === 'risco'">
          <div class="aqr__lista-topo"><span>Poder de compra em 5 anos</span></div>
          <ul class="aqr__lista">
            <li class="aqr__item">
              <span class="aqr__item-txt"><span class="aqr__item-t">Saldo inicial</span><span class="aqr__item-d">sem novos aportes</span></span>
              <span class="aqr__item-v">R$ 163.480,52</span>
            </li>
            <li class="aqr__item">
              <span class="aqr__item-txt"><span class="aqr__item-t">Abaixo do saldo inicial</span><span class="aqr__item-d">em reais de hoje</span></span>
              <span class="aqr__item-v aqr__item-v--queda">{{ ABAIXO_EQUILIBRADA }} de 2.000</span>
            </li>
          </ul>
        </template>
        <template v-else>
          <div class="aqr__lista-topo"><span>Por banco</span><span>R$ 163.480,52</span></div>
          <ul class="aqr__lista">
            <li v-for="b in porBanco" :key="b.nome" class="aqr__item">
              <span class="aqr__item-txt"><span class="aqr__item-t">{{ b.nome }}</span><span class="aqr__item-d">só leitura, pelo Open Finance</span></span>
              <span class="aqr__item-v">{{ b.valor }}</span>
            </li>
          </ul>
        </template>
      </div>

      <div class="aqr__aviso-col">
        <ConversaAportou v-if="conversa" :assunto="retrato" compacta />
        <div v-else class="aqr__aviso">
          <MarcaIcone class="aqr__aviso-icone" :tamanho="36" />
          <span class="aqr__aviso-txt">
            <span class="aqr__aviso-topo"><strong>{{ aviso.rotulo }}</strong><span>{{ aviso.quando }}</span></span>
            <span class="aqr__aviso-msg">{{ aviso.texto }}</span>
          </span>
        </div>
      </div>
    </div>
  </figure>
</template>

<style scoped>
/* o cartão branco do esboço: 24px de raio, a sombra longa e fria sobre o azul */
.aqr {
  margin: 0; min-width: 0; display: flex; flex-direction: column; gap: 18px;
  padding: 26px 32px; border-radius: 24px; background: var(--nu-white); color: var(--nu-ink);
  box-shadow: var(--nu-shadow-float); font-variant-numeric: tabular-nums;
  pointer-events: none; user-select: none;
}
.aqr__selo { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.aqr__ilustracao { display: inline-flex; align-items: center; height: 26px; padding: 0 11px; border-radius: var(--nu-r-pill); background: var(--nu-ink); color: var(--nu-white); font-size: 13px; font-weight: var(--nu-w-medio); }
.aqr__ficticia { color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); }

.aqr__numero { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
.aqr__numero-col { display: flex; flex-direction: column; gap: 8px; }
.aqr__rotulo { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); }
.aqr__rotulo--pe { padding-bottom: 6px; text-align: right; }
.aqr__grande { font-size: clamp(44px, 5vw, 60px); line-height: 1; font-weight: var(--nu-w-display); letter-spacing: -0.04em; }

.aqr__barras { display: flex; align-items: flex-end; gap: 8px; }
.aqr__barra-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; height: 116px; }
.aqr__barra { width: 100%; border-radius: 6px 6px 2px 2px; background: var(--nu-blue-soft); transform-origin: 50% 100%; animation: aqr-barra var(--nu-dur-lenta) var(--nu-ease-saida) backwards; }
.aqr__barra--agora { background: var(--nu-blue); }
.aqr__mes { color: var(--nu-placeholder); font-size: var(--nu-fs-xs); }
@keyframes aqr-barra { from { transform: scaleY(0); } }

.aqr__grafico { display: flex; flex-direction: column; gap: 8px; }
.aqr__svg { display: block; width: 100%; height: 116px; overflow: visible; }
.aqr__linha { fill: none; stroke: var(--nu-blue); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.aqr__linha--bolsa { stroke: var(--nu-sand); stroke-width: 2; }
.aqr__leque { fill: var(--nu-blue-soft); opacity: .55; }
.aqr__legenda { display: flex; justify-content: space-between; gap: 16px; color: var(--nu-placeholder); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-texto); }
.aqr__legenda > span { display: inline-flex; align-items: center; gap: 6px; }
.aqr__legenda--classes { flex-wrap: wrap; justify-content: flex-start; }
.aqr__ponto { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--nu-blue); }
.aqr__ponto--bolsa { background: var(--nu-sand); }
.aqr__classes { display: flex; flex-direction: column; gap: 12px; padding: 8px 0 4px; }
.aqr__pilha { display: flex; gap: 3px; height: 12px; }
.aqr__pilha > span { display: block; height: 100%; border-radius: var(--nu-r-pill); }

.aqr__fio { height: 1px; background: var(--nu-line-2); }

.aqr__baixo { display: flex; gap: 32px; }
.aqr__lista-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.aqr__lista-topo { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 17px; font-weight: var(--nu-w-medio); }
.aqr__lista { list-style: none; margin: 0; padding: 0; }
.aqr__item { display: flex; align-items: center; gap: 12px; padding: 10px 0; }
.aqr__item + .aqr__item { border-top: 1px solid var(--nu-line-2); }
.aqr__logo { flex: none; }
.aqr__item-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.aqr__item-t { font-size: 15px; font-weight: var(--nu-w-medio); }
.aqr__item-d { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }
.aqr__item-v { font-size: 15px; font-weight: var(--nu-w-medio); white-space: nowrap; }
.aqr__item-v--alta { color: var(--nu-green-text); }
.aqr__item-v--queda { color: var(--nu-red-text); }

.aqr__aviso-col { width: 300px; flex: none; display: flex; flex-direction: column; gap: 10px; }
.aqr__aviso { display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; border-radius: 18px; background: var(--nu-card); box-shadow: inset 0 0 0 1px var(--nu-line-2); }
.aqr__aviso-icone { flex: none; }
.aqr__aviso-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.aqr__aviso-topo { display: flex; justify-content: space-between; gap: 8px; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }
.aqr__aviso-topo strong { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.aqr__aviso-msg { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.4; }

@media (max-width: 1150px) {
  .aqr__baixo { flex-direction: column; gap: 16px; }
  .aqr__aviso-col { width: auto; }
}
@media (max-width: 640px) {
  .aqr { padding: 22px 20px 16px; gap: 16px; }
  .aqr__ficticia { font-size: 13.5px; }
  .aqr__numero { flex-direction: column; align-items: flex-start; gap: 6px; }
  .aqr__rotulo { font-size: var(--nu-fs-sm); }
  .aqr__rotulo--pe { padding: 0; text-align: left; }
  .aqr__grande { font-size: 44px; }
  .aqr__barras { gap: 4px; }
  .aqr__mes { font-size: 10px; }
  .aqr__lista-topo { font-size: var(--nu-fs-md); }
}
@media (prefers-reduced-motion: no-preference) {
  .aqr__svg, .aqr__pilha { animation: aqr-revelar .72s .2s var(--nu-ease-saida) backwards; }
  .aqr__item { animation: aqr-item .36s .2s var(--nu-ease-saida) backwards; }
  .aqr__item:nth-child(2) { animation-delay: .28s; }
  .aqr__item:nth-child(n+3) { animation-delay: .36s; }
}
@keyframes aqr-revelar { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes aqr-item { from { opacity: 0; transform: translateY(6px); } }
@media (prefers-reduced-motion: reduce) { .aqr__barra { animation: none; } }
</style>
