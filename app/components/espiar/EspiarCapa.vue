<script setup lang="ts">
// A capa do maximizar (12/11/2026, o dono: "a animação de quando abro um ativo
// é sensacional, mas demora muito para abrir gráficos e etc., temos que mostrar
// um loading, algo assim"). O cartão da janelinha cresce até esta capa
// (EspiarAtivo cuida do crescer e da navegação), e a capa já é o topo do
// /asset enquanto a página carrega. Desde a moldura nova (07/12/2026) o topo é
// o azul (TopoAzul, dentro do NuAzul), e a capa usa o MESMO NuAzul, com as
// medidas do TopoAzul nos blocos:
//  - a trilha "Início › Petrobras", o logo e o preço no lugar e no tamanho do
//    topo, com o que a janelinha já sabe; o que ela não sabe (a linha do H1, a
//    variação do dia, o teto, o botão de seguir) é esqueleto do tamanho final;
//  - os períodos com 12 meses escolhido e a linha branca de 12 meses da
//    janelinha (vm.linha.serie) de borda a borda, na mesma conta e na mesma
//    caixa do gráfico da página (caminhosDoGrafico; a área de dentro vai da
//    beira esquerda até 4% da direita), se desenhando da esquerda para a
//    direita (stroke-dashoffset, --nu-dur-entrada, --nu-ease-saida); enquanto a
//    página não chega, um brilho corre devagar pela linha, como o esqueleto;
//  - uma linha fina cobalto no alto: o progresso da navegação
//    (useLoadingIndicator), que completa quando a página chega. A barra do
//    Nuxt no alto da tela fica escondida enquanto isso.
// A capa cobre a coluna de conteúdo (a lateral do computador fica à vista).
// A troca (sumir): cada bloco da capa confere o lugar do bloco da página
// (.taz__num, .taz__lado, .taz__grafico) e, se não bate (o H1 em duas linhas,
// a página que estava rolada), assenta nele enquanto a capa se desfaz; a
// página não refaz a entrada desses blocos (capaDoMaximizar, no TopoAzul).
// As medidas são as do TopoAzul: mudou lá, muda aqui (o teste confere).
// Inerte e aria-hidden: a página é quem fala. Movimento reduzido: o maximizar
// nem abre a capa; se abrir, a linha vem pronta, sem brilho, e a barra não anda.
import type { SeriesPoint } from '~/types/acao'
import { caminhosDoGrafico } from '~/utils/ativoDirecoes'
import TopoPreco from '~/components/ativo/topo/TopoPreco.vue'
import { PERIODOS_DO_GRAFICO } from '~/composables/useAtivoDirecao'

export interface DadosDaCapa {
  ticker: string
  nome: string
  /** 'B3' ou 'EUA' (a etiqueta de contorno ao lado do código) */
  bolsa: string
  /** 'R$ 45,36' */
  preco: string | null
  linha: { serie: SeriesPoint[]; variacao: string | null; dir: 'up' | 'down' | null } | null
}

const props = defineProps<{
  dados: DadosDaCapa
  /** onde o topo fixo do site acaba agora (a capa cobre daqui para baixo) */
  topo: number
  /** onde o conteúdo da página nova vai começar (o azul começa no alto da coluna: a capa usa o topo) */
  conteudo: number
}>()

const raiz = ref<HTMLElement | null>(null)
const plot = ref<HTMLElement | null>(null)

/* ——— o progresso: o da navegação, e completo quando a página chega ——— */
const { progress } = useLoadingIndicator()
const chegou = ref(false)
const barra = computed(() => (chegou.value ? 100 : Math.max(4, progress.value)))

/* ——— o preço: a moeda pequena e elevada + o número, como o topo ——— */
const partes = computed(() => {
  const p = props.dados.preco
  if (!p) return null
  const m = p.match(/^([A-Z]{0,2}\$)\s*(.+)$/)
  return m ? { moeda: m[1]!, numero: m[2]! } : { moeda: '', numero: p }
})

