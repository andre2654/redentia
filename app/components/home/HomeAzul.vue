<script setup lang="ts">
// O topo azul MÍNIMO do Início na moldura nova (07/12/2026): só para a moldura
// ter onde ser vista. O Início completo (os cartões de baixo, a linha do dia da
// carteira, a home do visitante inteira) é de outra etapa; este componente sai
// quando ela chegar. O H1 da página continua onde estava (HomeHeroVisitante,
// HomeAgoraFrase): o número aqui é um <p>.
//  - visitante e conta sem assinatura: "Hoje a bolsa caiu −0,24%", o Ibovespa
//    em pontos, a chamada do preço teto e a linha do Ibovespa minuto a minuto
//    (a bolsa do dia, useBolsaDoDia, a mesma da HomeBolsa);
//  - quem assina: "Oi, André. Hoje a sua carteira subiu" e o R$ do dia (do
//    resumo da carteira), com o olho; sem a linha da carteira (ainda não há
//    série do dia da carteira: anotado no contrato);
//  - entrou e a assinatura não chegou: esqueleto no lugar do número.
// Depois do azul, a caixa de conversa encaixada na borda de baixo.
import type { CarteiraResumoVM } from '~/types/carteira'
import { linhaDoIbov, porcento, pontosDoIndice, reais } from '~/utils/moldura'

const props = defineProps<{ resumo: CarteiraResumoVM | null }>()

const { perfil } = useMoldura()
const { firstName } = useAuthState()
const { visiveis, alternar } = useValoresVisiveis()
const { bolsa } = await useBolsaDoDia()

const ibov = computed(() => bolsa.value?.ibov ?? null)
const linha = computed(() => linhaDoIbov(bolsa.value?.intradia))
const verbo = computed(() => (ibov.value && ibov.value.pct < 0 ? 'caiu' : 'subiu'))
const numeroDaBolsa = computed(() => (ibov.value ? porcento(ibov.value.pct) : null))

const dia = computed(() => props.resumo?.dia ?? null)
const ganho = computed(() => dia.value?.diaValor ?? null)
const verboDaCarteira = computed(() => (ganho.value !== null && ganho.value < 0 ? 'caiu' : 'subiu'))
</script>

<template>
  <NuAzul :rotulo="perfil === 'assinante' ? 'O seu dia' : 'A bolsa hoje'">
    <template #acoes>
      <template v-if="perfil === 'visitante'">
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <button v-else-if="perfil === 'assinante'" type="button" class="naz-botao" :aria-pressed="!visiveis" @click="alternar">
        <MolduraIcone :nome="visiveis ? 'olho' : 'olho-fechado'" />{{ visiveis ? 'Esconder valores' : 'Mostrar valores' }}
      </button>
      <NuxtLink v-else-if="perfil === 'conta'" to="/carteira" class="naz-botao naz-botao--branco">Conectar meus bancos</NuxtLink>
    </template>

    <template v-if="perfil === 'assinante' && ganho !== null" #chamada>
      Oi{{ firstName ? `, ${firstName}` : '' }}. Hoje a sua carteira {{ verboDaCarteira }}
    </template>
    <template v-else-if="perfil !== 'carregando' && ibov" #chamada>Hoje a bolsa {{ verbo }}</template>

    <template #numero>
      <NuAzulNumero
        v-if="perfil === 'assinante' && ganho !== null"
        :sinal="ganho >= 0 ? '+' : '−'" :tom="ganho >= 0 ? 'alta' : 'queda'" moeda="R$"
        :valor="visiveis ? reais(Math.abs(ganho)).replace('R$ ', '') : '••••'"
        :rotulo="visiveis ? `A carteira ${verboDaCarteira} ${reais(Math.abs(ganho))} hoje` : 'O resultado do dia está escondido'"
      />
      <NuAzulNumero
        v-else-if="perfil !== 'carregando' && perfil !== 'assinante' && numeroDaBolsa"
        :seta="ibov!.pct < 0 ? '▼' : '▲'" :tom="ibov!.pct < 0 ? 'queda' : 'alta'" :valor="numeroDaBolsa"
        :rotulo="`Hoje a bolsa ${verbo} ${porcento(ibov!.pct, 2, false)}`"
      />
      <span v-else class="haz__esq" aria-hidden="true">
        <NuSkeleton tone="navy" width="min(520px, 70vw)" height="clamp(60px, 9vw, 130px)" radius="card" />
      </span>
    </template>

    <template #lado>
      <div v-if="perfil === 'assinante' && dia" class="haz__lado haz__lado--linha">
        <span v-if="dia.carteiraPct !== null" class="haz__pct" :class="dia.carteiraPct < 0 ? 'haz__pct--queda' : 'haz__pct--alta'">
          <small>{{ dia.carteiraPct < 0 ? '▼' : '▲' }}</small>{{ porcento(dia.carteiraPct) }}
        </span>
        <span v-if="dia.bolsaPct !== null" class="haz__apoio">· a bolsa {{ dia.bolsaPct < 0 ? 'caiu' : 'subiu' }} {{ porcento(dia.bolsaPct, 2, false) }}</span>
      </div>
      <div v-else-if="perfil !== 'carregando' && perfil !== 'assinante' && ibov" class="haz__lado">
        <span class="haz__pontos">Ibovespa em {{ pontosDoIndice(ibov.pontos) }}.</span>
        <span class="haz__apoio">Quanto pagar por uma ação?</span>
        <NuxtLink to="/calculadora/preco-teto" class="haz__chamada">
          Calcular o preço teto
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </NuxtLink>
      </div>
    </template>

    <template v-if="perfil !== 'assinante' && perfil !== 'carregando' && linha" #linha>
      <NuAzulLinha
        :serie="linha.serie" :referencia="linha.referencia" :progresso="linha.progresso" inicio="10h" :fim="linha.fim"
        :ao-vivo="linha.fim === 'Agora'" :rotulo="`O Ibovespa ao longo do pregão: ${verbo} ${numeroDaBolsa ?? ''}`"
      />
    </template>
  </NuAzul>
  <div class="haz__conversa">
    <NuConversa encaixada />
  </div>
</template>

<style scoped>
.haz__esq { display: block; }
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
.haz__conversa { padding: 0 var(--nu-coluna); margin-bottom: clamp(40px, 5vw, 72px); }
@media (max-width: 1023px) {
  .haz__pontos { font-size: 17px; }
  .haz__apoio { font-size: 15px; }
  .haz__pct { font-size: 15px; }
  .haz__pct small { font-size: 11px; }
  .haz__chamada { height: 44px; font-size: 15px; }
}
</style>
