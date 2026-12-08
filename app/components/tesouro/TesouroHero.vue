<script setup lang="ts">
// O topo do detalhe do título (/tesouro/[slug]).
// Segunda passada (08/12/2026): era a única página de mercado sem topo azul
// (creme, a bandeirinha e "TESOURO DIRETO · IPCA+" em caixa alta). Agora é o
// NuAzul de número gigante, como o TopoAzul do ativo: a migalha no alto (o
// BreadcrumbList da página: Início › Tesouro Direto › o título), o H1 de sempre
// (o nome do título, o mesmo texto e nível) e a TAXA como o número, porque a
// taxa é o "preço" de um título público. Ao lado do número: o indexador, o
// vencimento e o prazo, em texto. Tudo sai no HTML do servidor.
import type { TesouroHeroVM } from '~/types/tesouro'

defineProps<{ hero: TesouroHeroVM }>()
const { perfil } = useMoldura()
</script>

<template>
  <NuAzul :rotulo="hero.name" compacto :encaixe="false" topo-no-celular class="thr">
    <template #linha-topo>
      <NuMigalha sobre="azul" :itens="[{ rotulo: 'Início', to: '/' }, { rotulo: 'Tesouro Direto', to: '/tesouro' }, { rotulo: hero.name }]" />
    </template>
    <template #acoes>
      <template v-if="perfil === 'visitante'">
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <NuxtLink v-else-if="perfil === 'conta'" to="/carteira" class="naz-botao naz-botao--branco">Conectar meus bancos</NuxtLink>
    </template>

    <template #numero>
      <div v-contexto-chat="{ id: `tesouro-hero:${hero.name}`, tipo: 'ativo', rotulo: rotuloCurto(hero.name) }" class="thr__num">
        <h1 class="thr__h1 nu-t4-in">{{ hero.name }}</h1>
        <NuAzulNumero
          tag="p" :valor="hero.rateHero"
          :rotulo="`Taxa de hoje: ${hero.rateHero}${hero.rateSuffix ? ` ${hero.rateSuffix}` : ''}`"
          :maximo="88" :minimo="40" class="thr__taxa"
        />
        <p v-if="hero.rateSuffix" class="thr__sufixo" aria-hidden="true">{{ hero.rateSuffix }}</p>
      </div>
    </template>

    <template #lado>
      <dl class="thr__lado">
        <div><dt>Indexador</dt><dd>{{ hero.indexerShort }}</dd></div>
        <div><dt>Vencimento</dt><dd>{{ hero.maturityLine }}<span v-if="hero.horizonLine" class="thr__prazo">{{ hero.horizonLine }}</span></dd></div>
      </dl>
    </template>
  </NuAzul>
</template>

<style scoped>
.thr__num { display: flex; flex-direction: column; min-width: 0; }
.thr__h1 { margin: 4px 0 0; color: var(--nu-white); font-size: clamp(22px, 2.6cqi, 28px); font-weight: var(--nu-w-medio); letter-spacing: -0.02em; line-height: 1.2; }
.thr__taxa { margin-top: 14px; white-space: nowrap; }
.thr__sufixo { margin: 10px 0 0; color: var(--nu-azul-apoio); font-size: 15px; font-weight: var(--nu-w-medio); }
.thr__lado { width: min(340px, 34cqi); max-width: 100%; margin: 0 0 6px; display: flex; flex-direction: column; }
.thr__lado > div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px 0; border-top: 1px solid color-mix(in srgb, var(--nu-white) 22%, transparent); }
.thr__lado > div:first-child { border-top: 0; padding-top: 0; }
.thr__lado dt { color: var(--nu-azul-apoio); font-size: 14px; font-weight: var(--nu-w-medio); }
.thr__lado dd { margin: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 2px; color: var(--nu-white); font-size: 16px; font-weight: var(--nu-w-medio); text-align: right; font-variant-numeric: tabular-nums; }
.thr__prazo { color: var(--nu-azul-apoio); font-size: 13.5px; font-weight: var(--nu-w-texto); }
@media (max-width: 1023px) {
  .thr__h1 { font-size: 22px; }
  .thr__lado { width: 100%; margin-top: 8px; }
}
</style>
