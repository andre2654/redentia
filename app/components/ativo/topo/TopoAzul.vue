<script setup lang="ts">
// O topo do /asset na moldura nova (A1Ativo e A1Ativo_cel, 07/12/2026): o
// bloco azul de borda a borda (NuAzul) com o H1 de sempre, o logo e o preço
// grande, a variação do dia, a distância até o teto de Bazin, o botão único
// "Seguir a PETR4" (o seguir de sempre, useSeguirAtivo), os períodos e a linha
// branca de ponta a ponta com a tracejada do teto.
// O gráfico é o AtivoGrafico de sempre (tom 'azul'): a mira, o arrasto que
// mede entre dois pontos, os períodos e o teclado continuam iguais, e o preço
// grande acompanha a mira como no TopoBolsa. A caixa de conversa encaixa no pé
// do azul (AtivoNoite).
// O que o topo antigo tinha e não está no esboço continua aqui, sem mudar o
// HTML do servidor: a troca de código ("EMBR3 agora negocia como EMBJ3"), a
// posição de quem tem o papel, o compartilhar, a legenda contra o IBOV e a
// dica do arrasto. A capa do maximizar (EspiarCapa) usa as medidas daqui:
// mudou aqui, muda lá (o teste abrir-ativo confere). Pelo maximizar a página
// chega por baixo da capa e não refaz a entrada dos blocos (capaDoMaximizar).
import type { AcaoPayload, AcaoRange, AcaoSeriesPair } from '~/types/acao'
import type { AcaoPosition } from '~/composables/useAcao'
import type { LeituraDoGrafico, LegendaItem } from '~/utils/ativoDirecoes'
import type { ValorContextoChat } from '~/utils/contexto-chat-registro'
import { PERIODOS_DO_GRAFICO as PERIODOS } from '~/composables/useAtivoDirecao'
import { distanciaDoTeto, eixoDoGrafico, reais2 } from '~/utils/ativoA1'
import TopoPreco from './TopoPreco.vue'

const props = defineProps<{
  a: AcaoPayload
  t: string
  series: AcaoSeriesPair | null
  range: AcaoRange
  rangeLoading: boolean
  position: AcaoPosition | null
  renamedFrom: string | null
  seguivel: boolean
  tituloGrafico: string
  legenda: LegendaItem[]
  contexto: ValorContextoChat
  contextoGrafico: ValorContextoChat
}>()
const emit = defineEmits<{ periodo: [AcaoRange] }>()

const { perfil } = useMoldura()
// chegou pelo maximizar da janelinha: a capa já mostrou o topo, sem entrar de novo (só no cliente)
const daCapa = import.meta.client && capaDoMaximizar()
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const leitura = ref<LeituraDoGrafico | null>(null)
const preco = computed(() => leitura.value?.preco ?? props.a.hero.priceFmt)
// "R$ 41,78" → a moeda pequena e alta + o número (o TopoPreco troca só as casas que mudam)
const partes = computed(() => {
  const m = preco.value.match(/^([A-Z]{0,2}\$)\s*(.+)$/)
  return m ? { moeda: m[1]!, numero: m[2]! } : { moeda: '', numero: preco.value }
})
const nome = computed(() => props.a.hero.companyLine.replace(` · ${props.t}`, ''))
// "+R$ 0,29 (0,76%) hoje" → "+0,76% hoje" (o quadro mostra só a porcentagem)
const pctDoDia = computed(() => pctDaLinhaDoDia(props.a.hero.changeLine))
const queda = computed(() => props.a.hero.dir === 'down')
const teto = computed(() => props.a.precoTeto ?? null)
const distancia = computed(() => distanciaDoTeto(props.a.currentPrice, teto.value?.valor))
// a tracejada do teto só entra quando cabe sem achatar a linha (até 35% além da faixa do período)
const tetoNoGrafico = computed(() => {
  const s = props.series?.asset ?? []
  const tv = teto.value?.valor
  if (!tv || s.length < 2) return null
  const vs = s.map((p) => p.v)
  const lo = Math.min(...vs)
  const hi = Math.max(...vs)
  if (tv > hi * 1.35 || tv < lo * 0.65) return null
  return { v: tv, rotulo: 'Teto de Bazin', valor: reais2(tv) }
})
const eixo = computed(() => eixoDoGrafico(props.series?.asset ?? []))
const artigo = computed(() => (props.a.kind === 'stock' ? 'a' : 'o'))

