<script setup lang="ts">
// "O que mudou": o diário da tese (11/11/2026, docs/aportou/tese.md). A seção
// carvão com os estudos em LINHA DO TEMPO, do mais novo ao mais velho. Cada
// estudo: a data, o selo da `tag` (FUNDAMENTO, MACRO, DADOS, RISCO), o título
// em até 3 linhas (18px, 700; o título de um estudo é uma frase de ~200
// caracteres), o tempo de leitura e a convicção do dia. O mais novo leva o
// resumo, em até 3 linhas. À vista os 5 mais novos; "Ver os N anteriores" abre
// o resto (um <details>: os títulos seguem no HTML do servidor).
//
// Abrir um estudo usa o leitor de sempre (o NuDayModal da Home/"O dia no
// mercado"), vestido: o título e o resumo, as decisões (rótulo + detalhe), a
// tabela dos ativos (código, decisão em selo, avaliação e porquê) e as fontes
// em chips de contorno. O modal recebe HTML pronto: o texto passa por
// escapeHtml/briefingHtml e as classes `tdl-*` moram no <style> global deste
// arquivo (o modal vai por Teleport ao <body>).
//
// PAYWALL (dono, 14/07/2026), a MESMA regra: para o visitante o diário entra
// embaçado e sem clique; o título da seção fica nítido para dar o gancho.
// Quem entrou vê tudo e abre o leitor.
//
// Robustez (11/11/2026): a seção entra ao rolar (v-revelar, os estudos em
// cascata); a linha do tempo tem o ponto centrado na linha da data e o fio de
// 1px com a mesma folga dos dois lados; cada estudo tem hover, apertado e o
// anel de foco que lê no carvão; "Ver os N anteriores" é o NuAcordeao da base
// (vestido para o carvão aqui, ver o pedido no relatório). O leitor vira
// documento: o título do estudo como manchete, a data uma vez só (no título do
// modal) e as fontes numa lista com fio, não numa pilha de caixas.
import { TESE_ABERTA } from '~/utils/teseDoVisitante'
import type { NuDayBlock } from '~/types/market'
import type { TeseDecisionVariant, TeseDiaryVM, TeseEvalBadgeVariant, TeseStudyVM } from '~/types/tese'

const props = defineProps<{ diary: TeseDiaryVM }>()

// a página da tese diz se a tela está aberta (utils/teseDoVisitante); sem ela, a sessão
const isAuthenticated = inject(TESE_ABERTA, null) ?? useAuthState().isAuthenticated

const A_VISTA = 5
const recentes = computed(() => props.diary.studies.slice(0, A_VISTA))
// o visitante não recebe a lista inteira: o diário é de quem entrou
const anteriores = computed(() => (isAuthenticated.value ? props.diary.studies.slice(A_VISTA) : []))
const verAnteriores = ref(false)
const rotuloAnteriores = computed(() => (anteriores.value.length === 1 ? 'Ver o anterior' : `Ver os ${anteriores.value.length} anteriores`))

const selectedId = ref<TeseStudyVM['id']>(props.diary.studies[0]!.id)
const open = ref(false)
const selected = computed<TeseStudyVM>(
  () => props.diary.studies.find((s) => s.id === selectedId.value) ?? props.diary.studies[0]!,
)

function openStudy(id: TeseStudyVM['id']) {
  selectedId.value = id
  open.value = true
}

const TOM_DA_TAG: Record<string, 'azul' | 'ambar' | 'verde' | 'neutro'> = { FUNDAMENTO: 'verde', MACRO: 'azul', DADOS: 'neutro', RISCO: 'ambar' }
const tomDaTag = (tag: string) => TOM_DA_TAG[tag.toUpperCase()] ?? 'neutro'
const conviccao = (s: TeseStudyVM) => (!s.conv ? null : s.conv.changed ? `Convicção ${s.conv.from} → ${s.conv.to}` : `Convicção ${s.conv.to}`)

// ————— conteúdo do leitor (contrato NuDayBlock do NuDayModal) —————

