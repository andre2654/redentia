<script setup lang="ts">
// O topo da tese (11/11/2026, docs/aportou/tese.md): "Qual é a ideia e como
// ela vai?". Creme, em duas colunas no computador, como o topo do /asset:
//  - à esquerda o eyebrow com o corte (o link de volta para /teses e o tema),
//    o H1 (o mesmo texto de antes), a frase da tese como lead, a linha de
//    selos de raio 8 (convicção em azul, retorno em verde ou vermelho pelo
//    sinal, ativos em carvão, a última revalidação em contorno) e as ações;
//  - à direita o cartão carvão com a faixa da marca, "A TESE DESDE <mês/ano>",
//    com o número grande da tese, o do Ibovespa ao lado e o gráfico de
//    desempenho que a tela já tinha (mesma série, mesmos números).
// A imagem de capa saiu do topo (fica nos cartões da /teses). Tudo o que era
// dito na seção "A tese em números" continua aqui: os dois retornos na
// legenda, convicção e ativos nos selos, lançamento e fontes no pé do cartão.
// Robustez (11/11/2026): o texto entra em cascata (eyebrow, título, lead,
// selos, ações, 60ms cada) e o cartão logo depois, em --nu-dur-entrada
// --nu-ease-saida; uma ação principal na dobra (o "Acompanhar", NuBotaoSeta)
// e a da IA ao lado como o link da base (NuLinkSeta, com o corte), não um
// segundo botão cheio; o número grande vai no peso de exibição; contagem
// zerada (a tese quase vazia da API: "0 ativos", "Fontes acumuladas 0") não
// vira selo nem linha.
import type { TeseHeroVM, TeseNumbersVM } from '~/types/tese'

const props = defineProps<{
  hero: TeseHeroVM
  numbers: TeseNumbersVM | null
  slug: string
  /** 'set 2025' — o mês do lançamento */
  launchLabel: string | null
  following: boolean
  pending: boolean
  /** a última revisão do diário: a data sempre; o título só para quem entrou (o diário do visitante é trancado) */
  ultimo?: { data: string; titulo: string | null } | null
  /** as duas perguntas prontas (n_f_FTeses): vão para a conversa com a tese anexada */
  perguntas?: string[]
}>()
const emit = defineEmits<{ acompanhar: []; perguntar: [pergunta?: string] }>()

const titulo = computed(() => `${props.hero.titlePre}${props.hero.titleHi}${props.hero.titlePost}`)
// 'set 2025' → 'set/2025' (o selo e a aba da faixa)
const desde = computed(() => props.launchLabel?.trim().replace(/\s+/, '/') ?? '')

// os selos dizem o mesmo que os badges de antes, na voz da Aportou
const seloConviccao = computed(() => props.hero.convBadge?.replace('/100', ' de 100') ?? null)
const seloRetorno = computed(() => {
  const s = props.hero.sinceBadge
  if (!s) return null
  return { texto: desde.value ? s.replace('desde o lançamento', `desde ${desde.value}`) : s, queda: /^[-−]/.test(s.trim()) }
})

// as linhas de "A tese em números": as duas primeiras viram a legenda do
// gráfico; convicção e ativos já estão nos selos; o resto vai ao pé do cartão
const linha = (rotulo: string) => props.numbers?.stats.find((r) => r.l === rotulo) ?? null
const daTese = computed(() => linha('Desde o lançamento'))
const doIbov = computed(() => linha('IBOV no período'))
// contagem zerada não vira linha no pé (a tese quase vazia da API: "Fontes acumuladas 0")
const pe = computed(() => (props.numbers?.stats ?? []).filter((r) => !['Desde o lançamento', 'IBOV no período', 'Convicção', 'Ativos'].includes(r.l) && r.v.trim() !== '0'))
// "0 ativos" não vira selo (a lista logo abaixo diz quantos são)
const seloAtivos = computed(() => (/^0\s/.test(props.hero.ativosBadge?.trim() ?? '') ? null : props.hero.ativosBadge || null))
const queda = computed(() => /^[-−]/.test(daTese.value?.v ?? ''))
const rotuloFaixa = computed(() => (desde.value ? `A tese desde ${desde.value}` : 'A tese desde o lançamento'))
</script>

