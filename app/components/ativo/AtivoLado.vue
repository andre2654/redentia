<script setup lang="ts">
// A coluna da direita das perguntas no /asset (A1Ativo, 07/12/2026): as
// empresas do mesmo setor (os pares do useAcao, com o mesmo H2 de antes,
// "Outras empresas do setor energia.") e o link para o setor. O "Veja também"
// vem logo abaixo, pelo AtivoVejaTambem.
import type { AcaoParesVM } from '~/types/acao'

const props = defineProps<{ pares: AcaoParesVM }>()
const setor = computed(() => props.pares.setor.nome.toLowerCase())
</script>

<template>
  <div v-contexto-chat="{ id: `pares:${pares.setor.nome}`, tipo: 'secao', rotulo: rotuloCurto(`Setor ${pares.setor.nome}`) }" class="ala">
    <h2 class="ala__h2">Outras empresas do setor {{ setor }}.</h2>
    <ul class="ala__lista">
      <li v-for="p in pares.itens" :key="p.ticker">
        <NuxtLink :to="`/asset/${p.ticker}`" class="ala__item">
          <NuAssetLogo :ticker="p.ticker" :letter="p.ticker.charAt(0)" tile-bg="var(--nu-tile-blue-bg)" tile-fg="var(--nu-blue-deep)" :size="32" :radius="9" />
          <span class="ala__t">{{ p.ticker }}<span class="ala__n"> · {{ p.nome }}</span></span>
          <svg class="ala__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </NuxtLink>
      </li>
    </ul>
    <NuxtLink :to="pares.setor.href" class="ala__setor">Ver o setor {{ setor }} completo<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></NuxtLink>
  </div>
</template>

<style scoped>
.ala { --ala-fio: color-mix(in srgb, var(--nu-lateral-fio) 62%, var(--nu-white)); display: flex; flex-direction: column; }
.ala__h2 { margin: 0 0 12px; font-size: 20px; font-weight: var(--nu-w-texto); letter-spacing: -0.02em; color: var(--nu-ink); }
.ala__lista { list-style: none; margin: 0; padding: 0; border-bottom: 1px solid var(--ala-fio); }
.ala__item { display: flex; align-items: center; gap: 12px; min-height: 52px; border-top: 1px solid var(--ala-fio); color: var(--nu-ink); border-radius: 4px; transition: background-color var(--nu-dur-media) var(--nu-ease-cor); }
.ala__item:hover { background: color-mix(in srgb, var(--nu-white) 60%, transparent); }
.ala__item:hover .ala__t { color: var(--nu-blue-text); }
.ala__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.ala__t { flex: 1; min-width: 0; font-size: 15px; font-weight: var(--nu-w-medio); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.ala__n { font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.ala__seta { flex: none; color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.ala__item:hover .ala__seta { transform: translateX(2px); }
.ala__setor { display: inline-flex; align-items: center; gap: 2px; min-height: 32px; margin-top: 8px; align-self: flex-start; font-size: 14.5px; font-weight: var(--nu-w-medio); color: var(--nu-blue); border-radius: 6px; }
.ala__setor:hover { color: var(--nu-blue-text); }
.ala__setor:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .ala__item, .ala__t, .ala__seta { transition: none; } }
</style>
