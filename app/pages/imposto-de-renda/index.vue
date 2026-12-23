<script setup lang="ts">
// /imposto-de-renda: o índice das páginas por papel. A pessoa chega atrás de um
// CNPJ, então a busca vem no alto e filtra a cada letra; com algo digitado, os
// passos saem da frente e o resultado fica logo abaixo do campo.
// A lista inteira vai no HTML do servidor. Sem chamada à API: os números são do
// arquivo fixo da CVM.
import { FONTES_DO_CADASTRO } from '~/content/imposto-de-renda/cadastro'
import { IR_DADO_EM, IR_DESCRIPTION, IR_GRUPOS, IR_PASSOS, IR_PATH, IR_TITLE, buscarPapel } from '~/content/imposto-de-renda/indice'

const trilha = [
  { name: 'Início', path: '/' },
  { name: 'Imposto de Renda', path: IR_PATH },
]
usePageSeo({
  title: IR_TITLE,
  description: IR_DESCRIPTION,
  path: IR_PATH,
  dateModified: IR_DADO_EM,
  breadcrumbs: trilha,
})

const busca = ref('')
const campo = ref<HTMLInputElement | null>(null)
useDigitadoAntes('ir-busca', busca)
const achados = computed(() => buscarPapel(busca.value))
const grupos = computed(() => (achados.value ? [{ id: 'achados', titulo: '', papeis: achados.value }] : IR_GRUPOS))
const total = computed(() => grupos.value.reduce((n, g) => n + g.papeis.length, 0))
const emBr = (iso: string) => iso.split('-').reverse().join('/')
const fontes = Object.values(FONTES_DO_CADASTRO)

/** Enter abre o papel quando só ele serve; senão fecha o teclado do celular e mostra a lista. */
function abrir(e: KeyboardEvent) {
  const [primeiro, ...outros] = achados.value ?? []
  if (primeiro && (!outros.length || primeiro.ticker === busca.value.trim().toUpperCase())) {
    return navigateTo(`${IR_PATH}/${primeiro.ticker}`)
  }
  ;(e.target as HTMLInputElement).blur()
}
function limpar() {
  busca.value = ''
  campo.value?.focus()
}
</script>

