<script setup lang="ts">
defineProps<{ rankings?: boolean; inicio?: boolean; retorno?: string }>()
</script>

<template>
  <section class="cto">
    <NuxtLink :to="inicio ? '/' : rankings ? (retorno || '/rankings') : '/calculadoras'" class="cto__voltar nu-eyebrow">
      <svg class="cto__seta" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
      <MarcaCorte />
      <span>{{ inicio ? 'Início' : rankings ? 'Rankings' : 'Calculadoras' }}</span>
    </NuxtLink>
    <h1 class="cto__h1"><slot /></h1>
  </section>
</template>

<style scoped>
.cto {
  background: var(--nu-page); text-align: left;
  padding: clamp(16px, 2.2vw, 26px) max(clamp(16px, 5.5vw, 80px), calc((100% - 1240px) / 2)) 0;
  animation: nu-fade .5s ease both;
}
.cto__voltar { width: fit-content; min-height: 44px; text-align: left; }
.cto__voltar:hover { color: var(--nu-ink); }
.cto__seta { flex: none; margin-right: -4px; color: var(--nu-gray); transition: transform .25s var(--nu-ease-saida); }
.cto__voltar:hover .cto__seta { transform: translateX(-3px); }
.cto__h1 {
  margin: 8px 0 0; color: var(--nu-hn-tinta);
  font: 300 clamp(35px, 4.3vw, 60px)/1.04 var(--nu-hn-serifa); letter-spacing: -.025em;
  text-wrap: balance;
}
@media (max-width: 640px) { .cto { padding-top: 8px; } }
@media (max-width: 600px) {
  .cto__h1 { font-size: clamp(29px, 8vw, 35px); }
}
@media (min-width: 901px) and (max-height: 820px) {
  .cto { padding-top: 8px; }
  .cto__h1 { font-size: 46px; }
}
@media (max-width: 480px) and (max-height: 790px) {
  .cto__h1 { font-size: 30px; margin-top: 0; }
}
</style>
