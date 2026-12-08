<script setup lang="ts">
// /glossario — hub A-Z do glossário do investidor (KIT 2026-07-14).
// Hero Nu + contagem + nav A-Z sticky (letra sem termo desabilitada) + busca
// client-side instantânea (filtra por termo E definição) + seções por letra
// com grid de cards (termo + short → /glossario/{slug}).
//
// SEO: SSR com todos os termos no HTML, canonical /glossario, JSON-LD
// DefinedTermSet + ItemList (o hub é a página-índice de todos os DefinedTerm).
// routeRules '/glossario' cacheia 86400s (conteúdo estável).
import { allTerms, byLetter, LETTERS, ALPHABET, TERM_COUNT } from '~/content/glossario'

const origin = useSiteOrigin()

usePageSeo({
  title: `Glossário do investidor: ${TERM_COUNT} termos da bolsa explicados`,
  description: `Dicionário de investimentos da ${MARCA.nome}: ${TERM_COUNT} termos do mercado financeiro, de Dividend Yield a P/L, explicados de forma clara e com exemplos. Busca A-Z instantânea.`,
  path: '/glossario',
  structuredData: [
    {
      '@type': 'DefinedTermSet',
      name: `Glossário do investidor ${MARCA.nome}`,
      description: 'Termos do mercado financeiro brasileiro definidos de forma clara e honesta.',
      hasDefinedTerm: allTerms.map((t) => ({
        '@type': 'DefinedTerm',
        name: t.term,
        description: t.short,
        url: `${origin}/glossario/${t.slug}`,
      })),
    },
    {
      '@type': 'ItemList',
      itemListElement: allTerms.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: t.term,
        url: `${origin}/glossario/${t.slug}`,
      })),
    },
  ],
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Glossário', path: '/glossario' },
  ],
})

// ——— busca instantânea (client-side; SSR mostra tudo) ———
const query = ref('')
const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

const filtered = computed(() => {
  const q = norm(query.value.trim())
  if (!q) return allTerms
  return allTerms.filter(
    (t) => norm(t.term).includes(q) || norm(t.short).includes(q),
  )
})

// seções por letra, respeitando o filtro (só letras com resultado aparecem)
const sections = computed(() => {
  const base = query.value.trim() ? groupByLetter(filtered.value) : byLetter
  return LETTERS.map((letter) => ({ letter, terms: base.get(letter) ?? [] })).filter(
    (s) => s.terms.length > 0,
  )
})

function groupByLetter(list: typeof allTerms) {
  const m = new Map<string, typeof allTerms>()
  for (const t of list) {
    const arr = m.get(t.letter)
    if (arr) arr.push(t)
    else m.set(t.letter, [t])
  }
  return m
}

// letras ativas (têm termo NO filtro atual) pro nav A-Z
const activeLetters = computed(() => new Set(sections.value.map((s) => s.letter)))

const totalShown = computed(() => filtered.value.length)

// segunda passada (08/12/2026): a conversa dentro da página saiu (regra 7c): o
// vazio da busca não abre mais o painel; a pergunta sobre o termo buscado vira a
// sugestão do lançador do canto.
useChatDaPagina(() => ({
  contexto: { rotulo: 'O glossário', icone: 'guias' },
  sugestoes: query.value.trim() ? [`O que é ${query.value.trim()}?`] : undefined,
}))

