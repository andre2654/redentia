<script setup lang="ts">
// "Veja também" do /asset: os links do resumo factual e os do fim da página
// (AcaoRelacionados) numa lista só, sem repetir destino. Todos continuam no
// HTML do servidor.
// Moldura nova (A1Ativo, 07/12/2026): a lista de linhas do quadro, com o
// ícone num quadradinho creme à esquerda (pelo destino: calculadora,
// proventos, rendimento, setor) e a seta à direita.
// `visiveis`: quantos aparecem abertos; o resto fica numa sanfona logo abaixo (no HTML do servidor)
const props = defineProps<{ links: { href: string; label: string }[]; visiveis?: number }>()

type Icone = 'calc' | 'cal' | 'sobe' | 'barras' | 'papel'
function iconeDe(href: string): Icone {
  if (href.startsWith('/calculadora')) return 'calc'
  if (href.startsWith('/dividendos')) return 'cal'
  if (href.startsWith('/quanto-rende')) return 'sobe'
  if (href.startsWith('/setor') || href.startsWith('/ranking')) return 'barras'
  return 'papel'
}
const todos = computed(() => props.links.map((l) => ({ ...l, icone: iconeDe(l.href) })))
const itens = computed(() => (props.visiveis ? todos.value.slice(0, props.visiveis) : todos.value))
const resto = computed(() => (props.visiveis ? todos.value.slice(props.visiveis) : []))
</script>

<template>
  <!-- o rótulo é <p>, não título: o bloco mora no fim de muitas páginas (NuVejaTambem) e não soma um H2 a elas -->
  <nav v-if="links.length" class="avt" aria-label="Veja também">
    <p class="avt__r">Veja também</p>
    <ul class="avt__lista">
      <li v-for="l in itens" :key="l.href">
        <NuxtLink :to="l.href" class="avt__item">
          <span class="avt__ic" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <template v-if="l.icone === 'calc'"><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M8.5 8h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></template>
              <template v-else-if="l.icone === 'cal'"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></template>
              <template v-else-if="l.icone === 'sobe'"><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></template>
              <template v-else-if="l.icone === 'barras'"><path d="M6 20V12M12 20V5M18 20v-6" /></template>
              <template v-else><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20Z" /><path d="M10 12h5M10 16h5" /></template>
            </svg>
          </span>
          <span class="avt__t">{{ l.label }}</span>
          <svg class="avt__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </NuxtLink>
      </li>
    </ul>
    <details v-if="resto.length" class="avt__mais">
      <summary class="avt__sum">Mais {{ resto.length }} {{ resto.length === 1 ? 'link' : 'links' }}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></summary>
      <ul class="avt__lista">
        <li v-for="l in resto" :key="l.href">
        <NuxtLink :to="l.href" class="avt__item">
          <span class="avt__ic" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <template v-if="l.icone === 'calc'"><rect x="5" y="3.5" width="14" height="17" rx="3" /><path d="M8.5 8h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></template>
              <template v-else-if="l.icone === 'cal'"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></template>
              <template v-else-if="l.icone === 'sobe'"><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></template>
              <template v-else-if="l.icone === 'barras'"><path d="M6 20V12M12 20V5M18 20v-6" /></template>
              <template v-else><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20Z" /><path d="M10 12h5M10 16h5" /></template>
            </svg>
          </span>
          <span class="avt__t">{{ l.label }}</span>
          <svg class="avt__seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </NuxtLink>
      </li>
      </ul>
    </details>
  </nav>
</template>

<style scoped>
.avt { --avt-fio: color-mix(in srgb, var(--nu-lateral-fio) 62%, var(--nu-white)); display: flex; flex-direction: column; }
.avt__r { margin: 0 0 12px; font-size: 20px; font-weight: var(--nu-w-texto); letter-spacing: -0.02em; color: var(--nu-ink); }
.avt__lista { list-style: none; margin: 0; padding: 0; border-bottom: 1px solid var(--avt-fio); }
.avt__item { display: flex; align-items: center; gap: 12px; min-height: 52px; border-top: 1px solid var(--avt-fio); color: var(--nu-ink); border-radius: 4px; transition: background-color var(--nu-dur-media) var(--nu-ease-cor); }
.avt__item:hover { background: color-mix(in srgb, var(--nu-white) 60%, transparent); }
.avt__item:hover .avt__t { color: var(--nu-blue-text); }
.avt__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.avt__ic { width: 32px; height: 32px; flex: none; border-radius: 10px; background: var(--nu-lateral-kbd); color: var(--nu-ink); display: flex; align-items: center; justify-content: center; }
.avt__t { flex: 1; min-width: 0; font-size: 15px; font-weight: var(--nu-w-medio); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.avt__seta { flex: none; color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.avt__item:hover .avt__seta { transform: translateX(2px); }
.avt__mais .avt__lista { border-bottom: 0; }
.avt__sum { display: inline-flex; align-items: center; gap: 4px; min-height: 40px; margin-top: 6px; cursor: pointer; list-style: none; font-size: 14.5px; font-weight: var(--nu-w-medio); color: var(--nu-blue); border-radius: 6px; }
.avt__sum::-webkit-details-marker { display: none; }
.avt__sum:hover { color: var(--nu-blue-text); }
.avt__sum:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.avt__sum svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.avt__mais[open] .avt__sum svg { transform: rotate(180deg); }
@media (prefers-reduced-motion: reduce) { .avt__item, .avt__t, .avt__seta, .avt__sum svg { transition: none; } }
</style>
