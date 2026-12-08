<script setup lang="ts">
/**
 * O seletor do ranking (R1Rankings, 07/12/2026): pílulas que são LINKS de
 * verdade (<a href>) para as páginas de sempre, a da página em carvão, e o
 * "Mais rankings", que abre a lista de todos, por tema. Tudo no HTML do
 * servidor: o <details> fechado também leva os links (o Google os segue).
 *
 * Segunda passada (08/12/2026): as pílulas são o NuFiltro da base (como="link",
 * a `.nu-pilula--contorno`, a da página em carvão). O "Mais rankings" é a mesma
 * pílula e fica FORA da fileira que rola (no celular a fileira rola de lado e o
 * painel seria cortado por ela), sempre à mão. À direita (slot #lado) mora o
 * filtro de classe da página, quando ela tem (Ações, FIIs, BDRs), na mesma linha.
 *
 *   atual   a chave da página (slug do registry, 'fiis', 'todos'…)
 */
import { RANKINGS, RANKING_TEMAS } from '~/content/rankings/registry'

const props = defineProps<{ atual: string }>()

const pilulas = computed(() => {
  // as opções do NuFiltro: { valor, rotulo, to }
  const fixas = PILULAS_DO_SELETOR.map((p) => ({ valor: p.chave, rotulo: p.rotulo, to: p.to }))
  if (fixas.some((p) => p.valor === props.atual)) return fixas
  const pagina = paginaDoRanking(props.atual)
  return pagina ? [{ valor: props.atual, rotulo: pagina.rotulo, to: pagina.to }, ...fixas] : fixas
})

/** todos os rankings, por tema, mais as páginas soltas */
const grupos = computed(() => [
  ...RANKING_TEMAS.map((tema) => ({
    tema,
    itens: Object.values(RANKINGS).filter((m) => m.tema === tema).map((m) => paginaDoRanking(m.slug)!).filter(Boolean),
  })).filter((g) => g.itens.length),
  { tema: 'Outras listas', itens: ['acoes-que-pagam-dividendos', 'dividendos-mensais', 'agenda', 'fiis', 'small-caps', 'acoes-baratas', 'todos'].map((c) => PAGINAS_SOLTAS[c]!) },
])
const aqui = computed(() => paginaDoRanking(props.atual)?.to ?? null)

/* o "Mais rankings" fecha ao clicar fora e com Esc */
const mais = ref<HTMLDetailsElement | null>(null)
function fora(e: Event) {
  const el = mais.value
  if (el?.open && !el.contains(e.target as Node)) el.open = false
}
function esc(e: KeyboardEvent) {
  const el = mais.value
  if (e.key === 'Escape' && el?.open) { el.open = false; el.querySelector('summary')?.focus() }
}
onMounted(() => { document.addEventListener('click', fora); document.addEventListener('keydown', esc) })
onBeforeUnmount(() => { document.removeEventListener('click', fora); document.removeEventListener('keydown', esc) })
</script>

<template>
  <div class="rsl">
    <nav aria-label="Escolher ranking" class="rsl__nav">
      <NuFiltro como="link" :opcoes="pilulas" :model-value="atual" rotulo="Rankings" class="rsl__rola" />
      <details ref="mais" class="rsl__mais">
        <summary class="nu-pilula nu-pilula--contorno rsl__mais-botao">
          Mais rankings
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <div class="rsl__painel">
          <div v-for="g in grupos" :key="g.tema" class="rsl__grupo">
            <p class="rsl__tema">{{ g.tema }}</p>
            <ul class="rsl__lista">
              <li v-for="it in g.itens" :key="it.to">
                <NuxtLink :to="it.to" class="rsl__item" :aria-current="it.to === aqui ? 'page' : undefined">{{ it.rotulo }}</NuxtLink>
              </li>
            </ul>
          </div>
        </div>
      </details>
    </nav>
    <div v-if="$slots.lado" class="rsl__lado"><slot name="lado" /></div>
  </div>
</template>

<style scoped>
.rsl { display: flex; align-items: center; justify-content: space-between; gap: 12px 16px; flex-wrap: wrap; }
.rsl__nav { display: flex; align-items: center; gap: 8px; min-width: 0; }
.rsl__rola { min-width: 0; }

.rsl__mais { position: relative; flex: none; }
.rsl__mais-botao { gap: 6px; cursor: pointer; list-style: none; }
.rsl__mais-botao::-webkit-details-marker { display: none; }
.rsl__mais-botao svg { transition: transform var(--nu-dur-media) var(--nu-ease-troca); }
.rsl__mais[open] .rsl__mais-botao svg { transform: rotate(180deg); }
/* o painel: a folha da base (raio 24, a sombra de folha), sem cor local */
.rsl__painel {
  position: absolute; z-index: 20; top: calc(100% + 8px); left: 0; width: min(560px, calc(100vw - 40px));
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 24px; padding: 24px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra-folha);
  max-height: min(70vh, 560px); overflow: auto; animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida);
}
.rsl__tema { margin: 0 0 6px; font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-gray); }
.rsl__lista { list-style: none; margin: 0; padding: 0; }
.rsl__item {
  display: flex; align-items: center; min-height: 36px; padding: 0 8px; margin: 0 -8px; border-radius: var(--nu-r-tag);
  font-size: 15px; font-weight: var(--nu-w-texto); color: var(--nu-ink);
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.rsl__item:hover { background: var(--nu-row-hover); color: var(--nu-blue-text); }
.rsl__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.rsl__item[aria-current="page"] { font-weight: var(--nu-w-medio); }
.rsl__lado { flex: none; }

@media (max-width: 1023px) {
  .rsl { flex-direction: column; flex-wrap: nowrap; align-items: stretch; }
  /* a fileira rola de lado (sangra só à esquerda); o "Mais rankings" fica parado à direita */
  .rsl__nav .rsl__rola { flex: 1 1 auto; margin-right: 0; padding-right: 8px; }
  .rsl__painel { left: auto; right: 0; grid-template-columns: minmax(0, 1fr); }
}
</style>
