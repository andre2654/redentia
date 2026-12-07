<script setup lang="ts">
/**
 * A régua dos papéis do ranking, dentro do azul (R1Rankings, 07/12/2026):
 * cada papel é um tracinho na posição do número dele; o 1º é o traço alto e
 * branco, com a etiqueta "Riachuelo, 1º · 43,7%". Uma faixa listrada pode
 * marcar a zona que pede cuidado (o DY acima de 12%).
 *
 * Tudo sai no HTML do servidor, em porcentagem da largura (a régua acompanha
 * a coluna). O movimento é o do quadro: os traços sobem do menor para o maior,
 * o do 1º por último, depois a faixa e as etiquetas. Para com movimento reduzido.
 *
 * Props
 *   valores    os números da lista, na ordem do ranking (o 1º primeiro)
 *   formato    escreve as marcas do pé (0%, 15%…)
 *   etiqueta   a etiqueta do 1º (etiquetaCurta: a do celular)
 *   faixa      { de, rotulo }: a zona listrada a partir de `de`
 *   rotulo     o resumo para leitor de tela
 *   incluir    valores que a escala cobre além da lista (o 100 da nota)
 */
const props = defineProps<{
  valores: number[]
  formato: (v: number) => string
  etiqueta: string
  /** a etiqueta no celular, mais curta ("Riachuelo · 43,7%") */
  etiquetaCurta?: string
  faixa?: { de: number; rotulo: string } | null
  rotulo: string
  /** valores que a escala tem de cobrir além da lista (o teto de 100 de uma nota) */
  incluir?: number[]
}>()

const escala = computed(() => escalaDaRegua([...props.valores, ...(props.incluir ?? [])]))
const pct = (v: number) => `${(posicaoNaRegua(v, escala.value) * 100).toFixed(2)}%`

/** os traços, do menor para o maior: o atraso cresce com o número (o 1º chega por último) */
const tracos = computed(() => {
  const lista = props.valores.map((v, i) => ({ v, lider: i === 0 }))
  const ordem = [...lista].sort((a, b) => Math.abs(a.v) - Math.abs(b.v))
  const passo = ordem.length > 1 ? 2.2 / (ordem.length - 1) : 0
  return ordem.map((t, i) => ({ ...t, x: pct(t.v), atraso: `${(0.5 + i * passo).toFixed(2)}s` }))
})
const lider = computed(() => (props.valores.length ? posicaoNaRegua(props.valores[0]!, escala.value) : 0))
const faixaX = computed(() => (props.faixa ? posicaoNaRegua(props.faixa.de, escala.value) : null))
</script>

<template>
  <div class="rrg" role="img" :aria-label="rotulo">
    <template v-if="faixa && faixaX !== null && faixaX < 1">
      <div aria-hidden="true" class="rrg__faixa nu-t4-fade" :style="{ left: `${(faixaX * 100).toFixed(2)}%` }" />
      <span aria-hidden="true" class="rrg__faixa-rotulo nu-t4-pop" :style="{ left: `calc(${(faixaX * 100).toFixed(2)}% + 8px)` }">{{ faixa.rotulo }}</span>
    </template>
    <span aria-hidden="true" class="rrg__etiqueta" :class="{ 'rrg__etiqueta--fim': lider > .6 }" :style="lider > .6 ? undefined : { left: `${(lider * 100).toFixed(2)}%` }">
      <span class="nu-t4-pop rrg__longa" style="animation-delay: 3s">{{ etiqueta }}</span>
      <span class="nu-t4-pop rrg__curta" style="animation-delay: 3s">{{ etiquetaCurta || etiqueta }}</span>
    </span>
    <div aria-hidden="true" class="rrg__tracos">
      <span
        v-for="(t, i) in tracos" :key="i" class="rrg__traco" :class="{ 'rrg__traco--lider': t.lider }"
        :style="{ left: t.x, animationDelay: t.atraso }"
      />
    </div>
    <div aria-hidden="true" class="rrg__base" />
    <div aria-hidden="true" class="rrg__marcas">
      <template v-for="(m, i) in escala.marcas" :key="m">
        <span class="rrg__marca" :style="{ left: pct(m) }" />
        <span
          class="rrg__marca-rotulo" :class="{ 'rrg__marca-rotulo--ini': i === 0, 'rrg__marca-rotulo--fim': i === escala.marcas.length - 1 }"
          :style="{ left: pct(m) }"
        >{{ formato(m) }}</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