const caminho = computed(() => `/asset/${props.t}`)
const { following, pending, toggle, feedback } = useSeguirAtivo(() => props.t, caminho)
const copiado = ref(false)
async function compartilhar() {
  const url = `${window.location.origin}${caminho.value}`
  try {
    if (navigator.share) { await navigator.share({ title: `${props.t} · ${MARCA.nome}`, url }); return }
    await navigator.clipboard.writeText(url)
    copiado.value = true
    setTimeout(() => { copiado.value = false }, 1800)
  } catch { /* a pessoa fechou a folha */ }
}
</script>

<template>
  <NuAzul :rotulo="`Cotação de ${t}`" compacto topo-no-celular class="taz" :class="{ 'taz--da-capa': daCapa }">
    <template #linha-topo>
      <nav aria-label="Você está em" class="taz__trilha">
        <NuxtLink to="/">Início</NuxtLink>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        <span aria-current="page" class="taz__aqui">{{ nome }}</span>
      </nav>
    </template>
    <template #acoes>
      <button type="button" class="naz-botao" @click="compartilhar">{{ copiado ? 'Link copiado' : 'Compartilhar' }}</button>
      <template v-if="perfil === 'visitante'">
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <NuxtLink v-else-if="perfil === 'assinante'" to="/" class="naz-botao">Adicionar à carteira</NuxtLink>
      <NuxtLink v-else-if="perfil === 'conta'" to="/carteira" class="naz-botao naz-botao--branco">Conectar meus bancos</NuxtLink>
    </template>

    <template #numero>
      <div v-contexto-chat="contexto" class="taz__num">
        <h1 v-if="a.resumo" class="taz__h1 nu-t4-in">{{ a.resumo.h1 }}</h1>
        <p v-if="renamedFrom" class="taz__trocou">{{ renamedFrom }} agora negocia como {{ t }}.</p>
        <div class="taz__preco-linha">
          <NuAssetLogo
            v-if="a.kind !== 'crypto'" :ticker="t" :letter="t.charAt(0)" :size="56" :radius="15"
            tile-bg="var(--nu-white)" tile-fg="var(--nu-blue-deep)" class="taz__logo nu-t4-in"
          />
          <img v-else-if="a.hero.logo" :src="a.hero.logo" alt="" width="56" height="56" class="taz__logo taz__logo--img nu-t4-in">
          <p class="taz__preco nu-t4-num" :class="{ 'taz__preco--longo': partes.numero.length > 8 }" :aria-label="`Preço de hoje: ${a.hero.priceFmt}`">
            <span v-if="partes.moeda" class="taz__moeda" aria-hidden="true">{{ partes.moeda }}</span><TopoPreco :valor="partes.numero" aria-hidden="true" />
          </p>
        </div>
      </div>
    </template>

    <template #lado>
      <div class="taz__lado">
        <p class="taz__dia" aria-live="polite">
          <template v-if="leitura">
            <span :class="leitura.dir === 'down' ? 'taz__queda' : 'taz__alta'">{{ leitura.dir === 'down' ? '▼' : '▲' }} {{ leitura.medida ? `${leitura.delta} (${leitura.var})` : leitura.var }}</span>
            <span class="taz__dia-meta">{{ leitura.medida ? `de ${leitura.de} a ${leitura.data}` : `em ${leitura.data}, desde o início do período` }}</span>
          </template>
          <template v-else-if="pctDoDia">
            <span :class="queda ? 'taz__queda' : 'taz__alta'">{{ queda ? '▼ −' : '▲ +' }}{{ pctDoDia }} hoje</span>
          </template>
        </p>
        <p v-if="teto && distancia" class="taz__teto">
          <span :class="distancia.lado === 'abaixo' ? 'taz__alta' : distancia.lado === 'acima' ? 'taz__queda' : ''">{{ distancia.lado === 'no' ? 'No teto' : distancia.texto }}</span>{{ distancia.lado === 'no' ? '' : ' do teto' }}
          <br>de Bazin ({{ reais2(teto.valor) }})
        </p>
        <p v-else-if="a.hero.metaLine" class="taz__meta">{{ a.hero.metaLine }}</p>
        <div v-if="seguivel" class="taz__seguir">
          <button
            type="button" class="taz__botao" :class="{ 'taz__botao--on': following }" :aria-pressed="following" :aria-busy="pending || undefined"
            @click="toggle"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" :fill="following ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
            {{ following ? `Seguindo ${artigo} ${t}` : `Seguir ${artigo} ${t}` }}
          </button>
          <span class="taz__seguir-t" aria-live="polite">{{ feedback?.text ?? 'O aviso chega no resumo das 19h.' }}</span>
        </div>
        <NuSelo v-if="position" tom="azul" ponto class="taz__posicao">Na sua carteira · {{ nf0.format(position.qty) }} {{ position.qty === 1 ? 'cota' : 'cotas' }}</NuSelo>
      </div>
    </template>

    <div v-if="series" class="taz__periodos">
      <p v-if="legenda.length" class="taz__legenda">
        <span v-for="l in legenda" :key="l.rotulo" class="taz__leg">
          <i class="taz__traco" :class="{ 'taz__traco--ibov': l.rotulo === 'IBOV' }" aria-hidden="true" />{{ l.rotulo }}
          <b :class="l.dir === 'down' ? 'taz__queda' : l.dir === 'up' ? 'taz__alta' : ''">{{ l.pct }}</b>
        </span>
      </p>
      <NuTrilho :opcoes="PERIODOS" :model-value="range" :ocupado="rangeLoading" tom="escuro" tamanho="p" rotulo="Período do gráfico" class="taz__trilho" @update:model-value="emit('periodo', $event)" />
    </div>

    <template v-if="series" #linha>
      <div v-contexto-chat="contextoGrafico" class="taz__grafico">
        <h2 class="nu-sr-only">{{ tituloGrafico.replace(/\.$/, '') }}</h2>
        <div class="taz__caixa nu-t4-fade">
          <AtivoGrafico
            :ativo="series.asset" :ibov="series.ibov" :ticker="t" :atual="a.hero.priceFmt" :rotulo="tituloGrafico" tom="azul"
            rotulo-hoje="Hoje" sem-marcas :teto="tetoNoGrafico" :carregando="rangeLoading" @leitura="leitura = $event"
          />
        </div>
        <div class="taz__eixo" aria-hidden="true">
          <span
            v-for="(e, i) in eixo" :key="e.rotulo + i" class="taz__eixo-t"
            :class="{ 'taz__eixo-t--ini': i === 0, 'taz__eixo-t--fim': i === eixo.length - 1, 'taz__eixo-t--meio': i === Math.floor(eixo.length / 2) }"
            :style="i === 0 || i === eixo.length - 1 ? undefined : { left: `${e.x}%` }"
          >{{ e.rotulo }}</span>
        </div>
        <p class="taz__uso" aria-hidden="true">Passe o cursor para ler um dia; arraste para medir entre dois.</p>
      </div>
    </template>
  </NuAzul>