/* ——— a linha: a conta do gráfico da página, na caixa medida ——— */
const caixa = ref({ w: 0, h: 0 })
const desenho = computed(() => {
  const { w, h } = caixa.value
  const serie = props.dados.linha?.serie ?? []
  if (w <= 0 || h <= 0 || serie.length < 2) return null
  const c = caminhosDoGrafico(serie, [], w, h)
  if (!c.linha || !c.fim) return null
  // o azul é sem marcas de preço (o TopoAzul passa sem-marcas ao AtivoGrafico)
  return { d: c.linha, fim: { x: (c.fim.x / w) * 100, y: (c.fim.y / h) * 100 } }
})
const nome = computed(() => props.dados.nome || props.dados.ticker)
const PERIODOS = PERIODOS_DO_GRAFICO

function medir() {
  const r = plot.value?.getBoundingClientRect()
  if (r && r.width > 0 && r.height > 0) caixa.value = { w: r.width, h: r.height }
}
onMounted(medir)

/* ——— crescer: do cartão da janelinha até a capa ——— */
function tempos() {
  // var() não vale numa Web Animation: lê o valor calculado dos tokens
  const css = getComputedStyle(document.documentElement)
  const ms = (nome: string, padrao: number) => parseFloat(css.getPropertyValue(nome)) || padrao
  const curva = (nome: string, padrao: string) => css.getPropertyValue(nome).trim() || padrao
  return {
    rapida: ms('--nu-dur-rapida', 160), media: ms('--nu-dur-media', 280), lenta: ms('--nu-dur-lenta', 520),
    troca: curva('--nu-ease-troca', 'ease-in-out'), saida: curva('--nu-ease-saida', 'ease-out'), cor: curva('--nu-ease-cor', 'ease'),
  }
}

/** O cartão (o retângulo dele na tela) vira a capa; resolve quando ela cobre a página. */
async function crescer(de: DOMRect, raio: string): Promise<void> {
  const c = raiz.value
  if (!c) return
  const t = tempos()
  const inicio = `inset(${de.top}px ${window.innerWidth - de.right}px ${Math.max(0, window.innerHeight - de.bottom)}px ${de.left}px round ${raio})`
  // cresce até a coluna de conteúdo: a lateral do computador fica à vista
  const esq = Math.max(0, Math.round(c.querySelector('.esc__miolo')?.getBoundingClientRect().left ?? 0))
  const cresce = c.animate(
    [{ clipPath: inicio }, { clipPath: `inset(${props.topo}px 0px 0px ${esq}px round 0px)` }],
    { duration: t.lenta, easing: t.troca, fill: 'forwards' },
  )
  // o branco do cartão se apaga no creme da página; o miolo sobe com fade
  c.querySelector('.esc__branco')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t.lenta, easing: t.cor, fill: 'forwards' })
  c.querySelector('.esc__miolo')?.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: t.lenta, delay: t.rapida, easing: t.saida, fill: 'backwards' })
  await cresce.finished.catch(() => null)
}

/** cada bloco da capa e o bloco da página que ele vira */
const PARES: [string, string][] = [['.esc__num', '.taz__num'], ['.esc__lado', '.taz__lado'], ['.esc__grafico', '.taz__grafico']]

/**
 * A página chegou (`assentar`: ela está embaixo, no lugar final): a barra
 * completa, cada bloco assenta no bloco da página se não estiver em cima dele,
 * e a capa se desfaz. Sem `assentar` (o teto, um erro), só se desfaz.
 */
async function sumir(assentar: boolean): Promise<void> {
  const c = raiz.value
  if (!c) return
  const t = tempos()
  chegou.value = true
  if (assentar) {
    for (const [meu, dela] of PARES) {
      const a = c.querySelector<HTMLElement>(meu)
      const b = document.querySelector<HTMLElement>(`main ${dela}`)
      if (!a || !b) continue
      const ra = a.getBoundingClientRect()
      const rb = b.getBoundingClientRect()
      const dx = rb.left - ra.left
      const dy = rb.top - ra.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue
      a.animate([{ translate: '0 0' }, { translate: `${dx}px ${dy}px` }], { duration: t.media, easing: t.troca, fill: 'forwards' })
    }
  }
  await c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t.media, easing: t.cor, fill: 'forwards' }).finished.catch(() => null)
}

defineExpose({ crescer, sumir })
</script>