<template>
  <section
    v-contexto-chat="{ id: `tese:${slug}`, tipo: 'tese', rotulo: rotuloCurto(`Tese · ${titulo}`.replace(/\s+/g, ' ')) }"
    class="tto" :class="{ 'tto--so': !numbers }" aria-labelledby="tto-h1"
  >
    <div class="tto__grade">
      <div class="tto__texto">
        <p class="tto__eyebrow">
          <span><NuxtLink to="/teses" class="tto__volta">Teses</NuxtLink><span aria-hidden="true"> · </span>{{ hero.cat }}</span>
        </p>
        <h1 id="tto-h1" class="tto__h1">{{ hero.titlePre }}<span v-if="hero.titleHi" class="tto__hi">{{ hero.titleHi }}</span>{{ hero.titlePost }}</h1>
        <p class="tto__lead">{{ hero.subtitle }}</p>
        <div class="tto__selos">
          <NuSelo v-if="seloConviccao" tom="azul">{{ seloConviccao }}</NuSelo>
          <NuSelo v-if="seloRetorno" :tom="seloRetorno.queda ? 'vermelho' : 'verde'">{{ seloRetorno.texto }}</NuSelo>
          <NuSelo v-if="seloAtivos" tom="carvao">{{ seloAtivos }}</NuSelo>
          <NuSelo v-if="hero.revalBadge" tom="contorno">{{ hero.revalBadge }}</NuSelo>
        </div>
        <!-- o que mudou (n_f_FTeses: "a tese abre com o que mudou na última revisão"): leva ao diário -->
        <a v-if="ultimo" href="#mudou" class="tto__mudou">
          <span class="tto__mudou-ponto" aria-hidden="true" />
          <span class="tto__mudou-t"><b>O que mudou</b> · {{ ultimo.data }}<template v-if="ultimo.titulo">: {{ ultimo.titulo }}</template></span>
          <svg class="tto__mudou-seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
        </a>
        <div class="tto__acoes">
          <!-- seguir é ação forte que não é compra: o carvão (identidade-nova §1) -->
          <NuBotaoSeta
            :variante="following ? 'contorno' : 'carvao'" tamanho="m" :aria-pressed="following" :aria-busy="pending || undefined"
            @click="emit('acompanhar')"
          >{{ following ? 'Acompanhando' : 'Acompanhar esta tese' }}</NuBotaoSeta>
        </div>
        <!-- as duas perguntas prontas: a pílula branca da conversa (NuConversa) -->
        <div class="tto__perguntas">
          <button type="button" class="tto__ia" @click="emit('perguntar')">Perguntar à IA</button>
          <button v-for="q in perguntas ?? []" :key="q" type="button" class="tto__pergunta" @click="emit('perguntar', q)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /></svg>
            {{ q }}
          </button>
        </div>
      </div>

      <div v-if="numbers" class="tto__palco">
        <NuFaixaMarca :rotulo="rotuloFaixa" :altura="56" class="tto__cartao">
          <p class="tto__legenda">
            <span v-if="daTese" class="tto__leg tto__leg--1">
              <b :class="queda ? 'tto__leg--down' : 'tto__leg--up'">{{ daTese.v }}</b>
              <span class="tto__leg-r"><i class="tto__traco" aria-hidden="true" />Tese</span>
            </span>
            <span v-if="doIbov" class="tto__leg">
              <b>{{ doIbov.v }}</b>
              <span class="tto__leg-r"><i class="tto__traco tto__traco--ibov" aria-hidden="true" />IBOV</span>
            </span>
          </p>
          <div class="tto__grafico">
            <NuPerformanceChart
              :series="numbers.chart.series"
              :benchmark="numbers.chart.benchmark"
              :labels="numbers.chart.labels"
              :pill-value="numbers.chart.pillValue"
              benchmark-name="IBOV"
              pill-label="Tese hoje"
            />
          </div>
          <dl v-if="pe.length" class="tto__pe">
            <div v-for="r in pe" :key="r.l" class="tto__pe-i"><dt>{{ r.l }}</dt><dd>{{ r.v }}</dd></div>
          </dl>
        </NuFaixaMarca>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tto {
  padding: clamp(32px, 4vw, 56px) var(--nu-coluna) clamp(40px, 4.4vw, 64px);
  background: var(--nu-page); color: var(--nu-ink);
}
.tto__grade { display: grid; grid-template-columns: minmax(0, 1fr); row-gap: 40px; }
/* a entrada: o texto em cascata (60ms por peça) e o cartão logo depois */
.tto__texto { min-width: 0; }
.tto__texto > * { animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) both; }
.tto__texto > :nth-child(2) { animation-delay: 60ms; }
.tto__texto > :nth-child(3) { animation-delay: 120ms; }
.tto__texto > :nth-child(4) { animation-delay: 180ms; }
.tto__texto > :nth-child(5) { animation-delay: 240ms; }

