<script setup lang="ts">
/**
 * O topo azul dos rankings (R1Rankings e R1Rankings_cel, 07/12/2026; o
 * "43,7%" gigante e a régua vieram do T5Rankings): a trilha "Rankings ›
 * Dividend yield", o H1 da página em 21px, o número do 1º da lista, a logo e
 * a frase que diz o que o número é, e a régua com os papéis da lista.
 *
 * O H1 é o de sempre de cada página (contrato de SEO); o número gigante é um
 * <p> com aria-label. Sem lista (API fora, carregando), o número e a régua
 * saem e fica o esqueleto do tamanho deles: o azul não pula quando a lista chega.
 *
 * Os botões do topo são os do topo da moldura: o visitante vê "Entrar" e
 * "Criar conta grátis" (que abre o quiz, de=topo); a conta sem assinatura,
 * "Conectar meus bancos" (o muro da /carteira); quem assina, nada.
 */
import type { PartesDoNumero } from '~/utils/rankingCalmo'

const props = defineProps<{
  /** o aria-label da seção */
  rotulo: string
  /** a trilha: o último é a página (sem link) */
  trilha: { rotulo: string; to?: string }[]
  /** o H1 da página, como sempre foi */
  titulo: string
  /** o número do 1º, em pedaços (null = sem lista) */
  numero: PartesDoNumero | null
  /** o que o leitor de tela lê no lugar do número */
  rotuloNumero?: string
  /** a logo ao lado da frase (ticker do 1º); sem ticker, sem logo */
  logo?: string | null
  frase?: string | null
  /** a régua (sem ela, o azul termina no número) */
  regua?: {
    valores: number[]
    formato: (v: number) => string
    etiqueta: string
    etiquetaCurta?: string
    faixa?: { de: number; rotulo: string } | null
    rotulo: string
    incluir?: number[]
  } | null
  /** a lista ainda está chegando (navegação no cliente) */
  carregando?: boolean
}>()

const { perfil } = useMoldura()
const temNumero = computed(() => !!props.numero)
</script>

<template>
  <NuAzul :rotulo="rotulo" :encaixe="false" class="raz">
    <template #linha-topo>
      <nav aria-label="Você está em" class="raz__trilha">
        <template v-for="(t, i) in trilha" :key="t.rotulo">
          <span v-if="i > 0" aria-hidden="true" class="raz__seta"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7l5 5-5 5" /></svg></span>
          <NuxtLink v-if="t.to" :to="t.to">{{ t.rotulo }}</NuxtLink>
          <span v-else aria-current="page" class="raz__aqui">{{ t.rotulo }}</span>
        </template>
      </nav>
    </template>
    <template #acoes>
      <template v-if="perfil === 'visitante'">
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <NuxtLink v-else-if="perfil === 'conta'" to="/carteira" class="naz-botao naz-botao--branco">Conectar meus bancos</NuxtLink>
    </template>

    <h1 class="raz__h1 nu-t4-in">{{ titulo }}</h1>

    <div v-if="temNumero" class="raz__linha">
      <p class="raz__numero nu-t4-num" :aria-label="rotuloNumero">
        <span aria-hidden="true" class="raz__fila">
          <span v-if="numero!.sinal" class="raz__sinal" :class="`raz__sinal--${numero!.tom}`">{{ numero!.sinal }}</span>
          <span v-if="numero!.moeda" class="raz__moeda">{{ numero!.moeda }}</span>
          <span class="raz__valor">{{ numero!.valor }}</span>
          <span v-if="numero!.sufixo" class="raz__sufixo" :class="{ 'raz__sufixo--longo': numero!.sufixo.trim().length > 2 }">{{ numero!.sufixo }}</span>
        </span>
      </p>
      <span v-if="logo" class="raz__logo-cel nu-t4-in" style="animation-delay: .3s">
        <NuAssetLogo class="raz__logo" :ticker="logo" :letter="logo.charAt(0)" tile-bg="var(--nu-white)" tile-fg="var(--nu-ink)" :size="52" :radius="14" />
      </span>
      <div v-if="frase" class="raz__lado nu-t4-in" style="animation-delay: .3s">
        <span v-if="logo" class="raz__logo-pc">
          <NuAssetLogo class="raz__logo" :ticker="logo" :letter="logo.charAt(0)" tile-bg="var(--nu-white)" tile-fg="var(--nu-ink)" :size="80" :radius="22" />
        </span>
        <p class="raz__frase">{{ frase }}</p>
      </div>
    </div>
    <!-- a lista chegando (ou fora do ar): o esqueleto no lugar do número, da frase e da régua -->
    <div v-else-if="carregando" class="raz__linha raz__linha--esqueleto" aria-hidden="true">
      <span class="raz__sk raz__sk--numero" />
      <span class="raz__sk raz__sk--frase" />
    </div>

    <div v-if="regua && regua.valores.length > 1" class="raz__regua">
      <RankRegua v-bind="regua" />
    </div>
    <div v-else-if="carregando" class="raz__regua" aria-hidden="true"><span class="raz__sk raz__sk--regua" /></div>
    <slot />
  </NuAzul>