<template>
  <div ref="raiz" class="esc" :style="{ '--capa-topo': `${topo}px` }" aria-hidden="true" inert>
    <div class="esc__branco" />
    <!-- o progresso da página: no alto da coluna -->
    <div class="esc__progresso"><i :style="{ transform: `scaleX(${barra / 100})` }" /></div>

    <div class="esc__miolo">
      <!-- o mesmo NuAzul do TopoAzul (compacto, a trilha no celular): o azul cai onde a página desenha -->
      <NuAzul rotulo="Carregando o ativo" compacto :encaixe="false" topo-no-celular class="esc__azul">
        <template #linha-topo>
          <span class="esc__trilha">Início
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6" /></svg>
            <span class="esc__aqui">{{ nome }}</span>
          </span>
        </template>

        <template #numero>
          <div class="esc__num">
            <p class="esc__h1"><NuSkeleton variant="line" inline width="min(380px, 70vw)" height=".82em" radius="pill" /></p>
            <div class="esc__preco-linha">
              <NuAssetLogo :ticker="dados.ticker" :letter="dados.ticker.charAt(0)" :size="56" :radius="15" tile-bg="var(--nu-white)" tile-fg="var(--nu-blue-deep)" class="esc__logo" />
              <p v-if="partes" class="esc__preco" :class="{ 'esc__preco--longo': partes.numero.length > 8 }">
                <span v-if="partes.moeda" class="esc__moeda">{{ partes.moeda }}</span><TopoPreco :valor="partes.numero" />
              </p>
              <NuSkeleton v-else variant="block" radius="tile" class="esc__preco-sk" />
            </div>
          </div>
        </template>

        <template #lado>
          <div class="esc__lado">
            <NuSkeleton variant="line" width="132px" height="18px" radius="pill" />
            <span class="esc__teto"><NuSkeleton variant="line" width="260px" height="26px" radius="pill" /><NuSkeleton variant="line" width="200px" height="26px" radius="pill" /></span>
            <span class="esc__seguir"><NuSkeleton variant="pill" width="200px" height="48px" radius="pill" class="esc__botao" /><NuSkeleton variant="line" width="210px" height="13px" radius="pill" /></span>
          </div>
        </template>

        <div v-if="dados.linha" class="esc__periodos">
          <NuTrilho :opcoes="PERIODOS" model-value="12mo" tom="escuro" tamanho="p" rotulo="Período do gráfico" class="esc__trilho" />
        </div>

        <!-- sem série a página não tem a linha (o v-if="series" do TopoAzul): a capa também não -->
        <template v-if="dados.linha" #linha>
          <div class="esc__grafico">
            <div class="esc__caixa">
              <div ref="plot" class="esc__plot">
                <template v-if="desenho">
                  <svg class="esc__svg" :viewBox.attr="`0 0 ${caixa.w} ${caixa.h}`" preserveAspectRatio="none">
                    <path :d="desenho.d" class="esc__halo" pathLength="1" />
                    <path :d="desenho.d" class="esc__linha" pathLength="1" />
                  </svg>
                  <!-- o brilho que corre pela linha enquanto a página não chega -->
                  <div class="esc__brilho">
                    <svg class="esc__svg" :viewBox.attr="`0 0 ${caixa.w} ${caixa.h}`" preserveAspectRatio="none">
                      <path :d="desenho.d" class="esc__brilho-halo" />
                      <path :d="desenho.d" class="esc__brilho-linha" />
                    </svg>
                  </div>
                  <span class="esc__fim" :style="{ left: `${desenho.fim.x}%`, top: `${desenho.fim.y}%` }" />
                </template>
              </div>
            </div>
            <div class="esc__eixo" />
            <p class="esc__uso">Passe o cursor para ler um dia; arraste para medir entre dois.</p>
          </div>
        </template>
      </NuAzul>
    </div>
  </div>
</template>

<style scoped>
/* ——— a capa: por cima de tudo, da coluna de conteúdo para a direita ——— */
.esc {
  position: fixed; inset: 0; z-index: 60; isolation: isolate; overflow: hidden; pointer-events: none;
  background: var(--nu-page); color: var(--nu-white);
}
.esc__branco { position: absolute; inset: 0; z-index: -1; background: var(--nu-white); }

