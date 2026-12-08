<script setup lang="ts">
// Lista de ações com dividendos. Cada linha leva a /dividendos/{T} e /asset/{T}.
// O número já vem formatado. Sem dado, o slot não chama este componente.
//
// Repasse da identidade (07/12/2026): a lista é a tabela calma do canvas, um
// cartão branco só com uma linha por ação e o fio creme entre elas (no lugar
// de cem cartões creme empilhados). Todas as linhas saem no HTML do servidor;
// a tela mostra as 20 primeiras e abre o resto num toque, como o RankCalma.
import type { LinhaAcaoDividendo } from '~/utils/acoesDividendos'

const props = defineProps<{
  itens: LinhaAcaoDividendo[]
}>()

const VISIVEIS = 20
const aberta = ref(false)
const temMais = computed(() => props.itens.length > VISIVEIS)
const id = useId()
</script>

<template>
  <div v-if="itens.length" class="adl-cartao">
    <ol :id="`${id}-lista`" class="adl" :class="{ 'adl--curta': temMais && !aberta }">
      <li v-for="item in itens" :key="item.ticker" class="adl__item">
        <div class="adl__quem">
          <span class="adl__pos">{{ item.pos }}</span>
          <NuxtLink :to="`/asset/${item.ticker}`" class="adl__nome">
            <NuAssetLogo :ticker="item.ticker" :letter="item.ticker.charAt(0)" tile-bg="var(--nu-page)" tile-fg="var(--nu-ink)" :size="36" :radius="10" />
            <span>
              <span class="adl__ticker">{{ item.ticker }}</span>
              <span class="adl__empresa">{{ item.nome }}</span>
              <span v-if="item.pregao" class="adl__pregao">Pregão {{ item.pregao }}</span>
            </span>
          </NuxtLink>
        </div>
        <dl class="adl__nums">
          <div>
            <dt>DY 12 meses</dt>
            <dd class="adl__dy">{{ item.dyTexto ?? '—' }}</dd>
          </div>
          <div>
            <dt>Último pagamento</dt>
            <dd>{{ item.ultimoTexto ?? '—' }}</dd>
          </div>
          <div>
            <dt>Meses com pagamento</dt>
            <dd>{{ item.mesesTexto }}</dd>
          </div>
          <div>
            <dt>Setor</dt>
            <dd>{{ item.setor ?? '—' }}</dd>
          </div>
        </dl>
        <nav class="adl__ir" :aria-label="`Páginas de ${item.ticker}`">
          <NuxtLink :to="`/dividendos/${item.ticker}`">Dividendos</NuxtLink>
          <NuxtLink :to="`/asset/${item.ticker}`">Ativo</NuxtLink>
        </nav>
      </li>
    </ol>
    <div v-if="temMais" class="adl__pe">
      <button type="button" class="nu-secao__mais adl__ver" :aria-expanded="aberta" :aria-controls="`${id}-lista`" @click="aberta = !aberta">
        {{ aberta ? `Ver só as ${VISIVEIS} primeiras` : `Ver as ${itens.length} ações` }}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.adl-cartao {
  margin-top: 20px; width: 100%;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); overflow: hidden;
}
.adl { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.adl--curta > .adl__item:nth-child(n+21) { display: none; }
.adl__item {
  display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.6fr); gap: 2px 24px;
  align-items: center; min-width: 0; padding: 16px 24px;
}
.adl__item + .adl__item { border-top: 1px solid var(--nu-cartao-fio); }
.adl__quem { display: flex; align-items: flex-start; gap: 10px; min-width: 0; }
.adl__pos {
  flex: 0 0 auto; width: 1.8em; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio);
  font-variant-numeric: tabular-nums; line-height: 36px;
}
.adl__nome { display: flex; align-items: center; gap: 12px; min-width: 0; color: var(--nu-ink); text-decoration: none; }
.adl__nome > span { display: flex; flex-direction: column; min-width: 0; }
.adl__ticker { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.adl__empresa, .adl__pregao { color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.35; overflow-wrap: anywhere; }
.adl__pregao { font-size: 12.5px; }
.adl__nome:hover .adl__ticker { color: var(--nu-blue-text); }
.adl__nome:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; border-radius: 8px; }
.adl__nums { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px 16px; margin: 0; }
.adl__nums div { min-width: 0; }
.adl__nums dt { color: var(--nu-gray); font-size: 12.5px; font-weight: var(--nu-w-texto); line-height: 1.3; overflow-wrap: anywhere; }
.adl__nums dd { margin: 2px 0 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; line-height: 1.3; overflow-wrap: anywhere; }
.adl__nums .adl__dy { font-size: 16px; }
.adl__ir { display: flex; flex-wrap: wrap; gap: 4px 16px; grid-column: 1 / -1; padding-left: calc(1.8em + 10px); }
.adl__ir a {
  display: inline-flex; align-items: center; min-height: 28px;
  color: var(--nu-blue-text); font-size: 14px; font-weight: var(--nu-w-medio); text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent); text-underline-offset: 3px; line-height: 1.4;
}
.adl__ir a:hover { text-decoration-color: currentColor; }
.adl__ir a:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; border-radius: 4px; }
.adl__pe { padding: 4px 24px 8px; border-top: 1px solid var(--nu-cartao-fio); }
.adl__ver { padding: 0; border: 0; background: none; font-family: inherit; cursor: pointer; }
.adl__ver:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; border-radius: 6px; }
@media (max-width: 900px) {
  .adl__item { grid-template-columns: minmax(0, 1fr); padding: 16px 20px; }
  .adl__nums { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .adl__pe { padding: 4px 20px 8px; }
  .adl__ir a { min-height: 44px; }
}
</style>
