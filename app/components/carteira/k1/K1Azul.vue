<script setup lang="ts">
// O topo azul da /carteira de quem assina (K1Carteira, 07/12/2026): de borda a
// borda, o patrimônio gigante, "Você pôs R$ X" e o dia ao lado, e a barra por
// classe com os rótulos. Em cima, "Sua carteira" (o H1 da página, como antes)
// com a hora em que os bancos atualizaram, e os botões "Esconder valores" e
// "N pontos de atenção" (abre os avisos do motor).
// Usa os slots do NuAzul: o título na #linha-topo, os botões no #acoes (que
// ficam no celular, na linha de cima ao lado do título, K1Carteira_cel:
// acoes-no-celular), o número no #numero (124px na coluna cheia, 50 no
// celular), o lado no #lado e a barra por classe no slot padrão.
// Os R$ seguem o olho da visita (useValoresVisiveis): abrem escondidos; o %
// nunca se esconde. Tudo sai no HTML do servidor; as entradas são CSS.
import { porcento, reais } from '~/utils/moldura'
import type { FatiaDaClasse } from '~/utils/carteiraTabela'

const props = defineProps<{
  patrimonio: number
  /** quanto custou o que a pessoa tem; null sem preço médio em todos os ativos */
  pos: number | null
  /** o dia: '+R$ 437,17' e '+0,16%' do /portfolio/today; null sem o dia */
  diaValor: string | null
  diaPct: string | null
  diaDir: 'up' | 'down' | 'flat'
  fatias: FatiaDaClasse[]
  /** "hoje, 9h12": quando o banco mais recente atualizou; null sem a visão */
  atualizada: string | null
  /** quantos avisos pedem atenção; null sem a visão (o botão some) */
  atencao: number | null
  /** há avisos de "bom saber" (o botão aparece como "Tudo em ordem") */
  temAvisos: boolean
}>()
const emit = defineEmits<{ (e: 'avisos'): void }>()

const { visiveis, alternar } = useValoresVisiveis()

const valor = computed(() => (visiveis.value ? reais(props.patrimonio).replace('R$ ', '') : '••••'))
const pos = computed(() => (props.pos == null ? null : visiveis.value ? reais(props.pos) : 'R$ ••••'))
const dia = computed(() => {
  if (!props.diaPct) return null
  const v = props.diaValor ? (visiveis.value ? props.diaValor : `${props.diaValor.charAt(0)}R$ ••••`) : null
  return v ? `${v} hoje (${props.diaPct})` : `${props.diaPct} hoje`
})
const tomDoDia = computed(() => (props.diaDir === 'down' ? 'queda' : props.diaDir === 'up' ? 'alta' : 'neutro'))
// com uma fatia estreita os rótulos embaixo de cada pedaço se atropelam: vira legenda, como no celular
const rotulosNaBarra = computed(() => props.fatias.length > 0 && props.fatias.every((f) => f.pct >= 9))
const descricaoDaBarra = computed(() => `Onde está o dinheiro: ${props.fatias.map((f) => `${f.nome} ${porcento(f.pct, 1, false)}`).join(', ')}`)
const rotuloDoBotao = computed(() => {
  const n = props.atencao ?? 0
  if (n === 1) return '1 ponto de atenção'
  if (n > 1) return `${n} pontos de atenção`
  return props.temAvisos ? 'Tudo em ordem' : 'Nada pede atenção'
})
const pct = (n: number) => porcento(n, 1, false)
// o branco de cada pedaço, do mais forte ao mais fraco (o quadro: 1, .66, .42, .24)
const TONS = [1, 0.66, 0.42, 0.24, 0.14, 0.08]
const tom = (i: number) => TONS[i] ?? 0.08
</script>