const DECISION_COLOR: Record<TeseDecisionVariant, string> = {
  green: 'var(--nu-green-text)',
  blue: 'var(--nu-blue-text)',
  red: 'var(--nu-red-text)',
  neutral: 'var(--nu-gray)',
}
const SELO_DA_DECISAO: Record<TeseEvalBadgeVariant, string> = { green: 'verde', blue: 'azul', 'blue-solid': 'azul', red: 'vermelho', neutral: 'neutro' }

// a data aparece uma vez só: no título ("Estudo de 10 nov 2026") ou, no
// estudo do dia, na linha de baixo, com a convicção e o tempo de leitura
const modalTitle = computed(() =>
  selected.value.isToday ? 'O estudo do dia' : `Estudo de ${selected.value.dateBadge || selected.value.rowDate}`,
)

const modalDateLine = computed(() => {
  const s = selected.value
  const c = s.conv
  const conv = !c
    ? 'Revalidação automática da IA'
    : c.changed
      ? `Convicção ${c.from} → ${c.to}`
      : `Convicção mantida em ${c.to}`
  return [s.isToday ? s.dateBadge : null, conv, s.minutes ? `${s.minutes} min de leitura` : null].filter(Boolean).join(' · ')
})

const modalBlocks = computed<NuDayBlock[]>(() => {
  const s = selected.value
  const blocks: NuDayBlock[] = []
  const titulo = s.title ? `<b class="tdl-titulo">${escapeHtml(s.title)}</b>` : ''
  if (titulo || s.summary) blocks.push({ label: 'O estudo', color: 'var(--nu-blue-text)', html: `${titulo}${s.summary ? briefingHtml(s.summary) : ''}` })
  for (const d of s.decisions) {
    blocks.push({ label: d.tag, color: DECISION_COLOR[d.variant] ?? 'var(--nu-gray)', html: briefingHtml(d.txt) })
  }
  if (s.assets?.length) {
    const html = s.assets.map((a) => [
      '<span class="tdl-ativo">',
      `<span class="tdl-ativo-topo"><span class="tdl-ticker">${escapeHtml(a.ticker)}</span>`,
      a.name ? `<span class="tdl-nome">${escapeHtml(a.name)}</span>` : '',
      a.decision ? `<span class="tdl-selo tdl-selo--${SELO_DA_DECISAO[a.variant] ?? 'neutro'}">${escapeHtml(a.decision)}</span>` : '',
      '</span>',
      a.assessment ? `<b class="tdl-avaliacao">${escapeHtml(a.assessment)}</b>` : '',
      a.why ? `<span class="tdl-porque">${escapeHtml(a.why)}</span>` : '',
      '</span>',
    ].join('')).join('')
    blocks.push({ label: 'Os ativos', color: 'var(--nu-ink)', html: `<span class="tdl-ativos">${html}</span>` })
  }
  if (s.sources.length) {
    // uma lista com fio (a referência do documento), não uma pilha de caixas
    const seta = '<svg class="tdl-fonte-seta" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>'
    const html = s.sources
      .map((f) => {
        const miolo = `<span class="tdl-fonte-txt"><span class="tdl-fonte-t">${escapeHtml(f.title)}</span>${f.meta ? `<span class="tdl-fonte-m">${escapeHtml(f.meta)}</span>` : ''}</span>`
        return f.url
          ? `<a class="tdl-fonte" href="${escapeHtml(f.url)}" target="_blank" rel="noopener noreferrer">${miolo}${seta}<span class="nu-sr">(abre em outra aba)</span></a>`
          : `<span class="tdl-fonte">${miolo}</span>`
      })
      .join('')
    blocks.push({ label: 'Fontes consultadas', color: 'var(--nu-gray)', html: `<span class="tdl-fontes">${html}</span>` })
  }
  return blocks
})
</script>