/* o progresso: 2px cobalto, no alto da coluna (por cima do azul) */
.esc__progresso { position: absolute; z-index: 2; top: var(--capa-topo, 0px); left: 0; right: 0; height: 2px; overflow: hidden; }
.esc__progresso i {
  display: block; height: 100%; background: var(--nu-blue); transform-origin: 0 50%;
  transition: transform var(--nu-dur-rapida) var(--nu-ease-saida);
}

/* a coluna: a lateral do computador fica fora (a moldura, 1024px) */
.esc__miolo { position: absolute; top: var(--capa-topo, 0px); left: 0; right: 0; bottom: 0; }
@media (min-width: 1024px) { .esc__miolo { left: var(--nu-lateral-w); } }
/* as entradas do azul não tocam na capa: ela cresce pronta */
.esc__azul :deep(.nu-t4-in), .esc__azul :deep(.nu-t4-num), .esc__azul :deep(.nu-t4-fade) { animation: none; }

/* ——— as medidas do TopoAzul (.taz__*): a capa cai onde a página desenha ——— */
.esc__trilha { display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); }
.esc__trilha svg { color: var(--nu-blue-pale); flex: none; }
.esc__aqui { color: var(--nu-white); }
.esc__num { display: flex; flex-direction: column; min-width: 0; }
.esc__h1 { margin: 4px 0 0; font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.005em; line-height: 1.35; }
.esc__preco-linha { display: flex; align-items: center; gap: 22px; margin-top: 18px; }
.esc__logo { flex: none; box-shadow: 0 0 0 1px color-mix(in srgb, var(--nu-white) 35%, transparent), var(--nu-azul-sombra-etiqueta); border-radius: 15px; }
.esc__preco { margin: 0; display: flex; align-items: flex-start; line-height: .86; font-weight: var(--nu-w-medio); color: var(--nu-white); white-space: nowrap; }
.esc__moeda { font-size: clamp(26px, 4.45cqi, 48px); letter-spacing: -0.03em; margin-top: 10px; margin-right: 12px; }
.esc__preco :deep(.tpr) { font-size: clamp(68px, 11.5cqi, 124px); letter-spacing: -0.045em; }
.esc__preco--longo :deep(.tpr) { font-size: clamp(52px, 8.5cqi, 92px); }
.esc__preco :deep(.tpr__casa) { padding: .1em .03em; margin: -.1em -.03em; }
.esc__preco-sk { width: min(360px, 60vw); height: 106px; }
/* o esqueleto sobre o azul: branco translúcido, com o mesmo brilho */
.esc__azul :deep(.nusk) { --sk-base: color-mix(in srgb, var(--nu-white) 14%, transparent); --sk-luz: color-mix(in srgb, var(--nu-white) 28%, transparent); }
.esc__lado { width: min(470px, 44cqi); max-width: 100%; display: flex; flex-direction: column; gap: 14px; padding-bottom: 4px; }
.esc__teto { display: flex; flex-direction: column; gap: 6px; }
.esc__seguir { display: flex; align-items: center; gap: 16px; margin-top: 4px; }

/* os períodos à direita (a legenda contra o IBOV, que a janelinha não tem, fica de fora) */
.esc__periodos { display: flex; align-items: center; justify-content: flex-end; gap: 12px 24px; flex-wrap: wrap; margin-top: 22px; }
.esc__periodos .esc__trilho {
  --ntr-trilho: transparent; --ntr-fio: transparent; --ntr-pilula: var(--nu-white);
  --ntr-tinta: var(--nu-azul-apoio); --ntr-tinta-hover: var(--nu-white); --ntr-tinta-on: var(--nu-ink);
  --ntr-hover: color-mix(in srgb, var(--nu-white) 12%, transparent); --ntr-foco: var(--nu-white);
  --ntr-h: 32px; --ntr-px: 12px; --ntr-fs: 13.5px; --ntr-in: 0px;
}

