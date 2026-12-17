<script setup lang="ts">
defineProps<{ titulo: string; texto: string; ocupado: boolean; etapa: string; erro?: boolean; feito?: boolean }>()
</script>

<template>
  <div class="passagem">
    <header>
      <NuTopoMarca :tamanho="28" />
      <NuxtLink to="/institucional/contact">Ajuda <HomeNovaSeta /></NuxtLink>
    </header>
    <main>
      <div class="passagem__etapa">
        <span v-if="ocupado" class="passagem__espera" aria-hidden="true" />
        <svg v-else viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path v-if="erro" d="M12 3a9 9 0 1 0 .01 0M12 7v6m0 3v.25"/>
          <path v-else-if="feito" d="M12 3a9 9 0 1 0 .01 0M8 12l3 3 5-6"/>
          <path v-else d="M12 2.5 20 6v5c0 5-3.3 8.3-8 10.5C7.3 19.3 4 16 4 11V6zM8.5 11.5l2.5 2.6 4.8-5"/>
        </svg>
        {{ etapa }}
      </div>
      <div role="status" aria-atomic="true">
        <h1>{{ titulo }}</h1>
        <p>{{ texto }}</p>
      </div>
      <slot />
    </main>
    <footer><NuxtLink to="/institucional/privacy">Privacidade</NuxtLink><NuxtLink to="/institucional/terms">Termos de uso</NuxtLink></footer>
  </div>
</template>

<style scoped>
.passagem { min-height:100svh; display:flex; flex-direction:column; box-sizing:border-box; color:var(--nu-hn-tinta); background:var(--nu-hn-papel); font:400 16px/1.5 var(--nu-font); }
.passagem::after { content:""; height:clamp(52px,12svh,144px); background:var(--nu-hn-ceu-manha); border-radius:18px 18px 0 0; margin:0 clamp(6px,1vw,16px); }
header,footer { display:flex; align-items:center; gap:22px; font-size:14px; }
header { justify-content:space-between; padding:clamp(14px,3vw,32px) clamp(22px,5vw,88px); }
footer { justify-content:center; padding:10px 0 14px; color:var(--nu-hn-cinza-2); }
a { display:inline-flex; gap:6px; align-items:center; min-height:44px; text-decoration:none; color:inherit; }
a:hover { text-decoration:underline; text-underline-offset:4px; }
header .hn-seta { transform:rotate(-45deg); }
main { width:min(100% - 44px,456px); margin:auto; padding:34px 0; }
.passagem__etapa { display:flex; align-items:center; gap:8px; font-size:15px; color:var(--nu-blue-text); font-weight:600; }
h1 { font:300 clamp(41px,5vw,58px)/1.04 var(--nu-hn-serifa); letter-spacing:-.04em; text-wrap:balance; margin:20px 0 14px; }
p { margin:0 0 26px; font-size:clamp(16px,2vw,18px); color:var(--nu-hn-cinza-2); text-wrap:pretty; }
main :deep(.nbs) { border-radius:10px; }
.passagem__espera { width:16px; height:16px; border:2px solid var(--nu-line); border-top-color:currentColor; border-radius:50%; animation:giro .8s linear infinite; }
@keyframes giro { to { transform:rotate(1turn) } }
@media (prefers-reduced-motion:reduce) { .passagem__espera { animation:none } }
</style>
