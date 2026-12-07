<script setup lang="ts">
/**
 * NuAzulLinha: a linha do dia que atravessa o bloco azul (ZHomeLogada,
 * ZHomeVisitante): a área clara embaixo, a tracejada da referência, as marcas
 * com rótulo (quem mexeu), o ponto que pulsa no fim e as legendas do pé.
 *
 *   <NuAzulLinha
 *     :serie="[{ t: 1733317200000, v: 0 }, …]" :referencia="0"
 *     :marcas="[{ t: …, rotulo: 'Vale', valor: '+R$ 578,50', dir: 'up', ticker: 'VALE3', lado: 'cima' }]"
 *     inicio="10h" fim="Fechou às 17h" rotulo="A carteira ao longo do pregão de sexta: …" />
 *
 * Props
 *   serie       os pontos { t, v } em ordem de tempo (t em ms ou qualquer eixo crescente)
 *   referencia  o valor da tracejada (o fechamento de ontem, o zero do dia); null tira
 *   marcas      { t, rotulo, valor?, dir?: 'up'|'down', ticker?, logo?, lado?: 'cima'|'baixo' }:
 *               a etiqueta branca presa ao ponto mais perto de t (com a logo do ativo)
 *   inicio, fim as legendas do pé, à esquerda e à direita ("10h", "Fechou às 17h")
 *   rotulo      o que o leitor de tela lê (a linha é uma imagem: diga o resumo do dia)
 *   progresso   que fração da largura a linha ocupa (0 a 1; padrão .96, como no quadro:
 *               o pregão em curso desenha até onde chegou)
 *   aoVivo      o ponto do fim pulsa (padrão true)
 *   carregando  esqueleto no lugar da linha (a mesma altura), sem número nenhum
 * A altura é a do contêiner (--nal-h: 137px no computador, 96 no celular); o
 * desenho estica na largura e as etiquetas ficam no lugar em %.
 * SSR: tudo sai do servidor, a conta é a mesma dos dois lados (desenharLinha).
 */
import { desenharLinha, type PontoDaLinha } from '~/utils/moldura'

export interface MarcaDaLinha {
  t: number
  rotulo: string
  valor?: string
  dir?: 'up' | 'down'
  ticker?: string
  logo?: string
  lado?: 'cima' | 'baixo'
}

const props = withDefaults(defineProps<{
  serie: PontoDaLinha[]
  referencia?: number | null
  marcas?: MarcaDaLinha[]
  inicio?: string
  fim?: string
  rotulo: string
  progresso?: number
  aoVivo?: boolean
  carregando?: boolean
}>(), { referencia: null, marcas: () => [], inicio: undefined, fim: undefined, progresso: 0.96, aoVivo: true, carregando: false })

const gid = `nal-${useId()}`
const W = 1000
const H = 172
const desenho = computed(() => (props.carregando ? null : desenharLinha(props.serie, W, H, props.referencia)))
const frac = computed(() => Math.min(1, Math.max(0.05, props.progresso)))

/** em % da caixa inteira (a linha ocupa só `frac` da largura) */
function pos(x: number, y: number) {
  return { left: `${(x / W) * frac.value * 100}%`, top: `${(y / H) * 100}%` }
}
const pontoFinal = computed(() => (desenho.value ? pos(desenho.value.ultimo.x, desenho.value.ultimo.y) : null))
const yRef = computed(() => (desenho.value?.yRef != null ? `${(desenho.value.yRef / H) * 100}%` : null))

const marcasNaLinha = computed(() => {
  const d = desenho.value
  if (!d) return []
  const pts = props.serie
  return props.marcas.map((m) => {
    let perto = pts[0]!
    for (const p of pts) if (Math.abs(p.t - m.t) < Math.abs(perto.t - m.t)) perto = p
    const c = d.xy(perto)
    const x = c.x / W
    return { ...m, estilo: pos(c.x, c.y), lado: m.lado ?? (c.y < H / 2 ? 'cima' : 'baixo'), atraso: `${(0.6 + 2.4 * x * frac.value).toFixed(2)}s` }
  })
})
</script>