<template>
  <NuAzul rotulo="O seu patrimônio" :linha="false" acoes-no-celular class="k1a" data-clarity-mask="true">
    <template #linha-topo>
      <!-- o H1 da página é o de sempre ("Sua carteira"); o patrimônio vem logo abaixo -->
      <h1 class="k1a__h1">Sua carteira</h1><span v-if="atualizada" class="k1a__quando"> · <span class="k1a__quando-longo">atualizada </span>{{ atualizada }}</span>
    </template>
    <template #acoes>
      <button type="button" class="naz-botao k1a__olho" :aria-pressed="!visiveis" :aria-label="visiveis ? 'Esconder valores' : 'Mostrar valores'" @click="alternar">
        <MolduraIcone :nome="visiveis ? 'olho' : 'olho-fechado'" /><span class="k1a__olho-txt">{{ visiveis ? 'Esconder valores' : 'Mostrar valores' }}</span>
      </button>
      <button v-if="atencao !== null" type="button" class="naz-botao k1a__atencao" aria-haspopup="dialog" @click="emit('avisos')">
        <span v-if="atencao > 0" class="k1a__ponto" aria-hidden="true" />{{ rotuloDoBotao }}<MolduraIcone nome="seta" :tamanho="16" class="k1a__seta" />
      </button>
    </template>
    <template #numero>
      <NuAzulNumero class="k1a__numero" :class="{ 'k1a__escondido': !visiveis }" moeda="R$" :valor="valor" :maximo="124" :minimo="50" :rotulo="visiveis ? `Patrimônio: ${reais(patrimonio)}` : 'Patrimônio escondido'" />
    </template>
    <template v-if="pos || dia" #lado>
      <span v-if="pos" class="k1a__pos">Você pôs <b>{{ pos }}</b>.</span>
      <span v-if="dia" class="k1a__dia" :class="`k1a__dia--${tomDoDia}`">
        <small v-if="diaDir !== 'flat'" aria-hidden="true">{{ diaDir === 'down' ? '▼' : '▲' }}</small>{{ dia }}
      </span>
    </template>

    <div class="k1a__pe">
      <div v-if="fatias.length" class="k1a__barra" :class="{ 'k1a__barra--legenda': !rotulosNaBarra }" role="img" :aria-label="descricaoDaBarra">
        <div class="k1a__trilho">
          <div v-for="(f, i) in fatias" :key="f.id" class="k1a__fatia" :class="{ 'k1a__fatia--fim': i === fatias.length - 1 && i > 0 }" :style="{ flex: f.pct }">
            <span class="k1a__pedaco" :style="{ animationDelay: `${0.7 + i * 0.09}s`, opacity: tom(i) }" />
            <span v-if="rotulosNaBarra" class="k1a__rotulo nu-t4-in" :style="{ animationDelay: `${1 + i * 0.09}s` }" aria-hidden="true">
              {{ f.nome }} <span>{{ pct(f.pct) }}</span>
            </span>
          </div>
        </div>
        <ul class="k1a__legenda nu-t4-in" style="animation-delay: 1s" aria-hidden="true">
          <li v-for="(f, i) in fatias" :key="f.id">
            <i :style="{ opacity: tom(i) }" /><b><span class="k1a__nome-longo">{{ f.nome }}</span><span class="k1a__nome-curto">{{ f.curto }}</span></b>{{ pct(f.pct) }}
          </li>
        </ul>
      </div>
    </div>
  </NuAzul>
</template>

<style scoped>
/* as medidas do K1Carteira (1440) e do K1Carteira_cel (390); a .k1a é a raiz do NuAzul */
.k1a__pe { padding-bottom: 36px; }
.k1a__h1 { display: inline; margin: 0; font-size: 15px; font-weight: var(--nu-w-medio); color: var(--nu-white); letter-spacing: 0; }
.k1a__atencao { padding: 0 12px 0 16px; }
.k1a__ponto { width: 8px; height: 8px; border-radius: 50%; background: var(--nu-azul-aviso); box-shadow: 0 0 0 3px rgba(217, 151, 58, .25); flex: none; }
.k1a__seta { opacity: .85; }