// ROBUSTEZ (11/11/2026): o A-Z mostra onde a leitura está. A letra da seção
// atual ganha o traço cobalto de 2px que DESLIZA de letra em letra (o mesmo do
// topo e do sumário, --nu-dur-lenta --nu-ease-troca); o clique rola suave até a
// letra e acende na hora (a âncora #letra-X fica). No celular a faixa rola de
// lado e traz a letra atual para a vista. Os cartões entram ao chegar (v-revelar).
const azEl = ref<HTMLElement | null>(null)
const azBarra = ref<HTMLElement | null>(null)
const letraAtual = ref<string | null>(null)
const azMarca = ref({ x: 0, w: 0 })
const azQuieto = ref(true)
let azFixo = false
useNuScrollFrame(() => {
  if (azFixo) return
  const linha = (azBarra.value?.getBoundingClientRect().bottom ?? 160) + 32
  let atual: string | null = null
  for (const sec of sections.value) {
    const el = document.getElementById(`letra-${sec.letter}`)
    if (el && el.getBoundingClientRect().top <= linha) atual = sec.letter
  }
  letraAtual.value = atual
})
const reduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
function medirAz(): boolean {
  const l = letraAtual.value
  const el = l ? azEl.value?.querySelector<HTMLElement>(`[data-letra="${l}"]`) : null
  if (!el) return false
  // um traço curto, centrado na letra
  azMarca.value = { x: el.offsetLeft + (el.offsetWidth - 16) / 2, w: 16 }
  // no celular a faixa rola de lado: a letra atual vem para a vista
  const c = azEl.value!
  if (c.scrollWidth > c.clientWidth + 1 && (el.offsetLeft < c.scrollLeft + 24 || el.offsetLeft + el.offsetWidth > c.scrollLeft + c.clientWidth - 24)) {
    c.scrollTo({ left: Math.max(0, el.offsetLeft - (c.clientWidth - el.offsetWidth) / 2), behavior: reduzido() ? 'auto' : 'smooth' })
  }
  return true
}
watch(letraAtual, (agora, antes) => {
  // de volta ao topo (nenhuma letra lida): a faixa volta ao começo (no celular ela
  // abria rolada até a última letra lida, escondendo o A)
  if (!agora && azEl.value) azEl.value.scrollTo({ left: 0, behavior: 'auto' })
  // a primeira letra aparece no lugar, sem vir deslizando da ponta
  if (!antes) azQuieto.value = true
  medirAz()
  if (!antes) requestAnimationFrame(() => requestAnimationFrame(() => { azQuieto.value = false }))
})
function irParaLetra(l: string, ev: MouseEvent) {
  const alvo = document.getElementById(`letra-${l}`)
  if (!alvo || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return
  ev.preventDefault()
  letraAtual.value = l
  azFixo = true
  const solta = () => { azFixo = false }
  window.addEventListener('scrollend', solta, { once: true })
  setTimeout(solta, 1200)
  alvo.scrollIntoView({ behavior: reduzido() ? 'auto' : 'smooth', block: 'start' })
  history.replaceState(history.state, '', `#letra-${l}`)
  // pelo teclado, o foco vai junto (o Tab seguinte continua da letra, como na âncora)
  if (ev.detail === 0) {
    if (!alvo.hasAttribute('tabindex')) alvo.setAttribute('tabindex', '-1')
    alvo.focus({ preventScroll: true })
  }
}
const estiloAzMarca = computed(() => ({ width: `${azMarca.value.w}px`, transform: `translateX(${azMarca.value.x}px)` }))
// repasse (07/12/2026): o topo é o azul curto; no celular o topo fino vai por cima
definePageMeta({ azul: true })
</script>

<template>
  <div class="glx">
    <!-- o topo azul curto (repasse 07/12): o rótulo de sempre na trilha, o H1 de antes; a linha de apoio e a busca no azul -->
    <LeituraTopo rotulo="Glossário" :trilha="[{ rotulo: 'Início', to: '/' }, { rotulo: 'Glossário' }]">
      <template #titulo>O glossário do investidor</template>
      <template #default>
        <p class="glx__hero-sub">
          {{ TERM_COUNT }} termos do mercado financeiro brasileiro, de Dividend Yield a P/L,
          explicados sem juridiquês e com exemplos. Busque ou navegue de A a Z.
        </p>
        <div class="glx__search">
          <svg class="glx__search-ic" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.2-3.2" /></svg>
          <input
            v-model="query"
            type="search"
            class="nu-campo glx__search-input"
            placeholder="Buscar termo (ex.: dividendos, P/L, vacância)"
            aria-label="Buscar termo no glossário"
          >
          <button v-if="query" type="button" class="glx__search-clear" aria-label="Limpar busca" @click="query = ''">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
      </template>
    </LeituraTopo>

    <!-- nav A-Z sticky -->
    <nav ref="azBarra" class="glx__az" aria-label="Índice alfabético">
      <div ref="azEl" class="glx__az-inner">
        <span class="glx__az-marca" :class="{ 'glx__az-marca--on': !!letraAtual, 'glx__az-marca--quieto': azQuieto }" :style="estiloAzMarca" aria-hidden="true" />
        <a
          v-for="l in ALPHABET"
          :key="l"
          :href="activeLetters.has(l) ? `#letra-${l}` : undefined"
          class="glx__az-item"
          :class="{ 'glx__az-item--off': !activeLetters.has(l), 'glx__az-item--atual': letraAtual === l }"
          :data-letra="l"
          :aria-disabled="!activeLetters.has(l)"
          :aria-current="letraAtual === l ? 'location' : undefined"
          @click="activeLetters.has(l) && irParaLetra(l, $event)"
        >{{ l }}</a>
      </div>
    </nav>

    <div class="glx__body">
      <div class="glx__count">
        <span v-if="!query">{{ TERM_COUNT }} termos no glossário</span>
        <span v-else-if="totalShown === 0">Nenhum termo encontrado para "{{ query }}"</span>
        <span v-else>{{ totalShown }} {{ totalShown === 1 ? 'termo' : 'termos' }} para "{{ query }}"</span>
      </div>

      <p v-if="totalShown === 0" class="glx__empty">Tente outra palavra.</p>

      <section v-for="sec in sections" :id="`letra-${sec.letter}`" :key="sec.letter" class="glx__section">
        <div class="glx__letter">{{ sec.letter }}</div>
        <div v-revelar="{ alvo: 'filhos' }" class="glx__grid">
          <NuCartaoLink
            v-for="t in sec.terms"
            :key="t.slug"
            :to="`/glossario/${t.slug}`"
            :titulo="t.term"
            class="glx__card"
          >
            <span class="glx__card-short">{{ t.short }}</span>
          </NuCartaoLink>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* O hub na personalidade da Aportou (11/11/2026): creme da página, a busca no
   padrão de campo (borda de 1,5px, anel cobalto no foco), o A-Z com fios de
   1,5px e cartões creme com a sombra quente. Estrutura e conteúdo iguais.
   Robustez (11/11/2026): a linha de apoio a 20px do título e a busca a 40px
   dela; o A-Z gruda logo abaixo da régua (pela altura que ela publica) e marca
   a letra atual; a seta do cartão sempre à vista; tudo em token. */
/* --lado: a coluna do site (1240px centrada, margem fluida abaixo de 1400px) */
.glx { --lado: var(--nu-coluna); background: var(--nu-page); }

/* repasse (07/12/2026): a linha de apoio e a busca dentro do azul curto (LeituraTopo) */
.glx__hero-sub {
  margin: -10px 0 0; color: var(--nu-azul-apoio); font-size: 17px; font-weight: var(--nu-w-texto);
  line-height: 1.55; max-width: 620px; text-wrap: pretty;
}
/* segunda passada (08/12/2026): a busca é o campo de base (.nu-campo, 48) com a
   lupa por dentro, sobre o azul com a sombra fria do cartão azul */
.glx__search { position: relative; display: flex; align-items: center; margin-top: 24px; max-width: 560px; }
.glx__search-ic { position: absolute; left: 18px; color: var(--nu-gray); pointer-events: none; }
.glx__search-input { padding-left: 46px; padding-right: 52px; border-color: transparent; box-shadow: var(--nu-cartao-sombra-azul); }
.glx__search-input::-webkit-search-cancel-button { display: none; }
.glx__search-clear {
  position: absolute; right: 6px; width: 36px; height: 36px; border: none; cursor: pointer;
  background: var(--nu-cream-2); border-radius: 50%; color: var(--nu-ink);
  display: flex; align-items: center; justify-content: center;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both;
}
.glx__search-clear:hover { background: var(--nu-line); }
.glx__search-clear:active { transform: scale(.92); }

/* nav A-Z: gruda no alto da tela (a moldura nova não tem barra presa), com o fio de baixo */
.glx__az {
  position: sticky; top: 0; z-index: 20;
  background: color-mix(in srgb, var(--nu-page) 92%, transparent);
  -webkit-backdrop-filter: saturate(1.4) blur(14px); backdrop-filter: saturate(1.4) blur(14px);
  border-bottom: 1px solid var(--nu-painel-fio);
}
/* uma linha só, na régua da coluna (as 27 letras ocupam de ponta a ponta);
   quando não cabe (tablet, celular) rola de lado */
.glx__az-inner {
  position: relative; display: flex; flex-wrap: nowrap; justify-content: space-between; gap: 4px; overflow-x: auto; scrollbar-width: none;
  padding: 8px var(--lado);
}
.glx__az-inner::-webkit-scrollbar { display: none; }
.glx__az-item {
  position: relative; z-index: 1; flex: 0 0 auto; min-width: 38px; height: 38px; padding: 0 4px;
  display: inline-flex; align-items: center; justify-content: center;
  color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio);
  border-radius: var(--nu-r-tag); -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
  font-variant-numeric: tabular-nums;
}
.glx__az-item:hover { background: var(--nu-white); color: var(--nu-ink); }
.glx__az-item:active { transform: scale(.94); }
.glx__az-item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.glx__az-item--atual { color: var(--nu-ink); }
.glx__az-item--off { color: var(--nu-sand); pointer-events: none; cursor: default; }
/* a letra atual: o traço cobalto que desliza */
.glx__az-marca {
  position: absolute; left: 0; bottom: 9px; height: 2px; border-radius: 2px; background: var(--nu-blue);
  opacity: 0; pointer-events: none; transform-origin: 0 50%;
  transition: transform var(--nu-dur-lenta) var(--nu-ease-troca), width var(--nu-dur-lenta) var(--nu-ease-troca), opacity var(--nu-dur-media) var(--nu-ease-cor);
}
.glx__az-marca--on { opacity: 1; }
.glx__az-marca--quieto { transition: opacity var(--nu-dur-media) var(--nu-ease-cor); }

