<script setup lang="ts">
// O topo azul das páginas irmãs da agenda (/acoes-que-pagam-dividendos,
// /acoes-que-pagam-dividendos-mensais, /jcp), no desenho do D1Dividendos
// (07/12/2026): a trilha e os botões na linha de cima, o H1 da página (o
// mesmo texto de antes), o número da página quando há um número de verdade
// (as ações do ranking, as que pagaram em 10 meses, a retenção do JCP) e,
// ao lado, o subtítulo e os atalhos de antes em pílulas brancas. Logo
// abaixo, a caixa de conversa encaixada. Quem usa declara
// definePageMeta({ azul: true, conversaPropria: true }).
defineProps<{
  rotulo: string
  trilha: { rotulo: string, to?: string }[]
  titulo: string
  subtitulo?: string
  /** o número grande, já formatado; sem ele o H1 sobe de tamanho */
  numero?: { valor: string, sufixo?: string, legenda: string } | null
  atalhos?: { to: string, rotulo: string }[]
  conversa: { exemplos: string[], sugestoes: { texto: string, icone?: 'calendario' | 'mercado' | 'rankings' | 'calculadoras' | 'guias' }[] }
}>()

const { perfil } = useMoldura()
</script>

<template>
  <div>
    <NuAzul :rotulo="rotulo" topo-no-celular>
      <template #linha-topo>
        <nav aria-label="Você está em" class="dto__trilha">
          <template v-for="(p, i) in trilha" :key="p.rotulo">
            <svg v-if="i > 0" class="dto__sep" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
            <NuxtLink v-if="p.to" :to="p.to">{{ p.rotulo }}</NuxtLink>
            <span v-else aria-current="page" class="dto__aqui">{{ p.rotulo }}</span>
          </template>
        </nav>
      </template>
      <template v-if="perfil === 'visitante'" #acoes>
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>

      <h1 class="dto__h1 nu-t4-in" :class="{ 'dto__h1--grande': !numero }">{{ titulo }}</h1>
      <div class="dto__grade" :class="{ 'dto__grade--so': !numero }">
        <div v-if="numero" class="dto__numero">
          <NuAzulNumero tag="p" :valor="numero.valor" :sufixo="numero.sufixo" :rotulo="`${numero.valor}${numero.sufixo ?? ''} ${numero.legenda}`" class="dto__num" />
          <p class="dto__legenda nu-t4-in" style="animation-delay: .3s" aria-hidden="true">{{ numero.legenda }}</p>
        </div>
        <div class="dto__lado nu-t4-in" style="animation-delay: .45s">
          <p v-if="subtitulo" class="dto__sub">{{ subtitulo }}</p>
          <slot />
          <nav v-if="atalhos?.length" class="dto__atalhos" aria-label="Atalhos">
            <NuxtLink v-for="a in atalhos" :key="a.to" :to="a.to" class="dto__atalho">
              {{ a.rotulo }}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
            </NuxtLink>
          </nav>
        </div>
      </div>
    </NuAzul>
    <div class="dto__conversa">
      <NuConversa encaixada :contexto="{ rotulo: 'Esta página', icone: 'mercado' }" :exemplos="conversa.exemplos" :sugestoes="conversa.sugestoes" />
    </div>
  </div>
</template>

<style scoped>
.dto__trilha { display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); }
.dto__sep { flex: none; color: var(--nu-blue-soft); }
.dto__aqui { color: var(--nu-white); }
.dto__h1 { margin: 22px 0 0; font-size: 18px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); letter-spacing: -0.005em; line-height: 1.3; }
.dto__h1--grande { margin-top: 28px; max-width: 18ch; font-size: clamp(40px, 5vw, 68px); font-weight: var(--nu-w-medio); color: var(--nu-white); letter-spacing: -0.035em; line-height: 1; }
.dto__grade { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 20px 48px; align-items: end; margin-top: 14px; }
.dto__grade--so { grid-template-columns: minmax(0, 720px); margin-top: 20px; }
.dto__numero { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.dto__num.nan { margin-left: -5px; font-size: clamp(72px, 9.4vw, 136px); font-weight: var(--nu-w-medio); }
.dto__legenda { margin: 0; font-size: 15px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); }
.dto__lado { min-width: 0; padding-bottom: 8px; }
.dto__sub { margin: 0; max-width: 560px; font-size: clamp(17px, 1.6vw, 22px); font-weight: var(--nu-w-medio); letter-spacing: -0.015em; line-height: 1.35; text-wrap: pretty; }
.dto__atalhos { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
.dto__atalho {
  display: inline-flex; align-items: center; gap: 4px; height: 36px; padding: 0 12px 0 14px; border-radius: var(--nu-r-pill);
  border: 1px solid rgba(255, 255, 255, .25); background: rgba(255, 255, 255, .13); color: var(--nu-white);
  font-size: 13.5px; font-weight: var(--nu-w-forte); white-space: nowrap; text-decoration: none;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.dto__atalho:hover { background: var(--nu-white); color: var(--nu-ink); }
.dto__atalho:focus-visible { outline: 3px solid var(--nu-white); outline-offset: 2px; }
.dto__conversa { padding: 0 var(--nu-coluna); }
@media (max-width: 1023px) {
  .dto__trilha { font-size: 13px; }
  .dto__h1 { margin-top: 10px; font-size: 14px; }
  .dto__h1--grande { margin-top: 14px; font-size: 36px; }
  .dto__grade { grid-template-columns: minmax(0, 1fr); margin-top: 8px; }
  .dto__lado { padding-bottom: 0; }
  .dto__sub { font-size: 17px; }
  .dto__atalho { height: 40px; }
}
@media (prefers-reduced-motion: reduce) { .dto__atalho { transition: none; } }
</style>
