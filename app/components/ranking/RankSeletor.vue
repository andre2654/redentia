<script setup lang="ts">
/**
 * O seletor do ranking (R1Rankings, 07/12/2026): pílulas que são LINKS de
 * verdade (<a href>) para as páginas de sempre, a da página em carvão, e o
 * "Mais rankings", que abre a lista de todos, por tema. Tudo no HTML do
 * servidor: o <details> fechado também leva os links (o Google os segue).
 *
 * No celular as pílulas rolam de lado e o "Mais rankings" fica de fora da
 * rolagem, sempre à mão. À direita (slot #lado) mora o filtro de classe da
 * página, quando ela tem (Ações, FIIs, BDRs).
 *
 *   atual   a chave da página (slug do registry, 'fiis', 'todos'…)
 */
import { RANKINGS, RANKING_TEMAS } from '~/content/rankings/registry'

const props = defineProps<{ atual: string }>()

const pilulas = computed(() => {
  const fixas = PILULAS_DO_SELETOR.map((p) => ({ ...p }))
  if (fixas.some((p) => p.chave === props.atual)) return fixas
  const pagina = paginaDoRanking(props.atual)
  return pagina ? [{ chave: props.atual, rotulo: pagina.rotulo, to: pagina.to }, ...fixas] : fixas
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
      <div class="rsl__rola">
        <NuxtLink
          v-for="p in pilulas" :key="p.chave" :to="p.to" class="rsl__pilula" :class="{ 'rsl__pilula--aqui': p.chave === atual }"
          :aria-current="p.chave === atual ? 'page' : undefined"
        >{{ p.rotulo }}</NuxtLink>
      </div>
      <details ref="mais" class="rsl__mais">
        <summary class="rsl__mais-botao">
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
.rsl__rola { display: flex; align-items: center; gap: 8px; min-width: 0; }
.rsl__pilula {
  display: inline-flex; align-items: center; height: 38px; padding: 0 16px; border-radius: var(--nu-r-pill); flex: none;
  border: 1px solid var(--nu-line-2); background: var(--nu-white); color: var(--nu-gray);
  font-size: 14px; font-weight: var(--nu-w-forte); white-space: nowrap;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), color var(--nu-dur-rapida) var(--nu-ease-cor), border-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.rsl__pilula:hover { color: var(--nu-ink); border-color: var(--nu-line); }
.rsl__pilula:active { transform: scale(.97); }
.rsl__pilula:focus-visible, .rsl__mais-botao:focus-visible, .rsl__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.rsl__pilula--aqui, .rsl__pilula--aqui:hover { border-color: var(--nu-ink); background: var(--nu-ink); color: var(--nu-white); }

.rsl__mais { position: relative; flex: none; }
.rsl__mais-botao {
  display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 12px 0 16px; border-radius: var(--nu-r-pill);
  font-size: 14px; font-weight: var(--nu-w-forte); color: var(--nu-gray); white-space: nowrap; cursor: pointer; list-style: none;
  transition: color var(--nu-dur-rapida) var(--nu-ease-cor), background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.rsl__mais-botao::-webkit-details-marker { display: none; }
.rsl__mais-botao:hover { color: var(--nu-ink); background: var(--nu-band); }
.rsl__mais-botao svg { transition: transform var(--nu-dur-media) var(--nu-ease-troca); }
.rsl__mais[open] .rsl__mais-botao { color: var(--nu-ink); }
.rsl__mais[open] .rsl__mais-botao svg { transform: rotate(180deg); }
.rsl__painel {
  position: absolute; z-index: 20; top: calc(100% + 8px); left: 0; width: min(560px, calc(100vw - 40px));
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 24px; padding: 20px 22px;
  background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra), 0 24px 48px -24px rgba(12, 21, 36, .28);
  max-height: min(70vh, 560px); overflow: auto; animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida);
}
.rsl__tema { margin: 0 0 6px; font-size: 12.5px; font-weight: var(--nu-w-forte); color: var(--nu-placeholder); }
.rsl__lista { list-style: none; margin: 0; padding: 0; }
.rsl__item {
  display: flex; align-items: center; min-height: 34px; padding: 0 8px; margin: 0 -8px; border-radius: 10px;
  font-size: 14.5px; font-weight: var(--nu-w-texto); color: var(--nu-ink);
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.rsl__item:hover { background: var(--nu-page); color: var(--nu-blue-text); }
.rsl__item[aria-current="page"] { font-weight: var(--nu-w-forte); }
.rsl__lado { flex: none; }

@media (max-width: 1023px) {
  .rsl { flex-direction: column; flex-wrap: nowrap; align-items: stretch; }
  .rsl__nav { margin: 0 calc(var(--nu-coluna) * -1); padding: 0 var(--nu-coluna); }
  .rsl__rola { overflow-x: auto; scrollbar-width: none; flex: 1; margin-right: -8px; padding-right: 8px; }
  .rsl__rola::-webkit-scrollbar { display: none; }
  .rsl__pilula { height: 44px; padding: 0 18px; font-size: 15px; }
  .rsl__pilula--aqui { order: -1; }
  .rsl__mais-botao { height: 44px; }
  .rsl__mais-botao { padding: 0 10px; }
  .rsl__painel { left: auto; right: 0; grid-template-columns: minmax(0, 1fr); }
}
</style>
