<script setup lang="ts">
/**
 * O topo azul curto das páginas de mercado sem esboço próprio (setores,
 * segmentos, FIIs, gráficos; repasse da identidade, 07/12/2026). É o azul do
 * RankAzul sem o número gigante: a trilha e os botões da moldura na linha de
 * cima, o H1 de sempre da página (o mesmo texto, agora em 44px 500 branco) e o
 * texto de apoio embaixo. O que a página tiver de número entra no slot, na
 * fileira de baixo.
 *
 * O H1 é da página (contrato de SEO): `titulo` é o texto exato de antes.
 * Botões: os do topo da moldura (visitante: Entrar e Criar conta grátis, que
 * abre o quiz; conta sem assinatura: Conectar meus bancos; quem assina, nada).
 */
withDefaults(defineProps<{
  /** o aria-label da seção */
  rotulo: string
  /** a trilha: o último é a página (sem link) */
  trilha: { rotulo: string; to?: string }[]
  /** o H1 da página, como sempre foi */
  titulo: string
  /** o texto de apoio embaixo do H1 */
  lead?: string
}>(), { lead: undefined })

const { perfil } = useMoldura()
</script>

<template>
  <NuAzul :rotulo="rotulo" :encaixe="false" class="maz">
    <template #linha-topo>
      <nav aria-label="Você está em" class="maz__trilha">
        <template v-for="(t, i) in trilha" :key="t.rotulo">
          <span v-if="i > 0" aria-hidden="true" class="maz__seta"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7l5 5-5 5" /></svg></span>
          <NuxtLink v-if="t.to" :to="t.to">{{ t.rotulo }}</NuxtLink>
          <span v-else aria-current="page" class="maz__aqui">{{ t.rotulo }}</span>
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

    <h1 class="maz__h1 nu-t4-in">{{ titulo }}</h1>
    <p v-if="lead || $slots.lead" class="maz__lead nu-t4-in" style="animation-delay: .15s"><slot name="lead">{{ lead }}</slot></p>
    <div v-if="$slots.default" class="maz__mais nu-t4-in" style="animation-delay: .3s"><slot /></div>
  </NuAzul>
</template>

<style scoped>
.maz :deep(.naz__dentro) { padding-bottom: 0; }
.maz.naz:not(.naz--encaixe) { padding-bottom: 40px; }
.maz__trilha { display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
.maz__trilha :deep(a) { min-height: 32px; display: inline-flex; align-items: center; }
.maz__seta { display: flex; color: var(--nu-blue-soft); }
.maz__aqui { color: var(--nu-white); }
.maz__h1 { margin: 30px 0 0; max-width: 18ch; color: var(--nu-white); font-size: clamp(34px, 4.1cqi, 44px); font-weight: var(--nu-w-medio); letter-spacing: -0.035em; line-height: 1.05; text-wrap: balance; text-shadow: var(--nu-azul-sombra-numero); }
.maz__lead { margin: 14px 0 0; max-width: 62ch; color: var(--nu-azul-apoio); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.55; text-wrap: pretty; }
.maz__lead :deep(a) { color: var(--nu-white); text-decoration: underline; text-underline-offset: 3px; }
.maz__mais { margin-top: 28px; }
@media (max-width: 1023px) {
  .maz__h1 { margin-top: 6px; font-size: 32px; }
  .maz__lead { font-size: 15.5px; }
  .maz.naz:not(.naz--encaixe) { padding-bottom: 28px; }
  .maz__mais { margin-top: 20px; }
}
</style>