</template>

<style scoped>
/* o quadro: o azul termina 30px depois da régua, sem a conversa encaixada */
.raz :deep(.naz__dentro) { padding-bottom: 0; }
.raz.naz:not(.naz--encaixe) { padding-bottom: 30px; }
.raz__trilha { display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
.raz__trilha :deep(a) { min-height: 32px; display: inline-flex; align-items: center; }
.raz__seta { display: flex; color: var(--nu-blue-soft); }
.raz__aqui { color: var(--nu-white); }
.raz__h1 { margin: 26px 0 0; font-size: 21px; font-weight: var(--nu-w-forte); letter-spacing: -0.015em; line-height: 1.25; color: var(--nu-white); text-wrap: balance; }

.raz__linha { position: relative; display: flex; align-items: center; gap: 36px; margin-top: 30px; }
.raz__numero { margin: 0; flex: none; font-size: clamp(76px, 11.7vw, 168px); font-weight: var(--nu-w-display); color: var(--nu-white); }
.raz__fila { display: flex; align-items: flex-start; line-height: .86; text-shadow: var(--nu-azul-sombra-numero); white-space: nowrap; }
.raz__valor { letter-spacing: -0.04em; }
.raz__sufixo { font-size: .405em; letter-spacing: -0.03em; margin: .071em 0 0 .036em; white-space: pre; }
.raz__sufixo--longo { font-size: .26em; margin-top: .14em; letter-spacing: -0.02em; }
.raz__moeda { font-size: .333em; letter-spacing: -0.03em; margin: .109em .077em 0 0; }
.raz__sinal { font-size: .32em; margin: .109em .026em 0 0; }
.raz__sinal--alta { color: var(--nu-azul-alta); }
.raz__sinal--queda { color: var(--nu-azul-queda); }
.raz__lado { flex: 1; min-width: 0; display: flex; align-items: center; gap: 22px; }
.raz__logo { flex: none; box-shadow: 0 0 0 1px color-mix(in srgb, var(--nu-white) 40%, transparent), var(--nu-azul-sombra-etiqueta); }
.raz__logo-cel { display: none; }
.raz__logo-pc, .raz__logo-cel { flex: none; line-height: 0; }
.raz__frase { margin: 0; font-size: clamp(19px, 2vw, 29px); line-height: 1.22; font-weight: var(--nu-w-texto); letter-spacing: -0.025em; color: var(--nu-white); text-wrap: pretty; }
.raz__regua { margin-top: 38px; }

/* o esqueleto sobre o azul: blocos brancos translúcidos, sem spinner */
.raz__sk { display: block; border-radius: 16px; background: color-mix(in srgb, var(--nu-white) 14%, transparent); animation: nu-fade 1.2s var(--nu-ease-cor) infinite alternate; }
.raz__sk--numero { width: min(320px, 60%); height: clamp(66px, 10vw, 146px); }
.raz__sk--frase { flex: 1; height: 72px; max-width: 520px; }
.raz__sk--regua { height: 100px; }

@media (max-width: 1023px) {
  .raz__h1 { margin-top: 0; font-size: 16px; line-height: 1.3; letter-spacing: -0.01em; }
  .raz__linha { flex-wrap: wrap; gap: 14px; margin-top: 20px; }
  .raz__numero { font-size: 76px; }
  .raz__numero .raz__valor { letter-spacing: -0.045em; }
  .raz__logo-cel { display: block; margin-left: auto; }
  .raz__logo-pc { display: none; }
  .raz__lado { flex: 1 1 100%; }
  .raz__frase { font-size: 19px; line-height: 1.28; letter-spacing: -0.015em; }
  .raz__regua { margin-top: 22px; }
  .raz.naz:not(.naz--encaixe) { padding-bottom: 22px; }
  .raz__sk--regua { height: 88px; }
}
@media (prefers-reduced-motion: reduce) { .raz__sk { animation: none; } }
</style>
