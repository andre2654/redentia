<script setup lang="ts">
import type { CarteiraResumoVM } from '~/types/carteira'
import { frasesDoDia, pctComSinal } from '~/utils/diaDaCarteira'
import { agoraEmSP, estadoDoPregao } from '~/utils/pregao'
import { avisosLiberados } from '~/utils/carteiraVisao'
import { perguntaDoPregao } from '~/utils/impactosDoPregao'
import { linkDoWhatsapp } from '~/utils/converse'
import { medirNaVercel } from '~/utils/funilVercel'

const props = defineProps<{ resumo: CarteiraResumoVM | null; atualizando?: boolean }>()
const emit = defineEmits<{ atualizar: [] }>()
const { firstName } = useAuthState()
const assinatura = useAssinatura()
const painel = useChatPainel()
const { visiveis, alternar } = useValoresVisiveis()
const agora = ref<Date | null>(null)
const aviso = useAvisoDaCarteira()
onMounted(() => {
  void assinatura.carregar()
  agora.value = new Date()
})
const podeVerNumeros = computed(() => assinatura.carregado.value && assinatura.assinante.value)
const naoAssina = computed(() => assinatura.carregado.value && !assinatura.assinante.value)
const comCarteira = computed(() => props.resumo?.state === 'patrimonio' && podeVerNumeros.value)
watch(comCarteira, (pode) => { if (pode && import.meta.client) void aviso.consultar({ comItens: true }) }, { immediate: true })
const estado = computed(() => agora.value && estadoDoPregao(agora.value).estado)
const dia = computed(() => comCarteira.value ? props.resumo?.dia : null)
const frases = computed(() => dia.value && estado.value && agora.value ? frasesDoDia(dia.value, estado.value, agora.value) : null)
// Ao abrir uma linha junto da base, desloque apenas o necessário para ler a resposta.
// O evento toggle ocorre depois de o navegador fechar a linha anterior do grupo.
function revelarDetalhe(e: Event) {
  const alvo = e.target
  if (!(alvo instanceof HTMLDetailsElement) || !alvo.open || !matchMedia('(max-width: 760px)').matches) return
  alvo.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}

const itens = computed(() => estado.value && avisosLiberados(estado.value) ? aviso.itens.value : null)
const impactos = computed(() => frases.value ? props.resumo?.impactos ?? [] : [])
const provento = computed(() => dia.value?.proventoDoDia)
const ola = computed(() => 'Olá' + (firstName.value ? ', ' + firstName.value : '') + '.')
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const variacao = (p: number, aberto: boolean) => {
  if (Math.abs(p) < .005) return aberto ? 'está estável.' : 'ficou estável.'
  const verbo = p > 0 ? (aberto ? 'sobe' : 'subiu') : (aberto ? 'cai' : 'caiu')
  return verbo + ' ' + pctComSinal(Math.abs(p)).replace(/^\+/, '') + '.'
}
const pergunta = computed(() => perguntaDoPregao(dia.value?.priceDate))
const zap = computed(() => assinatura.ent.value?.whatsapp_conversa && frases.value ? linkDoWhatsapp(undefined, pergunta.value) : null)
const resultado = computed(() => {
  const valor = dia.value?.diaValor
  if (valor == null || !visiveis.value) return null
  return (valor > 0 ? '+' : '') + moeda.format(valor).replace('-', '−')
})
const assunto = computed(() => {
  const p = dia.value?.carteiraPct
  if (p == null || Math.abs(p) < .005) return 'Entender o dia'
  return p > 0 ? 'Entender a alta' : 'Entender a queda'
})
const { data: bolsa } = await useFetch('/api/ibov-do-dia', { key: 'ibov-do-dia', dedupe: 'defer' })
const ibov = computed(() => bolsa.value?.ibov)
const mercadoAberto = computed(() => estado.value === 'aberta' && !!agora.value && ibov.value?.data === agoraEmSP(agora.value).iso)
const comparavel = computed(() => ibov.value && ibov.value.data === dia.value?.priceDate ? ibov.value : null)
</script>