<template>
  <div class="nal">
    <div class="nal__caixa">
      <template v-if="desenho">
        <div v-if="yRef" class="nal__ref" :style="{ top: yRef }" aria-hidden="true" />
        <div class="nal__desenho nu-t4-draw" :style="{ width: `${frac * 100}%` }">
          <svg :viewBox.attr="`0 0 ${W} ${H}`" preserveAspectRatio="none" role="img" :aria-label="rotulo">
            <defs>
              <linearGradient :id="gid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#FFFFFF" stop-opacity=".10" /><stop offset="1" stop-color="#FFFFFF" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path :d="desenho.area" :fill="`url(#${gid})`" />
            <path :d="desenho.linha" fill="none" stroke="#FFFFFF" stroke-width="2.75" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
          </svg>
        </div>
        <div
          v-if="frac < 1" class="nal__cauda nu-t4-fade" aria-hidden="true"
          :style="{ left: `${frac * 100}%`, top: pontoFinal!.top, width: `${Math.min(4.2, (1 - frac) * 100)}%` }"
        />
        <span
          v-for="m in marcasNaLinha" :key="`${m.t}-${m.rotulo}`" class="nal__marca" :class="[`nal__marca--${m.lado}`, m.dir ? `nal__marca--${m.dir}` : '']"
          :style="m.estilo"
        >
          <span class="nal__ponto nu-t4-pop" :style="{ animationDelay: m.atraso }" aria-hidden="true" />
          <span class="nal__etiqueta nu-t4-pop" :style="{ animationDelay: m.atraso }">
            <ChatLogoDoAtivo v-if="m.ticker || m.logo" :ticker="m.ticker ?? m.rotulo" :src="m.logo" :tamanho="18" :raio="5" class="nal__logo" />
            {{ m.rotulo }}<span v-if="m.valor" class="nal__valor">{{ m.valor }}</span>
          </span>
        </span>
        <template v-if="pontoFinal">
          <span v-if="aoVivo" class="nal__pulso nu-t4-pulse" :style="pontoFinal" aria-hidden="true" />
          <span class="nal__fim nu-t4-pop" :style="{ ...pontoFinal, animationDelay: '3s' }" aria-hidden="true" />
        </template>
      </template>
      <div v-else class="nal__esq" aria-hidden="true" />
    </div>
    <div v-if="inicio || props.fim" class="nal__pe nu-t4-in" style="animation-delay: .6s">
      <span>{{ inicio }}</span><span>{{ props.fim }}</span>
    </div>
  </div>
</template>

<style scoped>
.nal { --nal-h: 137px; position: relative; }
.nal__caixa { position: relative; height: var(--nal-h); }
.nal__ref { position: absolute; left: 0; right: 0; height: 0; border-top: 1.5px dashed var(--nu-azul-tracejada); }
.nal__desenho { position: absolute; left: 0; top: 0; bottom: 0; }
.nal__desenho svg { display: block; width: 100%; height: 100%; overflow: visible; }
.nal__cauda { position: absolute; height: 1.5px; margin-top: -0.75px; background: linear-gradient(90deg, rgba(255, 255, 255, .55), rgba(255, 255, 255, 0)); animation-delay: 3s; }
.nal__marca { position: absolute; width: 0; height: 0; }
.nal__ponto {
  position: absolute; left: -5px; top: -5px; width: 10px; height: 10px; box-sizing: border-box; border-radius: 50%;
  background: var(--nu-white); border: 2px solid var(--nu-white); box-shadow: 0 0 0 3px rgba(255, 255, 255, .28);
}
.nal__marca--up .nal__ponto { border-color: var(--nu-green-text); }
.nal__marca--down .nal__ponto { border-color: var(--nu-red-text); }
.nal__etiqueta {
  /* centrada pelo `translate` (propriedade própria): o pop de entrada anima o `transform` sem desfazer o centro */
  position: absolute; left: 0; translate: -50% 0; display: flex; align-items: center; gap: 6px; padding: 5px 12px; white-space: nowrap;
  border-radius: var(--nu-r-pill); background: var(--nu-white); box-shadow: var(--nu-azul-sombra-etiqueta);
  font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-ink);
}
.nal__marca--cima .nal__etiqueta { bottom: 11px; }
.nal__marca--baixo .nal__etiqueta { top: 9px; }
.nal__logo { margin-left: -4px; }
.nal__valor { font-weight: var(--nu-w-medio); }
.nal__marca--up .nal__valor { color: var(--nu-green-text); }
.nal__marca--down .nal__valor { color: var(--nu-red-text); }
.nal__pulso, .nal__fim { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: var(--nu-white); }
.nal__fim { box-shadow: var(--nu-azul-ponto-brilho); }
.nal__esq {
  position: absolute; left: 0; right: 4%; top: 42%; height: 2px; border-radius: 2px;
  background: linear-gradient(90deg, rgba(255, 255, 255, .08), rgba(255, 255, 255, .3), rgba(255, 255, 255, .08));
  background-size: 200% 100%; animation: nal-brilho 1.6s ease-in-out infinite;
}
@keyframes nal-brilho { from { background-position: 100% 0; } to { background-position: -100% 0; } }
.nal__pe {
  display: flex; justify-content: space-between; margin-top: 8px; padding: 0 var(--naz-g, 20px);
  font-size: 12px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio);
}
@media (max-width: 1023px) {
  .nal { --nal-h: 96px; }
  .nal__etiqueta { padding: 3px 9px; font-size: 11px; }
  .nal__pe { font-size: 11px; }
}
@media (prefers-reduced-motion: reduce) { .nal__esq { animation: none; } }
</style>
