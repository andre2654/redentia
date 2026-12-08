<script setup lang="ts">
// A coluna da direita das perguntas no /asset (A1Ativo, 07/12/2026): as
// empresas do mesmo setor (os pares do useAcao, com o mesmo H2 de antes,
// "Outras empresas do setor energia.") e o link para o setor. O "Veja também"
// vem logo abaixo, pelo AtivoVejaTambem.
// Segunda passada (08/12/2026): cada empresa é a NuLinhaLink da base (logo, ticker · nome,
// chevron), o "Ver o setor" é a .nu-secao__mais; o título fica H2 (texto igual), na escala de bloco.
import type { AcaoParesVM } from '~/types/acao'

const props = defineProps<{ pares: AcaoParesVM }>()
const setor = computed(() => props.pares.setor.nome.toLowerCase())
</script>

<template>
  <div v-contexto-chat="{ id: `pares:${pares.setor.nome}`, tipo: 'secao', rotulo: rotuloCurto(`Setor ${pares.setor.nome}`) }" class="ala">
    <h2 class="ala__h2">Outras empresas do setor {{ setor }}.</h2>
    <ul class="ala__lista">
      <li v-for="p in pares.itens" :key="p.ticker">
        <NuLinhaLink :to="`/asset/${p.ticker}`" :rotulo="p.ticker" :apoio="p.nome">
          <template #icone><NuAssetLogo :ticker="p.ticker" :letter="p.ticker.charAt(0)" tile-bg="var(--nu-tile-blue-bg)" tile-fg="var(--nu-blue-deep)" :size="28" :radius="8" decorativo /></template>
        </NuLinhaLink>
      </li>
    </ul>
    <NuxtLink :to="pares.setor.href" class="nu-secao__mais nu-secao__mais--p ala__setor">Ver o setor {{ setor }} completo</NuxtLink>
  </div>
</template>

<style scoped>
.ala { display: flex; flex-direction: column; }
.ala__h2 { margin: 0 0 8px; font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; color: var(--nu-ink); }
.ala__lista { list-style: none; margin: 0; padding: 0; border-bottom: 1px solid var(--nu-cartao-fio); }
.ala__setor { align-self: flex-start; margin-top: 6px; }
/* o logo do papel no lugar do ícone de 16: a casa cresce para 28 */
.ala :deep(.nll__ic) { width: 28px; }
</style>