.glx__body { padding: 32px var(--lado) var(--nu-respiro-secao); }
.glx__count {
  color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto);
  font-variant-numeric: tabular-nums; margin-bottom: 12px;
}
.glx__empty { color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); margin-top: 24px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }

.glx__section { margin-top: 56px; scroll-margin-top: 72px; }
.glx__section:first-of-type { margin-top: 8px; }
/* a letra: o título de seção do canvas (30px 500), sem o fio carvão */
.glx__letter {
  color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display);
  letter-spacing: -0.03em; line-height: 1.15; margin-bottom: var(--nu-respiro-titulo);
}
.glx__grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
  gap: 12px;
}
/* o cartão-link da base (NuCartaoLink): o termo, a definição em até 3 linhas, o chevron */
.glx__card { height: 100%; }
.glx__card-short {
  color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.55;
  display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}

@media (max-width: 760px) {
  .glx__grid { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  /* no dedo: alvo de 44px, e a letra cortada na borda diz que tem mais */
  .glx__az-inner { justify-content: flex-start; gap: 2px; padding: 6px var(--lado); }
  .glx__az-item { min-width: 44px; height: 44px; }
  .glx__az-marca { bottom: 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .glx__az-item, .glx__az-marca { transition: none; }
  .glx__empty, .glx__search-clear { animation: none; }
}
</style>