<template>
  <div class="inicio">
    <div v-if="!assinatura.carregado.value" role="status" aria-label="Carregando seu dia" class="inicio__carregando">
      <NuSkeleton tone="navy" height="var(--altura, clamp(410px, 36cqi, 530px))" radius="14px" />
    </div>
    <template v-else-if="comCarteira">
      <section class="inicio__capa" aria-labelledby="dia-titulo" data-clarity-mask="true">
        <div class="inicio__cabecalho">
          <HomeCeuDia class="inicio__ceu" />
          <div class="inicio__data"><strong>{{ ola }}</strong> <span v-if="frases">{{ frases.sobrelinha }}{{ resumo?.parcial ? ' · Cotações parciais' : '' }}</span></div>
          <template v-if="frases && dia?.carteiraPct != null">
            <div class="inicio__rotulo">
              <h1 id="dia-titulo">Resultado da carteira</h1>
              <button class="inicio__olho" type="button" :aria-label="visiveis ? 'Esconder os valores' : 'Mostrar os valores'" :title="visiveis ? 'Esconder os valores' : 'Mostrar os valores'" @click="alternar">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" /><circle cx="12" cy="12" r="3" /><path v-if="!visiveis" d="M3 3l18 18" />
                </svg>
              </button>
            </div>
            <div class="inicio__resultado">
              <span class="inicio__valor" :class="{ 'inicio__valor--longo': resultado && resultado.length > 11, 'inicio__valor--extenso': resultado && resultado.length > 15 }">{{ resultado ?? pctComSinal(dia.carteiraPct) }}</span>
              <div v-if="resultado || comparavel" class="inicio__indices">
                <span v-if="resultado" class="inicio__taxa">
                  <svg v-if="Math.abs(dia.carteiraPct) >= .005" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" :style="{ transform: dia.carteiraPct < 0 ? 'scaleY(-1)' : undefined }">
                    <path d="M3 13 13 3M4 3h9v9" />
                  </svg>
                  {{ pctComSinal(dia.carteiraPct) }}
                </span>
                <span v-if="comparavel">Ibovespa {{ pctComSinal(comparavel.pct) }}</span>
              </div>
            </div>
          </template>
          <h1 v-else id="dia-titulo">Resultado<br>indisponível.</h1>
        </div>
        <HomeImpactos v-if="impactos.length" :itens="impactos" :visiveis="visiveis" :data="dia?.priceDate" @toggle.capture="revelarDetalhe" />
        <div class="inicio__acoes">
          <NuxtLink to="/carteira" class="inicio__abrir">Abrir carteira <HomeNovaSeta /></NuxtLink>
          <a v-if="zap" :href="zap" target="_blank" rel="noopener noreferrer" class="inicio__entender"
            @click="medirNaVercel('whatsapp_abrir', { origem: 'inicio-carteira', gesto: 'dia' })">{{ assunto }} no WhatsApp <HomeNovaSeta /></a>
          <button v-else-if="frases" type="button" class="inicio__entender" @click="painel.preencher(pergunta)">{{ assunto }} com a Aportou <HomeNovaSeta /></button>
          <NuBotaoSeta v-else variante="creme" tamanho="m" :loading="atualizando" @click="emit('atualizar')">Atualizar cotações</NuBotaoSeta>
        </div>
      </section>

      <HomeAvisos
        v-if="(dia?.alerta && frases) || provento || itens"
        :itens="itens"
        :visiveis="visiveis"
        :alerta="dia?.alerta && frases ? { ticker: dia.alerta.ticker, texto: dia.alerta.nome + ' ' + variacao(dia.alerta.pct, frases.aoVivo) } : null"
        :provento="provento ? 'Proventos recebidos' + (visiveis ? ' · ' + moeda.format(provento.valor) : '') : null"
      />
    </template>

    <section v-else-if="resumo?.state === 'connect' || naoAssina" class="inicio-conectar">
      <HomeCeuDia />
      <div class="inicio__miolo">
        <div class="inicio__data" data-clarity-mask="true">{{ ola }} <span v-if="ibov">Pregão de {{ ibov.data.slice(0, 10).split('-').reverse().join('/') }}</span></div>
        <h1 v-if="ibov">O Ibovespa<br>{{ variacao(ibov.pct, mercadoAberto) }}</h1>
        <h1 v-else>Seu dia<br>no mercado.</h1>
        <p>{{ podeVerNumeros ? 'Conecte seu banco para ver o que mudou nos seus investimentos.' : 'Com a assinatura, descubra como o pregão afetou sua carteira.' }}</p>
        <NuBotaoSeta v-if="podeVerNumeros" to="/carteira" variante="creme">Conectar meu banco</NuBotaoSeta>
        <HomeChamada v-else-if="naoAssina" tom="escuro" :centro="false" sem-apps porte="calmo" rotulo="Ver assinatura" />
      </div>
    </section>
    <section v-else class="inicio__erro" role="status">
      <h1>Seu resumo está indisponível.</h1>
      <NuBotaoSeta :loading="atualizando" @click="emit('atualizar')">Tentar de novo</NuBotaoSeta>
      <NuxtLink to="/carteira">Abrir carteira</NuxtLink>
    </section>
    <NuMarketTicker class="inicio__mercado" />
  </div>
