<script setup lang="ts">
/**
 * O topo azul curto das páginas de entrada de leitura (repasse de 07/12/2026):
 * /teses, /guias, /noticias, /glossario e /mcp. A mesma linguagem do
 * R1Rankings e do ZHomeVisitante, sem o número gigante: a trilha na linha de
 * cima, os botões do topo (os da moldura), o H1 de sempre da página e o dek
 * numa linha de apoio. Abaixo do azul a página segue no creme, com cartões
 * brancos na régua da coluna.
 *
 * O H1 e o dek são os textos de sempre de cada página (contrato de SEO): o
 * slot #titulo recebe o H1 como era (com o <br> onde havia). O slot default
 * entra depois do dek, dentro do azul (um campo de busca, um botão).
 *
 * Os botões do topo são os do RankAzul: o visitante vê "Entrar" e "Criar conta
 * grátis" (que abre o quiz, de=topo); a conta sem assinatura, "Conectar meus
 * bancos" (o muro da /carteira); quem assina, nada. A página declara
 * definePageMeta({ azul: true }) para o topo fino do celular ir por cima.
 */
defineProps<{
  /** o aria-label da seção */
  rotulo: string
  /** a trilha: o último é a página (sem link) */
  trilha: { rotulo: string; to?: string }[]
  /** o dek de sempre da página (sem ele, o azul termina no H1) */
  dek?: string
}>()

const { perfil } = useMoldura()
</script>

<template>
  <NuAzul :rotulo="rotulo" :encaixe="false" topo-no-celular class="ltp">
    <template #linha-topo>
      <nav aria-label="Você está em" class="ltp__trilha">
        <template v-for="(t, i) in trilha" :key="t.rotulo">
          <span v-if="i > 0" aria-hidden="true" class="ltp__seta"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7l5 5-5 5" /></svg></span>
          <NuxtLink v-if="t.to" :to="t.to">{{ t.rotulo }}</NuxtLink>
          <span v-else aria-current="page" class="ltp__aqui">{{ t.rotulo }}</span>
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

    <h1 class="ltp__h1 nu-t4-num"><slot name="titulo" /></h1>
    <p v-if="dek" class="ltp__dek nu-t4-in" style="animation-delay: .3s">{{ dek }}</p>
    <div v-if="$slots.default" class="ltp__mais nu-t4-in" style="animation-delay: .4s"><slot /></div>
  </NuAzul>
</template>

<style scoped>
/* o azul curto: termina 44px depois do dek, sem a conversa encaixada */
.ltp.naz:not(.naz--encaixe) { padding-bottom: 44px; }
.ltp__trilha { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 14px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); }
.ltp__trilha :deep(a) { min-height: 32px; display: inline-flex; align-items: center; }
.ltp__seta { display: flex; color: var(--nu-blue-soft); }
.ltp__aqui { color: var(--nu-white); }
.ltp__h1 {
  margin: 36px 0 0; max-width: 18ch; color: var(--nu-white);
  font-size: clamp(38px, 6cqi, 64px); font-weight: var(--nu-w-display);
  letter-spacing: -0.04em; line-height: 1.02; text-wrap: balance; text-shadow: var(--nu-azul-sombra-numero);
}
.ltp__dek {
  margin: 18px 0 0; max-width: 620px; color: var(--nu-azul-apoio);
  font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.55; text-wrap: pretty;
}
.ltp__mais { margin-top: 28px; }

@media (max-width: 1023px) {
  .ltp.naz:not(.naz--encaixe) { padding-bottom: 32px; }
  .ltp__h1 { margin-top: 20px; font-size: 38px; }
  .ltp__dek { margin-top: 12px; font-size: 15px; }
  .ltp__mais { margin-top: 20px; }
}
</style>