<template>
  <section id="mudou" class="tdi">
    <div v-revelar class="tdi__cab">
      <NuEyebrow como="p" sobre="escuro">Diário da tese</NuEyebrow>
      <h2 class="tdi__h2">O que mudou.</h2>
      <p class="tdi__meta">{{ diary.metaLine }}</p>
      <p class="tdi__sig">
        <MarcaCorte :largura="20" cor="var(--nu-blue-on-dark)" />
        <span>Estudo gerado pela IA na revalidação diária da tese.</span>
      </p>
    </div>

    <div class="tdi__miolo" :class="{ 'tdi__locked': !isAuthenticated }" :aria-hidden="!isAuthenticated || undefined">
      <ol v-revelar="{ alvo: 'filhos' }" class="tdi__tempo">
        <li v-for="(s, i) in recentes" :key="s.id" class="tdi__item" :class="{ 'tdi__item--novo': i === 0 }">
          <button type="button" class="tdi__estudo" :tabindex="isAuthenticated ? undefined : -1" @click="openStudy(s.id)">
            <span class="tdi__linha">
              <span class="tdi__data">{{ s.dateBadge }}</span>
              <NuSelo v-if="s.tag" :tom="tomDaTag(s.tag)" tamanho="p" sobre="escuro">{{ s.tag }}</NuSelo>
              <span v-if="s.minutes" class="tdi__dado">{{ s.minutes }} min de leitura</span>
              <span v-if="conviccao(s)" class="tdi__dado">{{ conviccao(s) }}</span>
            </span>
            <h3 class="tdi__titulo">{{ s.title }}</h3>
            <span v-if="i === 0 && s.summary" class="tdi__resumo">{{ s.summary }}</span>
            <span class="tdi__seta" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
          </button>
        </li>
      </ol>

      <NuAcordeao v-if="anteriores.length" v-model:aberto="verAnteriores" class="tdi__antes" :tamanho-mais="28">
        <template #titulo><span class="tdi__antes-t">{{ verAnteriores ? 'Recolher os anteriores' : rotuloAnteriores }}</span></template>
        <ol class="tdi__tempo tdi__tempo--antes">
          <li v-for="s in anteriores" :key="s.id" class="tdi__item">
            <button type="button" class="tdi__estudo" @click="openStudy(s.id)">
              <span class="tdi__linha">
                <span class="tdi__data">{{ s.dateBadge }}</span>
                <NuSelo v-if="s.tag" :tom="tomDaTag(s.tag)" tamanho="p" sobre="escuro">{{ s.tag }}</NuSelo>
                <span v-if="s.minutes" class="tdi__dado">{{ s.minutes }} min de leitura</span>
                <span v-if="conviccao(s)" class="tdi__dado">{{ conviccao(s) }}</span>
              </span>
              <h3 class="tdi__titulo">{{ s.title }}</h3>
              <span class="tdi__seta" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
            </button>
          </li>
        </ol>
      </NuAcordeao>
    </div>

    <NuDayModal
      :open="open"
      eyebrow="Diário da tese · Aportou"
      :title="modalTitle"
      :date-line="modalDateLine"
      :blocks="modalBlocks"
      @close="open = false"
    />
  </section>
</template>