.tto__eyebrow { margin: 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-medio); }
.tto__volta {
  /* a área de toque tem 44px sem mexer na linha do eyebrow */
  display: inline-block; padding: 14px 0; margin: -14px 0;
  color: inherit; text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1.5px;
  text-decoration-color: var(--nu-line);
  transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.tto__volta:hover { color: var(--nu-blue-text); text-decoration-color: currentColor; }
.tto__volta:active { opacity: .72; }
.tto__h1 {
  margin: 16px 0 0; font-size: clamp(38px, 4.6vw, 56px); font-weight: var(--nu-w-display);
  letter-spacing: -0.04em; line-height: 1.02; text-wrap: balance;
}
.tto__hi { color: var(--nu-blue-text); }
.tto__lead {
  margin: 16px 0 0; max-width: 40ch; color: var(--nu-gray);
  font-size: 17px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.45; text-wrap: pretty;
}
.tto__selos { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 24px; }
/* o que mudou: uma linha no painel creme, com o ponto cobalto da linha do tempo */
.tto__mudou {
  display: flex; align-items: center; gap: 12px; max-width: 560px; margin-top: 24px; padding: 14px 16px; min-height: 48px;
  border-radius: var(--nu-r-cartao-p); background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink);
  font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45;
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.tto__mudou:hover { color: var(--nu-ink); }
.tto__mudou:hover .tto__mudou-seta { transform: translateY(2px); color: var(--nu-blue-text); }
.tto__mudou:active { transform: scale(.99); }
.tto__mudou b { font-weight: var(--nu-w-medio); }
.tto__mudou-t { flex: 1; min-width: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tto__mudou-ponto { flex: none; width: 12px; height: 12px; border-radius: 50%; background: var(--nu-blue); box-shadow: 0 0 0 4px var(--nu-blue-on-blue-2); }
.tto__mudou-seta { flex: none; color: var(--nu-gray); transition: transform var(--nu-dur-media) var(--nu-ease-saida), color var(--nu-dur-media) var(--nu-ease-cor); }
.tto__acoes { display: flex; align-items: center; gap: 12px 28px; flex-wrap: wrap; margin-top: 24px; }
/* as perguntas prontas: "Perguntar à IA" abre a conversa vazia; as pílulas já mandam a pergunta */
.tto__perguntas { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
.tto__ia {
  display: inline-flex; align-items: center; min-height: 40px; padding: 0 4px; border: 0; background: none; cursor: pointer;
  color: var(--nu-gray); font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); white-space: nowrap;
  text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1.5px; text-decoration-color: var(--nu-botao-contorno);
}
.tto__ia:hover { color: var(--nu-ink); }
.tto__pergunta {
  display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 16px; border: 0; border-radius: var(--nu-r-pill);
  background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno); color: var(--nu-ink); cursor: pointer;
  font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); text-align: left; line-height: 1.3;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.tto__pergunta svg { flex: none; color: var(--nu-blue); }
.tto__pergunta:hover { background: var(--nu-painel); }
.tto__pergunta:active { transform: scale(.98); }
.tto__pergunta:focus-visible, .tto__ia:focus-visible, .tto__mudou:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

/* o cartão do gráfico: carvão, com a faixa da marca */
.tto__palco { min-width: 0; animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) 120ms both; }
.tto__cartao { --pad: clamp(18px, 2.2vw, 30px); padding-bottom: clamp(16px, 2vw, 24px); overflow: hidden; border-radius: var(--nu-r-cartao-g); }
.tto__legenda { display: flex; align-items: baseline; gap: 8px 32px; flex-wrap: wrap; margin: clamp(18px, 2vw, 24px) var(--pad) 0; }
.tto__leg { display: inline-flex; align-items: baseline; gap: 10px; }
.tto__leg b { color: var(--nu-white); font-size: clamp(20px, 2vw, 26px); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); font-variant-numeric: tabular-nums; }
/* o número grande: peso de exibição (o tamanho faz a hierarquia) */
.tto__leg--1 b { font-size: clamp(38px, 4.4vw, 58px); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1; }
.tto__leg b.tto__leg--up { color: var(--nu-green-soft); }
.tto__leg b.tto__leg--down { color: var(--nu-red-soft); }
.tto__leg-r { display: inline-flex; align-items: center; gap: 7px; color: var(--nu-on-dark-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.tto__traco { width: 16px; height: 3px; border-radius: 2px; background: var(--nu-blue-on-dark); }
.tto__traco--ibov { height: 0; border-radius: 0; background: none; border-top: 2px dashed var(--nu-on-dark-2); }
.tto__grafico { position: relative; height: clamp(220px, 23vw, 320px); margin-top: 14px; }
.tto__pe {
  display: flex; flex-wrap: wrap; gap: 4px 28px; margin: 16px var(--pad) 0; padding-top: 14px;
  border-top: 1px solid var(--nu-dark-line);
}
.tto__pe-i { display: inline-flex; align-items: baseline; gap: 8px; }
.tto__pe dt { color: var(--nu-on-dark-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); }
.tto__pe dd { margin: 0; color: var(--nu-white); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }

/* duas colunas: a ideia à esquerda, o cartão do gráfico à direita */
@media (min-width: 1080px) {
  .tto__grade { grid-template-columns: minmax(0, .86fr) minmax(0, 1.14fr); column-gap: clamp(36px, 4.4vw, 72px); align-items: center; }
  .tto__grafico { height: clamp(260px, 24vw, 340px); }
  /* sem série de desempenho o topo é uma coluna só, larga */
  .tto--so .tto__grade { grid-template-columns: minmax(0, 1fr); }
  .tto--so .tto__h1 { max-width: 16ch; }
  .tto--so .tto__lead { max-width: 52ch; }
}
@media (max-width: 480px) {
  .tto__acoes { flex-direction: column; align-items: stretch; gap: 16px; }
  .tto__acoes :deep(.nbs) { display: flex; width: 100%; }
  .tto__pergunta { min-height: 44px; }
}
@media (prefers-reduced-motion: reduce) {
  .tto__texto > *, .tto__palco { animation: none; }
  .tto__volta, .tto__mudou, .tto__mudou-seta, .tto__pergunta { transition: none; }
}
</style>