</template>

<style scoped>
/* A1Ativo: as medidas, cores e pesos do quadro (o 1080 da coluna, o preço de
   124px com o R$ de 48, o lado de 470px, o botão branco de 50px, a linha de 172px).
   O preço e o lado seguem a coluna do azul (cqi, o .naz__dentro é contêiner):
   entre 1024 e ~1300px a lateral come 264px e, em px fixos, o lado cobria o preço */
.taz__trilha { display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); }
.taz__trilha svg { color: var(--nu-blue-pale); flex: none; }
.taz__aqui { color: var(--nu-white); }

.taz__num { display: flex; flex-direction: column; min-width: 0; }
.taz__h1 { margin: 4px 0 0; font-size: 18px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); letter-spacing: -0.005em; line-height: 1.35; }
.taz__trocou { margin: 8px 0 0; font-size: 14px; color: var(--nu-white); }
.taz__preco-linha { display: flex; align-items: center; gap: 22px; margin-top: 18px; }
.taz__logo { flex: none; box-shadow: 0 0 0 1px color-mix(in srgb, var(--nu-white) 35%, transparent), 0 14px 30px -12px rgba(8, 24, 90, .6); border-radius: 15px; }
.taz__logo--img { width: 56px; height: 56px; object-fit: cover; background: var(--nu-white); }
/* a sombra do número vai no bloco (drop-shadow): no texto, cada casa do TopoPreco a cortaria em caixas */
.taz__preco { margin: 0; display: flex; align-items: flex-start; line-height: .86; font-weight: var(--nu-w-medio); color: var(--nu-white); filter: drop-shadow(0 18px 50px rgba(8, 24, 90, .35)); white-space: nowrap; }
.taz__moeda { font-size: clamp(26px, 4.45cqi, 48px); letter-spacing: -0.03em; margin-top: 10px; margin-right: 12px; }
.taz__preco :deep(.tpr) { font-size: clamp(68px, 11.5cqi, 124px); letter-spacing: -0.045em; }
.taz__preco--longo :deep(.tpr) { font-size: clamp(52px, 8.5cqi, 92px); }
/* cada casa do TopoPreco corta o que sai da caixa: a folga volta por dentro (a letra apertada passa da caixa) */
.taz__preco :deep(.tpr__casa) { padding: .1em .03em; margin: -.1em -.03em; }

