<script setup lang="ts">
// O topo azul do Início (ZHomeLogada e ZHomeVisitante, 07/12/2026), com a caixa
// de conversa encaixada embaixo. Três jeitos, pelo perfil da moldura:
//  - visitante: "Hoje a bolsa caiu −0,24%", o Ibovespa em pontos, a pergunta
//    "Quanto pagar por uma ação?" com "Calcular o preço teto" (a calculadora
//    traz 58% dos cliques do Google, n_num_home) e a linha do Ibovespa minuto a
//    minuto (useBolsaDoDia, a mesma da bolsa do dia). Entrar e "Criar conta
//    grátis" (branco) no alto;
//  - conta sem assinatura: o mesmo topo do visitante, sem carteira nenhuma (veto
//    do dono), e o botão branco vira o convite do teste, que abre o quiz ali
//    mesmo (useQuizAssinatura), sem preço;
//  - quem assina e tem carteira: "Oi, André. Hoje a sua carteira subiu", o R$
//    do dia (com o olho), a comparação com a bolsa no MESMO dia de preço e, no
//    alto, "Esconder valores" e "N pontos de atenção" (os avisos do motor da
//    carteira, useAvisoDaCarteira, a mesma lista do cartão "Pede a sua
//    atenção"). SEM a linha do dia: a API não tem série intradiária da
//    carteira, e a do Ibovespa embaixo do R$ da carteira faria a pessoa ler a
//    bolsa como se fosse o dinheiro dela;
//  - entrou e a assinatura não chegou: esqueleto no lugar do número.
// O H1 da página não mora aqui (o número é um <p>): ele está no bloco "O que é a
// Aportou" (HomeSobre), em texto, com a marca.
import type { CarteiraResumoVM } from '~/types/carteira'
import { linhaDoIbov, porcento, pontosDoIndice, reais } from '~/utils/moldura'
import { sugestoesDaCarteira } from '~/utils/inicio'
import { spISODate } from '~/utils/format'

const props = defineProps<{
  resumo: CarteiraResumoVM | null
  /** quantos pontos de atenção o motor da carteira achou hoje (null: sem resposta ainda) */
  pontos: number | null
}>()

const { perfil } = useMoldura()
const { firstName } = useAuthState()
const { visiveis, alternar } = useValoresVisiveis()
const { origem } = useConvites()
const quiz = useQuizAssinatura()
const { bolsa } = await useBolsaDoDia()

/** quem assina e tem carteira vê o dia dela; o resto vê a bolsa */
const daCarteira = computed(() => perfil.value === 'assinante' && props.resumo?.state === 'patrimonio' && props.resumo.dia?.diaValor != null)
const daBolsa = computed(() => perfil.value !== 'carregando' && !daCarteira.value)

const ibov = computed(() => bolsa.value?.ibov ?? null)
const linha = computed(() => linhaDoIbov(bolsa.value?.intradia))
const verbo = computed(() => (ibov.value && ibov.value.pct < 0 ? 'caiu' : 'subiu'))
const numeroDaBolsa = computed(() => (ibov.value ? porcento(ibov.value.pct) : null))

const dia = computed(() => props.resumo?.dia ?? null)
const ganho = computed(() => dia.value?.diaValor ?? null)
const verboDaCarteira = computed(() => (ganho.value !== null && ganho.value < 0 ? 'caiu' : 'subiu'))
const patrimonio = computed(() => props.resumo?.patrimonio ?? null)

function abrirOTeste() {
  quiz.abrir(origem('inicio-topo'))
}

// a caixa de conversa: quem assina pergunta da carteira (os papéis dela); o
// visitante, do mercado (a pergunta que mais leva ao quiz pelo chat, n_num_home)
const conversa = computed(() => {
  if (daCarteira.value) {
    const s = sugestoesDaCarteira(props.resumo?.resultado?.linhas, spISODate())
    return { exemplos: s.exemplos, sugestoes: s.sugestoes }
  }
  return {
    exemplos: ['Quanto pagar pela Petrobras', 'Quais ações pagam mais proventos?'],
    sugestoes: [
      { texto: 'Qual o preço teto da Vale?', ticker: 'VALE3' },
      { texto: 'Quais ações pagam mais proventos?', icone: 'calendario' as const },
      { texto: 'Quanto rende R$ 1.000 por mês?', icone: 'calculadoras' as const },
      { texto: `Por que a bolsa ${verbo.value} hoje?`, icone: 'mercado' as const },
    ],
  }
})
</script>