</template>

<style scoped>
.inicio { container: inicio / inline-size; background: var(--nu-hn-papel); color: var(--nu-hn-tinta); }
.inicio__carregando, .inicio__capa, .inicio-conectar { margin: 8px; position: relative; isolation: isolate; overflow: hidden; border-radius: 14px; color: var(--nu-white); }
.inicio__miolo { position: relative; padding: clamp(32px, 3cqi, 62px) var(--nu-coluna); }
.inicio__data, .inicio__acoes, .inicio__abrir, .inicio__entender { display: flex; align-items: center; flex-wrap: wrap; }
.inicio__data { gap: 6px 18px; font-size: 16px; font-weight: 500; overflow-wrap: anywhere; }
.inicio__data strong { font-weight: inherit; }
.inicio__data span { color: var(--nu-hn-claro-86); font-size: 14px; font-weight: 400; }
.inicio h1 { font: 300 clamp(54px, 6.8cqi, 106px)/.98 var(--nu-hn-serifa); letter-spacing: -.045em; margin: 26px 0 0; color: inherit; }
.inicio__capa {
  --respiro: clamp(26px, 2.5cqi, 44px);
  padding: var(--respiro) var(--nu-coluna) calc(var(--respiro) - 6px);
  background: color-mix(in srgb, var(--nu-hn-tinta-azul) 38%, var(--nu-orb-black));
}
.inicio__cabecalho > :not(.inicio__ceu), .inicio__acoes { position: relative; }
@container inicio (min-width: 761px) {
  .inicio__ceu::after {
    background: linear-gradient(98deg,
      color-mix(in srgb, var(--nu-hn-tinta-azul) 18%, var(--nu-orb-black)),
      color-mix(in srgb, var(--nu-hn-tinta-azul) 48%, var(--nu-orb-black)) 36%,
      color-mix(in srgb, var(--nu-orb-black) 64%, transparent) 51%, transparent 72%);
  }
}
.inicio__rotulo { display: flex; align-items: center; margin: 14px 0 -2px; }
.inicio__rotulo #dia-titulo { font: 500 17px/1.25 var(--nu-font); margin: 0; letter-spacing: 0; }
.inicio__olho {
  border: none; background: transparent; color: var(--nu-hn-claro-86); width: 44px; height: 44px;
  display: grid; place-items: center; cursor: pointer; border-radius: 50%;
}
.inicio__olho:hover { background: var(--nu-hn-claro-16); }
.inicio__resultado { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px 20px; max-width: 64%; }
.inicio__valor {
  font: 300 clamp(52px, 6.8cqi, 100px)/1 var(--nu-hn-serifa); letter-spacing: -.045em;
  overflow-wrap: anywhere;
}
.inicio__valor--longo { font-size: min(5.7cqi, 82px); }
.inicio__valor--extenso { font-size: min(4.4cqi, 68px); }
.inicio__indices { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 16px; font-size: 14px; color: var(--nu-hn-claro-86); }
.inicio__taxa {
  display: inline-flex; align-items: center; gap: 5px; font-size: 17px; font-weight: 500;
  background: var(--nu-hn-claro-16); color: var(--nu-white); padding: 5px 10px; border-radius: 9px;
}
.inicio__acoes { margin-top: 20px; gap: 8px 26px; }
.inicio__abrir, .inicio__entender {
  gap: 8px; min-height: 44px; font: 500 15px/1.3 var(--nu-font);
  border: 0; background: transparent; color: inherit; padding: 0; text-decoration: none; cursor: pointer;
}
.inicio__entender { color: var(--nu-hn-claro-86); }
.inicio__entender svg { transform: rotate(-45deg); }
.inicio__abrir:hover, .inicio__entender:hover { text-decoration: underline; text-underline-offset: 4px; }
.inicio-conectar p { max-width: 39ch; margin: 20px 0 24px; font-size: 18px; line-height: 1.45; }
.inicio__erro { padding: 48px var(--nu-coluna); }
.inicio__erro h1 { font-size: 44px; margin-bottom: 24px; }
.inicio__erro a { margin-left: 16px; }
.inicio__mercado { position: static; }
.inicio__capa :focus-visible, .inicio-conectar :focus-visible { outline: 2px solid var(--nu-white); outline-offset: 3px; }
@container inicio (max-width: 760px) {
  .inicio__miolo { padding: 18px 18px 24px; }
  .inicio__carregando { --altura: 455px; }
  .inicio__capa { padding: 0 18px 10px; }
  .inicio__cabecalho { position: relative; margin-inline: -18px; padding: 18px 18px 40px; }
  /* Ancore o horizonte abaixo do valor, mesmo quando a saudação ocupar mais de uma linha. */
  .inicio__ceu {
    top: auto; bottom: -54px; height: 238px;
    mask-image: linear-gradient(transparent, black 32%, black 69%, transparent 99%);
  }
  .inicio__cabecalho .inicio__data { gap: 5px; }
  .inicio__cabecalho .inicio__data strong { max-width: calc(100% - 116px); }
  .inicio__rotulo { margin-top: 10px; }
  .inicio__rotulo #dia-titulo { font-size: 15px; }
  .inicio__resultado { max-width: 100%; display: grid; gap: 8px; padding-bottom: 6px; }
  .inicio__valor:only-child { margin-bottom: 33px; }
  .inicio__valor { font-size: min(14cqi, 75px); }
  .inicio__valor--longo { font-size: min(10.5cqi, 64px); }
  .inicio__valor--extenso { font-size: min(8cqi, 46px); }
  .inicio__indices { font-size: 13px; gap: 6px 10px; max-width: 72%; text-shadow: 0 1px 4px var(--nu-orb-black); }
  .inicio__taxa { font-size: 14px; padding: 4px 8px; }
  .inicio__taxa svg { width: 13px; }
  .inicio__acoes { position: static; margin-top: 8px; }
  .inicio__abrir { position: absolute; top: 6px; right: 18px; gap: 6px; font-size: 14px; }
  .inicio__entender { font-size: 14px; }
  .inicio__data { align-items: flex-start; flex-direction: column; font-size: 15px; }
  .inicio__data span { font-size: 13px; }
  .inicio-conectar h1 { font-size: clamp(40px, 12.6cqi, 66px); margin-top: 22px; }
  .inicio__cabecalho > h1 { margin-top: 18px; font-size: clamp(39px, 12.2cqi, 66px); }
  .inicio-conectar p { font-size: 16px; max-width: 22ch; }
}
</style>