/* a linha de borda a borda: a área de dentro vai da beira esquerda até 4% da direita */
.esc__grafico { position: relative; margin-top: -22px; }
.esc__caixa { position: relative; height: 172px; }
.esc__plot { position: absolute; top: 0; bottom: 0; left: 0; right: 4%; }
.esc__eixo { height: 16px; margin-top: 8px; }
.esc__uso { margin: 10px var(--naz-g) 0; text-align: right; font-size: 12px; color: var(--nu-azul-apoio); opacity: .8; }
@media (hover: none) { .esc__uso { display: none; } }
.esc__svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
/* a linha branca do AtivoGrafico (tom azul), que se desenha da esquerda para a direita */
.esc__linha, .esc__halo {
  fill: none; stroke-linejoin: round; stroke-dasharray: 1 2; stroke-dashoffset: 0;
  animation: esc-desenha var(--nu-dur-entrada) var(--nu-ease-saida) var(--nu-dur-rapida) both;
}
.esc__linha { stroke: var(--nu-white); stroke-width: 2.4; stroke-linecap: round; }
.esc__halo { stroke: var(--nu-blue-soft); stroke-width: 9; opacity: .22; filter: blur(5px); }
@keyframes esc-desenha { from { stroke-dashoffset: 1.05; } }
/* o brilho: uma faixa de luz que corre pela linha, devagar, depois que ela
   termina de se desenhar (a máscara com o dobro da largura anda de uma beira à
   outra, como o brilho do NuSkeleton) */
.esc__brilho {
  position: absolute; inset: -12px 0;
  -webkit-mask-image: linear-gradient(100deg, transparent 42%, var(--nu-white) 50%, transparent 58%);
  mask-image: linear-gradient(100deg, transparent 42%, var(--nu-white) 50%, transparent 58%);
  -webkit-mask-size: 200% 100%; mask-size: 200% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
  -webkit-mask-position: 118% 0; mask-position: 118% 0;
  animation: esc-brilho calc(var(--nu-dur-respiro) * 2) var(--nu-ease-cor) calc(var(--nu-dur-rapida) + var(--nu-dur-entrada)) infinite backwards;
}
.esc__brilho .esc__svg { inset: 12px 0; height: calc(100% - 24px); }
.esc__brilho-halo { fill: none; stroke: var(--nu-blue-on-blue); stroke-width: 12; stroke-linejoin: round; stroke-linecap: round; opacity: .55; filter: blur(6px); }
.esc__brilho-linha { fill: none; stroke: var(--nu-white); stroke-width: 2.6; stroke-linejoin: round; stroke-linecap: round; }
@keyframes esc-brilho {
  from { -webkit-mask-position: 118% 0; mask-position: 118% 0; }
  to { -webkit-mask-position: -18% 0; mask-position: -18% 0; }
}
/* o ponto de hoje (o do AtivoGrafico no azul: branco com anel cobalto) */
.esc__fim {
  position: absolute; width: 14px; height: 14px; border-radius: 50%; transform: translate(-50%, -50%); box-sizing: border-box;
  background: var(--nu-white); border: 3px solid var(--nu-blue-deep); box-shadow: 0 0 0 4px color-mix(in srgb, var(--nu-white) 28%, transparent);
  animation: esc-chega var(--nu-dur-lenta) var(--nu-ease-saida) var(--nu-dur-entrada) both;
}
@keyframes esc-chega { from { opacity: 0; translate: 0 4px; } }

@media (max-width: 1023px) {
  /* o topo fino do celular vai por cima do azul: o NuAzul reserva o lugar dele */
  .esc { --nmo-sobre-azul: 56px; }
  .esc__h1 { margin-top: 2px; font-size: 16px; }
  .esc__preco-linha { gap: 14px; margin-top: 14px; }
  .esc__logo { width: 46px; height: 46px; }
  .esc__moeda { font-size: 26px; margin-top: 6px; margin-right: 8px; }
  .esc__preco :deep(.tpr) { font-size: 68px; }
  .esc__preco--longo :deep(.tpr) { font-size: 52px; }
  .esc__preco-sk { height: 58px; }
  .esc__lado { width: 100%; gap: 10px; }
  .esc__azul :deep(.naz__lado) { align-self: stretch; }
  .esc__seguir { flex-direction: column; align-items: center; gap: 16px; margin-top: 6px; }
  .esc__botao { width: 100% !important; }
  .esc__periodos { justify-content: center; margin-top: 18px; }
  .esc__grafico { margin-top: -20px; }
  .esc__caixa { height: 128px; }
  .esc__uso { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .esc__linha, .esc__halo, .esc__fim { animation: none; }
  .esc__brilho { display: none; }
  .esc__progresso i { transition: none; }
}
</style>