<template>
  <div class="iri">
    <NuPageHero eyebrow="Declaração" size="lg">
      <template #trilha><NuTrilha :crumbs="trilha" /></template>
      <template #title>{{ IR_TITLE }}</template>
      <p class="iri__sub">Procure pelo código, pelo nome ou pelo CNPJ. A página de cada papel monta o texto da declaração para copiar.</p>
      <div class="iri__busca">
        <svg class="iri__busca-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.2-3.2" /></svg>
        <input
          id="ir-busca"
          ref="campo"
          v-model="busca"
          type="search"
          class="iri__campo"
          placeholder="Ex.: ITSA4 ou Itaúsa"
          aria-label="Procurar papel pelo código, pelo nome ou pelo CNPJ"
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="search"
          @keydown.enter="abrir"
        >
        <button v-if="busca" type="button" class="iri__limpar" aria-label="Limpar busca" @click="limpar">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <p class="iri__conta" role="status">
        <template v-if="!achados">{{ total }} papéis, pelo cadastro da CVM de {{ emBr(IR_DADO_EM) }}</template>
        <template v-else-if="total">{{ total }} {{ total === 1 ? 'papel' : 'papéis' }} para “{{ busca.trim() }}”{{ achados.some((p) => p.deAntes) ? ', pelo nome ou código antigo' : '' }}</template>
        <template v-else>Nenhum papel da lista para “{{ busca.trim() }}”. O CNPJ também vem no informe de rendimentos.</template>
      </p>
      <p v-if="!achados" class="iri__atalhos">
        <NuLinkSeta v-for="g in IR_GRUPOS" :key="g.id" :href="`#${g.id}`" seta="nenhuma">{{ g.titulo }}</NuLinkSeta>
      </p>
      <p v-else-if="!total" class="iri__atalhos">
        <NuLinkSeta to="/guias/como-declarar-investimentos-no-ir">Guia da declaração de investimentos</NuLinkSeta>
      </p>
    </NuPageHero>

    <CalcBand v-if="!achados" tone="cream" title="Como declarar em quatro passos">
      <div class="iri__passos"><CalcSteps :steps="IR_PASSOS" /></div>
      <p class="iri__mais">
        <NuLinkSeta to="/guias/como-declarar-investimentos-no-ir">Guia da declaração de investimentos</NuLinkSeta>
        <NuLinkSeta to="/calculadora/imposto-renda">Calculadora do imposto na venda</NuLinkSeta>
      </p>
    </CalcBand>

    <section v-for="g in grupos" :id="g.id" :key="g.id" class="iri__grupo">
      <h2 v-if="g.titulo" class="iri__h2">{{ g.titulo }}</h2>
      <ul v-if="g.papeis.length" class="iri__lista">
        <li v-for="p in g.papeis" :key="p.ticker">
          <NuxtLink prefetch-on="interaction" :to="`${IR_PATH}/${p.ticker}`" class="iri__linha">
            <span class="iri__papel"><strong class="iri__ticker">{{ p.ticker }}</strong> <span class="iri__nome">{{ p.nome }}</span></span>
            <span class="iri__cnpj">{{ p.cnpj ?? 'Confira no informe' }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <p class="iri__fonte">
      Fontes, nos dados abertos da CVM:
      <template v-for="(f, i) in fontes" :key="f.url">{{ !i ? '' : i < fontes.length - 1 ? ', ' : ' e ' }}<a :href="f.url" target="_blank" rel="noopener noreferrer">{{ f.nome }}</a> de {{ emBr(f.data) }}</template>.
      Conteúdo educativo. Não é consultoria tributária e não é recomendação de compra ou venda.
    </p>
  </div>
</template>

<style scoped>
.iri { background: var(--nu-page); }
.iri__sub {
  margin: 0; max-width: 620px; color: var(--nu-gray-3); font-size: clamp(18px, 1.5vw, 21px);
  font-weight: var(--nu-w-texto); line-height: 1.45; text-wrap: pretty;
}
/* a busca do /glossario */
.iri__busca {
  display: flex; align-items: center; gap: 12px; margin-top: 28px; padding: 0 8px 0 20px;
  max-width: 560px; min-height: 56px; background: var(--nu-white);
  border: 1.5px solid var(--nu-borda-campo); border-radius: var(--nu-r-pill);
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.iri__busca:hover { border-color: var(--nu-gray); }
.iri__busca:focus-within { border-color: var(--nu-blue); box-shadow: 0 0 0 3px var(--nu-blue-tint); }
.iri__busca-ic { flex-shrink: 0; color: var(--nu-gray); }
.iri__campo {
  flex: 1; min-width: 0; padding: 14px 0; border: none; outline: none; background: transparent;
  color: var(--nu-ink); font-family: inherit; font-size: 17px; font-weight: var(--nu-w-texto);
}
.iri__campo::placeholder { color: var(--nu-gray); }
.iri__campo::-webkit-search-cancel-button { display: none; }
.iri__limpar {
  display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; flex-shrink: 0;
  border: none; border-radius: 50%; background: var(--nu-cream-2); color: var(--nu-ink); cursor: pointer;
}
.iri__limpar:hover { background: var(--nu-line); }
.iri__limpar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.iri__conta { margin: 16px 0 0; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.iri__atalhos, .iri__mais { display: flex; flex-wrap: wrap; gap: 12px 28px; font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.iri__atalhos { margin: 14px 0 0; }
.iri__passos { margin-top: clamp(28px, 3vw, 40px); }
.iri__mais { justify-content: center; margin: 28px 0 0; }

.iri__grupo {
  padding: clamp(36px, 5vw, 60px) var(--nu-coluna) 0;
  scroll-margin-top: calc(var(--nuh-h, 72px) + var(--nut-h, 40px));
}
#achados { padding-top: 8px; }
.iri__h2 { margin: 0 0 16px; color: var(--nu-ink); font-size: var(--nu-fs-h3); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-titulo); line-height: 1.1; }
.iri__lista {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 330px), 1fr)); column-gap: clamp(28px, 4vw, 56px);
  margin: 0; padding: 0; list-style: none;
}
.iri__linha {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; height: 100%; padding: 10px 0;
  border-bottom: 1px solid var(--nu-line); color: var(--nu-gray-3); -webkit-tap-highlight-color: transparent;
}
.iri__papel { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.iri__ticker { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.iri__nome { font-size: var(--nu-fs-sm); line-height: 1.35; overflow-wrap: anywhere; }
.iri__cnpj { flex: 0 0 auto; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; white-space: nowrap; }
.iri__linha:hover .iri__ticker { color: var(--nu-blue-text); }
.iri__linha:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.iri__fonte {
  margin: 0; padding: 32px var(--nu-coluna) clamp(56px, 7vw, 96px);
  color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.6;
}
.iri__fonte a { color: var(--nu-gray-3); text-decoration: underline; text-underline-offset: 3px; }
.iri__fonte a:hover { color: var(--nu-ink); }
</style>