<style scoped>
.tdi {
  background: var(--nu-ink); color: var(--nu-white); scroll-margin-top: 120px;
  padding: clamp(72px, 8vw, 128px) var(--nu-coluna);
  display: grid; grid-template-columns: minmax(0, 1fr); gap: 40px clamp(40px, 5vw, 88px);
}
.tdi__cab { min-width: 0; }
.tdi__h2 { margin: 20px 0 0; color: var(--nu-white); font-size: var(--nu-fs-h2); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.02; }
.tdi__meta { margin: 20px 0 0; max-width: 30ch; color: var(--nu-on-dark); font-size: clamp(17px, 1.4vw, 19px); font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.5; }
.tdi__sig { display: flex; align-items: flex-start; gap: 10px; margin: 24px 0 0; max-width: 34ch; color: var(--nu-on-dark-2); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.tdi__sig :deep(.mkc) { margin-top: 2px; }

.tdi__miolo { min-width: 0; }
/* embaçado (visitante): o diário fica atrás do cadastro, sem clique */
.tdi__locked { filter: blur(7px); opacity: .55; pointer-events: none; user-select: none; }

/* ——— a linha do tempo ———
   um ponto (11px) por estudo, sentado no meio da linha da data (a linha tem
   22px: a altura do selo); o fio de 1px sai 6px abaixo do ponto e para 6px
   antes do próximo. O mais novo: o ponto cobalto com o halo. */
.tdi__tempo { --tdi-pad: 12px; --tdi-ponto: 11px; --tdi-topo: calc(var(--tdi-pad) + 11px - var(--tdi-ponto) / 2); list-style: none; margin: 0; padding: 0; }
.tdi__item { position: relative; padding: 0 0 8px 28px; }
.tdi__item::before {
  content: ''; position: absolute; left: 0; top: var(--tdi-topo); width: var(--tdi-ponto); height: var(--tdi-ponto); border-radius: 50%;
  background: var(--nu-ink); box-shadow: inset 0 0 0 1.5px var(--nu-on-dark-2);
}
.tdi__item--novo::before { background: var(--nu-blue-on-dark); box-shadow: 0 0 0 4px color-mix(in srgb, var(--nu-blue-on-dark) 22%, transparent); }
.tdi__item::after {
  content: ''; position: absolute; left: calc(var(--tdi-ponto) / 2 - .5px); width: 1px;
  top: calc(var(--tdi-topo) + var(--tdi-ponto) + 6px); bottom: calc(6px - var(--tdi-topo));
  background: var(--nu-dark-line);
}
.tdi__tempo > .tdi__item:last-child { padding-bottom: 0; }
.tdi__tempo > .tdi__item:last-child::after { display: none; }

/* cada estudo é o clique que abre o leitor */
.tdi__estudo {
  position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; width: 100%; text-align: left;
  padding: var(--tdi-pad) 56px 16px 16px; margin: 0; border: 0; border-radius: var(--nu-r-tile); background: transparent; color: inherit; font: inherit; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.tdi__estudo:hover { background: var(--nu-dark-chip); }
.tdi__estudo:active { background: var(--nu-dark-chip); transform: scale(.995); }
.tdi__estudo:focus-visible { outline: 3px solid var(--nu-blue-on-dark); outline-offset: 0; }
.tdi__linha { display: flex; align-items: center; gap: 6px 12px; flex-wrap: wrap; min-height: 22px; }
.tdi__data { color: var(--nu-white); font-size: 14px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.tdi__dado { color: var(--nu-on-dark-2); font-size: 13.5px; font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; }
.tdi__dado::before { content: '·'; margin-right: 12px; }
.tdi__titulo {
  margin: 0; color: var(--nu-white); font-size: 18px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; line-height: 1.4; text-wrap: pretty;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.tdi__resumo {
  color: var(--nu-on-dark); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6;
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
/* a seta do "abrir": no canto, anda 3px no hover */
.tdi__seta {
  position: absolute; right: 12px; top: 50%; display: grid; place-items: center; width: 36px; height: 36px; margin-top: -18px; border-radius: 50%;
  color: var(--nu-on-dark-2);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), color var(--nu-dur-media) var(--nu-ease-cor);
}
.tdi__estudo:hover .tdi__seta { color: var(--nu-white); transform: translateX(3px); }

/* "Ver os N anteriores": o NuAcordeao da base, vestido para o carvão (a base
   ainda não tem o tom escuro), compacto (o "+" logo depois do rótulo) e com o
   botão recuado até o texto dos estudos; a lista de dentro fica no fio (o
   miolo do acordeão corta o que sai da caixa) */
.tdi__antes { margin-top: 16px; }
.tdi__antes :deep(.nac__cab) { width: auto; justify-content: flex-start; gap: 12px; padding: 8px 0; margin-left: 44px; color: var(--nu-white); }
.tdi__antes :deep(.nac__cab:hover .nac__titulo) { color: var(--nu-blue-soft); }
.tdi__antes :deep(.nmx) { --nmx-fundo: var(--nu-creme); --nmx-fundo-hover: var(--nu-white); --nmx-traco: var(--nu-ink); }
.tdi__antes :deep(.nac__cab:hover .nac__mais) { background-color: var(--nu-white); }
.tdi__antes :deep(.nac__cab:focus-visible::after) { outline-color: var(--nu-blue-on-dark); }
.tdi__antes :deep(.nac__corpo) { padding-bottom: 0; color: inherit; }
.tdi__antes-t { font-size: 15px; letter-spacing: var(--nu-ls-texto); }
.tdi__tempo--antes { margin-top: 12px; }

/* no computador: o título da seção à esquerda (gruda), a linha do tempo à direita */
@media (min-width: 1000px) {
  .tdi { grid-template-columns: minmax(0, .42fr) minmax(0, 1fr); align-items: start; }
  .tdi__cab { position: sticky; top: calc(var(--nuh-h, 76px) + 72px); }
}
@media (max-width: 560px) {
  /* no celular os dados quebram de linha: sem o ponto na frente */
  .tdi__dado::before { content: none; }
  .tdi__item { padding-left: 22px; }
  .tdi__estudo { padding: var(--tdi-pad) 40px 16px 8px; }
  .tdi__seta { right: 0; }
  .tdi__antes :deep(.nac__cab) { margin-left: 30px; }
}
@media (prefers-reduced-motion: reduce) {
  .tdi__estudo, .tdi__seta { transition: none; }
  .tdi__estudo:hover .tdi__seta, .tdi__estudo:active { transform: none; }
}
</style>

<!-- o miolo do leitor (NuDayModal): o HTML entra por v-html num Teleport, fora do escopo.
     Um documento: o título do estudo como manchete, a leitura em 18px/1,62 (a
     do modal), os ativos em linhas com fio e as fontes numa lista com fio. -->
<style>
.tdl-titulo { display: block; margin-bottom: 16px; color: var(--nu-ink); font-size: clamp(20px, 2vw, 23px); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.3; text-wrap: pretty; }
.tdl-ativos { display: block; margin-top: 4px; }
.tdl-ativo { display: block; padding: 16px 0; border-top: 1px solid var(--nu-line-2); }
.tdl-ativo:first-child { border-top: 0; padding-top: 4px; }
.tdl-ativo-topo { display: flex; align-items: center; gap: 8px 10px; flex-wrap: wrap; }
.tdl-ticker { display: inline-flex; align-items: center; height: 26px; padding: 0 9px; border-radius: var(--nu-r-tag); background: var(--nu-ink); color: var(--nu-white); font-size: 13.5px; font-weight: var(--nu-w-forte); letter-spacing: .04em; font-variant-numeric: tabular-nums; }
.tdl-nome { color: var(--nu-gray); font-size: 14.5px; font-weight: var(--nu-w-medio); }
.tdl-selo { display: inline-flex; align-items: center; min-height: 26px; padding: 0 9px; margin-left: auto; border-radius: var(--nu-r-tag); font-size: 13.5px; font-weight: var(--nu-w-medio); line-height: 1.2; }
.tdl-selo--verde { background: var(--nu-green-bg); color: var(--nu-green-text); }
.tdl-selo--azul { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.tdl-selo--vermelho { background: var(--nu-red-bg); color: var(--nu-red-text); }
.tdl-selo--neutro { background: var(--nu-cream-2); color: var(--nu-ink); }
.tdl-avaliacao { display: block; margin-top: 10px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); line-height: 1.45; }
.tdl-porque { display: block; margin-top: 4px; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.6; }
/* as fontes: uma lista com fio, o título e a origem, a seta de "abre fora" */
.tdl-fontes { display: block; margin-top: 4px; border-top: 1px solid var(--nu-line-2); }
.tdl-fonte {
  display: flex; align-items: center; gap: 16px; min-height: 44px; padding: 12px 0; border-bottom: 1px solid var(--nu-line-2);
  color: var(--nu-ink); text-decoration: none;
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.tdl-fonte-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.tdl-fonte-t { font-size: 15px; font-weight: var(--nu-w-medio); letter-spacing: var(--nu-ls-texto); line-height: 1.4; }
.tdl-fonte-m { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.4; }
.tdl-fonte-seta { flex: none; color: var(--nu-gray); transition: transform var(--nu-dur-media) var(--nu-ease-saida), color var(--nu-dur-media) var(--nu-ease-cor); }
a.tdl-fonte:hover { color: var(--nu-blue-text); }
a.tdl-fonte:hover .tdl-fonte-seta { color: var(--nu-blue-text); transform: translate(2px, -2px); }
a.tdl-fonte:active { opacity: .72; }
a.tdl-fonte:focus-visible { outline-offset: 2px; border-radius: 6px; }
@media (prefers-reduced-motion: reduce) {
  .tdl-fonte, .tdl-fonte-seta { transition: none; }
  a.tdl-fonte:hover .tdl-fonte-seta { transform: none; }
}
</style>
