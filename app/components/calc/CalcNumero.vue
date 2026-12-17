<script setup lang="ts">
const props = withDefaults(defineProps<{
  legenda: string
  valor: string
  /** colado no número, menor ("/mês") */
  unidade?: string
  comparar?: { nome: string; valor: string }[]
  selo?: string
  /** azul: um fato da conta; ok: chega lá; falta: não chega */
  tom?: 'azul' | 'ok' | 'falta'
  explica?: string
}>(), { tom: 'azul' })

const TOM_DO_SELO = { azul: 'azul', ok: 'verde', falta: 'vermelho' } as const

// A conta e a curva precisam refletir o mesmo valor até durante o arraste.
const moeda = computed(() => props.valor.match(/^(-?R\$)\s*/)?.[1])
const numero = computed(() => props.valor.replace(/^-?R\$\s*/, ''))
const largura = computed(() => {
  const n = numero.value
  const pontuacao = n.match(/[., ]/g)?.length ?? 0
  return Math.max(1, n.length - pontuacao * .55 + (moeda.value ? 1.6 : 0) + (props.unidade?.length ?? 0) * .45)
})
</script>

<template>
  <div v-contexto-chat="{ id: `conta:${legenda}`, tipo: 'grafico', rotulo: rotuloCurto(legenda.replace(/[,:]\s*$/, ''), 30), texto: [`${legenda} ${valor}${unidade ?? ''}`, comparar?.map(item => item.nome + ' ' + item.valor).join(', ') ?? selo, explica].filter(Boolean).join('\n') }" class="cnu">
    <p class="cnu__legenda">{{ legenda }}</p>
    <p class="cnu__valor" :style="{ '--largura': largura }">
      <span v-if="moeda" class="cnu__moeda">{{ moeda }} </span>{{ numero }}<span v-if="unidade" class="cnu__unidade">{{ unidade }}</span>
    </p>
    <p v-if="comparar" class="cnu__comparacao">
      <span v-for="item in comparar" :key="item.nome">{{ item.nome }} <strong>{{ item.valor }}</strong></span>
    </p>
    <NuSelo v-else-if="selo" sobre="escuro" class="cnu__selo" :tom="TOM_DO_SELO[tom]">{{ selo }}</NuSelo>
    <p v-if="explica" class="cnu__explica">{{ explica }}</p>
    <slot />
  </div>
</template>

<style scoped>
.cnu { container-type: inline-size; }
.cnu__legenda { margin: 0; color: #e1e8ff; font-size: clamp(15px,1.25vw,18px); font-weight: 450; }
.cnu__valor {
  margin: 10px 0 0; font: 300 min(21cqi,98px,calc(159cqi / var(--largura)))/1.04 var(--nu-hn-serifa);
  font-variant-numeric: tabular-nums lining-nums; letter-spacing: -.045em; overflow-wrap: anywhere;
}
.cnu__moeda { vertical-align: top; line-height: 1.42; margin-right: .14em; }
.cnu__moeda, .cnu__unidade { font-size: .45em; letter-spacing: -.03em; color: #d5dff7; }
.cnu__unidade { margin-left: .1em; }
.cnu__selo { margin-top: 9px; max-width: 100%; height: auto; min-height: 28px; padding-block: 5px; line-height: 1.3; white-space: normal; }
.cnu__explica { margin: 10px 0 0; max-width: 52ch; color: #cbd6f2; font-size: 15px; line-height: 1.45; }
.cnu__comparacao {
  display: flex; flex-wrap: wrap; gap: 5px 14px; margin: 9px 0 0; color: #c6d7ff;
  font-size: clamp(14px,1.22vw,17px); line-height: 1.45; font-variant-numeric: tabular-nums;
}
.cnu__comparacao span { overflow-wrap: anywhere; }
.cnu__comparacao strong { color: #fff; font-weight: 550; }
@container (min-width: 440px) {
  .cnu__comparacao span + span { border-left: 1px solid #c6d7ff50; padding-left: 14px; }
}
@container (max-width: 365px) {
  .cnu__explica { font-size: 14px; }
  .cnu__comparacao { column-gap: 10px; }
}
@container (max-width: 320px) {
  .cnu__comparacao { display: grid; gap: 2px; }
}
</style>