/* as medidas do quadro: 100px de altura, traços de 48 (o 1º) e 22, a base em 70 */
.rrg { --rrg-alto: 48px; --rrg-baixo: 22px; position: relative; height: 100px; }
.rrg__faixa {
  position: absolute; right: 0; top: 22px; height: 48px; animation-delay: 2.9s;
  border-left: 1px dashed color-mix(in srgb, var(--nu-azul-apoio) 70%, transparent);
  background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--nu-white) 5.5%, transparent) 0 6px, transparent 6px 12px);
}
.rrg__faixa-rotulo {
  position: absolute; top: 0; white-space: nowrap; animation-delay: 3.1s;
  font-size: 13px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio);
}
.rrg__etiqueta { position: absolute; top: 0; white-space: nowrap; font-size: 13px; font-weight: var(--nu-w-forte); color: var(--nu-white); }
.rrg__etiqueta--fim { right: 0; }
.rrg__longa { display: block; }
.rrg__curta { display: none; }
.rrg__tracos { position: absolute; left: 0; right: 0; top: 22px; height: var(--rrg-alto); }
.rrg__traco {
  position: absolute; bottom: 0; width: 1.5px; height: var(--rrg-baixo); margin-left: -.75px; border-radius: 1px;
  background: color-mix(in srgb, var(--nu-white) 42%, transparent);
  transform-origin: 50% 100%; animation: rrg-sobe .5s var(--nu-ease-saida) both;
}
.rrg__traco--lider {
  width: 3px; height: var(--rrg-alto); margin-left: -1.5px; border-radius: 2px; background: var(--nu-white); z-index: 1;
  box-shadow: 0 0 14px 2px color-mix(in srgb, var(--nu-azul-apoio) 60%, transparent);
}
.rrg__base { position: absolute; left: 0; right: 0; top: 70px; height: 1px; background: color-mix(in srgb, var(--nu-azul-apoio) 45%, transparent); }
.rrg__marcas { position: absolute; left: 0; right: 0; top: 82px; }
.rrg__marca { position: absolute; top: -5px; width: 1px; height: 5px; background: color-mix(in srgb, var(--nu-azul-apoio) 60%, transparent); }
.rrg__marca-rotulo {
  position: absolute; top: 0; transform: translateX(-50%); white-space: nowrap;
  font-size: 12px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); font-variant-numeric: tabular-nums;
}
.rrg__marca-rotulo--ini { transform: none; }
.rrg__marca-rotulo--fim { transform: translateX(-100%); }
@keyframes rrg-sobe { from { transform: scaleY(0); opacity: 0; } to { transform: scaleY(1); opacity: 1; } }

/* celular: 88px, traços de 38 e 18, letras de 11,5 (R1Rankings_cel) */
@media (max-width: 1023px) {
  .rrg { --rrg-alto: 38px; --rrg-baixo: 18px; height: 88px; }
  .rrg__faixa { top: 20px; height: 38px; }
  .rrg__faixa-rotulo, .rrg__etiqueta { font-size: 11.5px; }
  .rrg__longa { display: none; }
  .rrg__curta { display: block; }
  .rrg__tracos { top: 20px; }
  .rrg__base { top: 58px; }
  .rrg__marcas { top: 70px; }
}
@media (prefers-reduced-motion: reduce) { .rrg__traco { animation: none; } }
</style>