.taz__lado { width: min(470px, 44cqi); max-width: 100%; display: flex; flex-direction: column; gap: 14px; padding-bottom: 4px; }
.taz__dia { display: flex; align-items: baseline; gap: 6px 12px; flex-wrap: wrap; min-height: 22px; margin: 0; font-size: 16px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.taz__dia-meta { font-size: 13.5px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
.taz__alta { color: var(--nu-azul-alta); }
.taz__queda { color: var(--nu-azul-queda); }
.taz__teto { margin: 0; font-size: 27px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; line-height: 1.15; }
.taz__meta { margin: 0; font-size: 15px; color: var(--nu-azul-apoio); line-height: 1.4; }
.taz__seguir { display: flex; align-items: center; gap: 16px; margin-top: 4px; }
.taz__botao {
  flex: none; display: inline-flex; align-items: center; gap: 9px; height: 50px; padding: 0 24px 0 20px; border: 0; border-radius: var(--nu-r-pill);
  background: var(--nu-white); color: var(--nu-ink); font: inherit; font-size: 16px; font-weight: var(--nu-w-medio); white-space: nowrap; cursor: pointer;
  box-shadow: 0 14px 30px -14px rgba(8, 24, 90, .75), inset 0 -1px 0 rgba(17, 24, 39, .06);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.taz__botao svg { color: var(--nu-blue); }
.taz__botao:hover { background: var(--nu-blue-on-blue); }
.taz__botao:active { transform: scale(.97); }
.taz__botao:focus-visible { outline: 3px solid var(--nu-white); outline-offset: 3px; }
.taz__botao[aria-busy='true'] { opacity: .7; }
.taz__seguir-t { font-size: 13.5px; line-height: 1.4; color: var(--nu-azul-apoio); }
.taz__posicao { align-self: flex-start; }

/* os períodos à direita, a legenda contra o IBOV à esquerda (o quadro tem só os períodos) */
.taz__periodos { display: flex; align-items: center; justify-content: space-between; gap: 12px 24px; flex-wrap: wrap; margin-top: 22px; }
.taz__legenda { display: flex; gap: 6px 20px; flex-wrap: wrap; margin: 0; font-size: 13.5px; color: var(--nu-azul-apoio); font-variant-numeric: tabular-nums; }
.taz__leg { display: inline-flex; align-items: center; gap: 7px; }
.taz__leg b { font-weight: var(--nu-w-medio); }
.taz__traco { width: 14px; height: 2px; border-radius: 1px; background: var(--nu-white); }
.taz__traco--ibov { background: repeating-linear-gradient(90deg, var(--nu-white-35, rgba(255, 255, 255, .35)) 0 3px, transparent 3px 7px); }
/* o trilho do quadro: sem trilho, a escolhida é a pílula branca, as outras em azul-claro */
.taz__periodos .taz__trilho {
  margin-left: auto;
  --ntr-trilho: transparent; --ntr-fio: transparent; --ntr-pilula: var(--nu-white);
  --ntr-tinta: var(--nu-azul-apoio); --ntr-tinta-hover: var(--nu-white); --ntr-tinta-on: var(--nu-ink);
  --ntr-hover: color-mix(in srgb, var(--nu-white) 12%, transparent); --ntr-foco: var(--nu-white);
  --ntr-h: 32px; --ntr-px: 12px; --ntr-fs: 13.5px; --ntr-in: 0px;
}

/* a linha de borda a borda: a área de dentro vai da beira esquerda até 4% da direita */
.taz__grafico { position: relative; margin-top: -22px; }
.taz__caixa {
  position: relative; height: 172px;
  --agr-esq: 0px; --agr-dir: 4%; --agr-rotulo-esq: var(--naz-g);
}
.taz__eixo { position: relative; height: 16px; margin-top: 8px; font-size: 12px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); white-space: nowrap; }
.taz__eixo-t { position: absolute; top: 0; transform: translateX(-50%); }
.taz__eixo-t--ini { left: var(--naz-g); transform: none; }
.taz__eixo-t--fim { right: var(--naz-g); transform: none; }
.taz__uso { margin: 10px var(--naz-g) 0; text-align: right; font-size: 12px; color: var(--nu-azul-apoio); opacity: .8; }
@media (hover: none) { .taz__uso { display: none; } }

@media (max-width: 1023px) {
  .taz__h1 { margin-top: 2px; font-size: 16px; }
  .taz__preco-linha { gap: 14px; margin-top: 14px; }
  .taz__logo { width: 46px; height: 46px; }
  .taz__moeda { font-size: 26px; margin-top: 6px; margin-right: 8px; }
  .taz__preco :deep(.tpr) { font-size: 68px; }
  .taz__preco--longo :deep(.tpr) { font-size: 52px; }
  .taz__lado { width: 100%; gap: 10px; }
  .taz__dia { font-size: 14px; }
  .taz__teto { font-size: 20px; }
  .taz__seguir { flex-direction: column; align-items: stretch; gap: 12px; margin-top: 6px; }
  .taz__botao { justify-content: center; }
  .taz__seguir-t { text-align: center; }
  .taz__periodos { justify-content: center; margin-top: 18px; }
  .taz__legenda { display: none; }
  .taz__periodos .taz__trilho { margin-left: 0; }
  .taz__grafico { margin-top: -20px; }
  .taz__caixa { height: 128px; }
  /* no celular, só a primeira, a do meio e a última */
  .taz__eixo-t:not(.taz__eixo-t--ini):not(.taz__eixo-t--fim):not(.taz__eixo-t--meio) { display: none; }
  .taz__uso { display: none; }
  /* o lado ocupa a coluna: o botão de seguir vai de ponta a ponta */
  .taz :deep(.naz__lado) { align-self: stretch; }
}
.taz--da-capa :deep(.nu-t4-in), .taz--da-capa :deep(.nu-t4-num), .taz--da-capa :deep(.nu-t4-fade) { animation: none; }
@media (prefers-reduced-motion: reduce) {
  .taz__botao { transition: none; }
  .taz__botao:active { transform: none; }
}
</style>