.k1a :deep(.naz__linha-numero) { justify-content: space-between; flex-wrap: wrap; gap: 16px 40px; margin-top: 30px; }
.k1a :deep(.k1a__numero .nan__moeda) { color: var(--nu-azul-apoio); font-size: .355em; margin-top: .097em; margin-right: .097em; }
.k1a :deep(.k1a__numero .nan__valor) { letter-spacing: -0.045em; }
/* valores escondidos: os pontos na altura do "R$", menores e espaçados */
.k1a :deep(.k1a__escondido .nan__valor) { font-size: .36em; letter-spacing: .12em; margin-top: .2em; }
.k1a :deep(.naz__lado) { display: flex; flex-direction: column; gap: 6px; width: 312px; max-width: 100%; padding-bottom: 4px; font-size: 17px; line-height: 1.35; color: var(--nu-azul-apoio); }
.k1a__pos b { color: var(--nu-white); font-weight: var(--nu-w-medio); white-space: nowrap; }
.k1a__dia { font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.k1a__dia small { font-size: 12px; margin-right: 6px; }
.k1a__dia--alta { color: var(--nu-azul-alta); }
.k1a__dia--queda { color: var(--nu-azul-queda); }
.k1a__dia--neutro { color: var(--nu-azul-apoio); }

.k1a__barra { margin-top: 40px; }
.k1a__trilho { display: flex; gap: 4px; }
.k1a__fatia { min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.k1a__fatia--fim { align-items: flex-end; text-align: right; }
.k1a__pedaco {
  display: block; align-self: stretch; height: 12px; border-radius: 3px; background: var(--nu-white);
  transform-origin: 0 50%; animation: k1a-cresce .9s cubic-bezier(.2, .8, .2, 1) both;
}
.k1a__fatia:first-child .k1a__pedaco { border-radius: 999px 3px 3px 999px; }
.k1a__fatia:last-child .k1a__pedaco { border-radius: 3px 999px 999px 3px; }
.k1a__fatia:only-child .k1a__pedaco { border-radius: 999px; }
.k1a__rotulo { white-space: nowrap; font-size: 13.5px; font-weight: var(--nu-w-medio); color: var(--nu-white); }
.k1a__rotulo span { font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
.k1a__legenda { display: none; margin: 12px 0 0; padding: 0; list-style: none; flex-wrap: wrap; gap: 6px 20px; }
.k1a__barra--legenda .k1a__legenda { display: flex; }
.k1a__legenda li { display: flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 13.5px; color: var(--nu-azul-apoio); }
.k1a__legenda i { width: 8px; height: 8px; border-radius: 3px; background: var(--nu-white); flex: none; }
.k1a__legenda b { color: var(--nu-white); font-weight: var(--nu-w-medio); }
.k1a__nome-curto { display: none; }
/* coluna estreita (computador pequeno, 1024 a ~1300px): os rótulos embaixo de cada pedaço se atropelam; vira legenda */
@container (max-width: 960px) {
  .k1a__rotulo { display: none; }
  .k1a__legenda { display: flex; }
}
@keyframes k1a-cresce { from { transform: scaleX(0); } to { transform: scaleX(1); } }

@media (max-width: 1023px) {
  .k1a__pe { padding-bottom: 22px; }
  .k1a__quando-longo { display: none; }
  .k1a__h1 { font-size: 14px; }
  .k1a__olho.naz-botao { width: 36px; padding: 0; justify-content: center; }
  .k1a__olho-txt, .k1a__seta { display: none; }
  .k1a__ponto { width: 7px; height: 7px; }
  .k1a :deep(.naz__linha-numero) { flex-direction: column; align-items: flex-start; gap: 0; margin-top: 20px; }
  .k1a :deep(.k1a__numero .nan__fila) { line-height: .9; }
  .k1a :deep(.k1a__numero .nan__moeda) { font-size: 20px; margin-top: 5px; margin-right: 6px; }
  .k1a :deep(.naz__lado) { width: auto; flex-direction: column-reverse; gap: 6px; margin-top: 12px; padding: 0; font-size: 14.5px; line-height: 1.4; }
  .k1a__dia small { font-size: 10px; margin-right: 5px; }
  .k1a__barra { margin-top: 22px; }
  .k1a__trilho { gap: 3px; }
  .k1a__pedaco { height: 10px; }
  .k1a__rotulo { display: none; }
  .k1a__legenda { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 12px; margin-top: 10px; }
  .k1a__legenda li { font-size: 12.5px; }
  .k1a__nome-longo { display: none; }
  .k1a__nome-curto { display: inline; }
}
@media (prefers-reduced-motion: reduce) {
  .k1a__pedaco { animation: none; }
}
</style>