<template>
  <NuAzul :rotulo="daCarteira ? 'O seu dia' : 'A bolsa hoje'">
    <template #acoes>
      <template v-if="perfil === 'visitante'">
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <template v-else-if="daCarteira">
        <button type="button" class="naz-botao" :aria-pressed="!visiveis" @click="alternar">
          <MolduraIcone :nome="visiveis ? 'olho' : 'olho-fechado'" />{{ visiveis ? 'Esconder valores' : 'Mostrar valores' }}
        </button>
        <NuxtLink v-if="pontos" to="/carteira" class="naz-botao haz__pontos-botao">
          <i class="haz__ponto" aria-hidden="true" />{{ pontos }} {{ pontos === 1 ? 'ponto de atenção' : 'pontos de atenção' }}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
        </NuxtLink>
      </template>
      <button v-else-if="perfil === 'conta'" type="button" class="naz-botao naz-botao--branco" aria-haspopup="dialog" @click="abrirOTeste">
        Conectar meus bancos
      </button>
      <NuxtLink v-else-if="perfil === 'assinante'" to="/carteira" class="naz-botao naz-botao--branco">Conectar meus bancos</NuxtLink>
    </template>

    <template v-if="daCarteira" #chamada>
      <span class="haz__ola">Oi{{ firstName ? `, ${firstName}` : '' }}.<span class="haz__quebra">{{ ' ' }}</span>Hoje a sua carteira {{ verboDaCarteira }}</span>
      <!-- no celular não há lateral: o patrimônio sobe para o canto do azul (ZHomeLogada_cel) -->
      <NuxtLink v-if="patrimonio" to="/carteira" class="haz__patrimonio" data-clarity-mask="true">
        <small>Patrimônio</small>{{ visiveis ? patrimonio : 'R$ ••••' }}
      </NuxtLink>
    </template>
    <template v-else-if="daBolsa && ibov" #chamada>Hoje a bolsa {{ verbo }}</template>

    <template #numero>
      <NuAzulNumero
        v-if="daCarteira && ganho !== null"
        :sinal="ganho >= 0 ? '+' : '−'" :tom="ganho >= 0 ? 'alta' : 'queda'" moeda="R$"
        :valor="visiveis ? reais(Math.abs(ganho)).replace('R$ ', '') : '••••'"
        :rotulo="visiveis ? `A carteira ${verboDaCarteira} ${reais(Math.abs(ganho))} hoje` : 'O resultado do dia está escondido'"
        :class="{ 'haz__escondido': !visiveis }"
        data-clarity-mask="true"
      />
      <NuAzulNumero
        v-else-if="daBolsa && numeroDaBolsa"
        :seta="ibov!.pct < 0 ? '▼' : '▲'" :tom="ibov!.pct < 0 ? 'queda' : 'alta'" :valor="numeroDaBolsa"
        :rotulo="`Hoje a bolsa ${verbo} ${porcento(ibov!.pct, 2, false)}`"
      />
      <span v-else class="haz__esq" aria-hidden="true">
        <NuSkeleton tone="navy" width="min(520px, 70vw)" height="clamp(60px, 9vw, 130px)" radius="card" />
      </span>
    </template>

    <template #lado>
      <div v-if="daCarteira && dia" class="haz__lado haz__lado--linha">
        <span v-if="dia.carteiraPct !== null" class="haz__pct" :class="dia.carteiraPct < 0 ? 'haz__pct--queda' : 'haz__pct--alta'">
          <small>{{ dia.carteiraPct < 0 ? '▼' : '▲' }}</small>{{ porcento(dia.carteiraPct) }}
        </span>
        <span v-if="dia.bolsaPct !== null" class="haz__apoio">· a bolsa {{ dia.bolsaPct < 0 ? 'caiu' : 'subiu' }} {{ porcento(dia.bolsaPct, 2, false) }}</span>
      </div>
      <div v-else-if="daBolsa && ibov" class="haz__lado">
        <span class="haz__pontos">Ibovespa em {{ pontosDoIndice(ibov.pontos) }}.</span>
        <span class="haz__apoio">Quanto pagar por uma ação?</span>
        <NuxtLink to="/calculadora/preco-teto" class="haz__chamada">
          Calcular o preço teto
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </NuxtLink>
      </div>
    </template>

    <template v-if="daBolsa && linha" #linha>
      <NuAzulLinha
        :serie="linha.serie" :referencia="linha.referencia" :progresso="linha.progresso" inicio="10h" :fim="linha.fim"
        :ao-vivo="linha.fim === 'Agora'" :rotulo="`O Ibovespa ao longo do pregão: ${verbo} ${numeroDaBolsa ?? ''}`"
      />
    </template>
  </NuAzul>
  <div class="haz__conversa">
    <NuConversa encaixada :exemplos="conversa.exemplos" :sugestoes="conversa.sugestoes" />
  </div>
</template>

<style scoped>
.haz__esq { display: block; }
/* valores escondidos: os pontos na altura do "R$", menores e espaçados (do tamanho do número, eles caíam no pé da linha) */
.haz__escondido :deep(.nan__valor) { font-size: .36em; letter-spacing: .12em; margin-top: .2em; }
.haz__lado { display: flex; flex-direction: column; gap: 10px; padding-bottom: 0; }
.haz__lado--linha { flex-direction: row; align-items: baseline; gap: 10px; white-space: nowrap; }
.haz__pct { display: flex; align-items: center; gap: 8px; font-size: 28px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; }
.haz__pct small { font-size: 17px; }
.haz__pct--alta { color: var(--nu-azul-alta); }
.haz__pct--queda { color: var(--nu-azul-queda); }
.haz__pontos { font-size: 24px; font-weight: var(--nu-w-texto); color: var(--nu-white); letter-spacing: -0.015em; }
.haz__apoio { font-size: 19px; color: var(--nu-azul-apoio); line-height: 1.35; }
.haz__chamada {
  align-self: flex-start; margin-top: 6px; height: 46px; padding: 0 20px 0 22px; border-radius: var(--nu-r-pill);
  background: var(--nu-white); color: var(--nu-ink); font-size: 15.5px; font-weight: var(--nu-w-medio);
  display: inline-flex; align-items: center; gap: 10px; box-shadow: var(--nu-azul-sombra-chamada);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.haz__chamada:hover { background: var(--nu-blue-on-blue); color: var(--nu-ink); }
.haz__chamada:hover svg { transform: translateX(2px); }
.haz__chamada svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.haz__chamada:active { transform: scale(.98); }
.haz__chamada:focus-visible { outline: 3px solid var(--nu-white); outline-offset: 2px; }
.haz__conversa { padding: 0 var(--nu-coluna); }

/* o botão dos pontos de atenção: o ponto âmbar e a divisa, como no quadro */
.haz__pontos-botao { padding-right: 12px; }
.haz__ponto { width: 8px; height: 8px; border-radius: var(--nu-r-pill); background: var(--nu-azul-aviso); flex: none; }
.haz__pontos-botao svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.haz__pontos-botao:hover svg { transform: translateX(2px); }

/* a saudação: uma linha no computador; no celular, duas, com o patrimônio no canto */
.haz__ola { display: inline; }
.haz__quebra { display: inline; }
.haz__patrimonio { display: none; }

@media (max-width: 1023px) {
  .haz__pontos { font-size: 17px; }
  .haz__apoio { font-size: 15px; }
  .haz__pct { font-size: 15px; }
  .haz__pct small { font-size: 11px; }
  .haz__chamada { height: 44px; font-size: 15px; }
  .haz__ola { display: inline-block; max-width: 60%; color: var(--nu-white); font-weight: var(--nu-w-medio); }
  .haz__quebra { display: block; }
  .haz__patrimonio {
    float: right; display: inline-flex; flex-direction: column; align-items: flex-end; gap: 1px; margin-top: -4px;
    padding: 6px 10px; border-radius: 12px; border: 1px solid var(--nu-azul-botao-fio); background: var(--nu-azul-botao);
    color: var(--nu-white); font-size: 13px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; white-space: nowrap;
    transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
  }
  .haz__patrimonio small { font-size: 11px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
  .haz__patrimonio:hover { background: var(--nu-azul-botao-hover); }
  .haz__patrimonio:focus-visible { outline: 3px solid var(--nu-white); outline-offset: 2px; }
}
</style>
