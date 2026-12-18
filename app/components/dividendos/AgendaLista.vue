<script setup lang="ts">
// Lista da agenda, agrupada pela data de pagamento. No desktop é tabela;
// até 800 px vira cartão, para a página não rolar de lado nem sobrepor colunas.
import type { ClasseAgenda, DiaAgenda, EventoAgenda } from '~/utils/agendaDividendos'

const props = defineProps<{
  dias: DiaAgenda[]
  contagens: Record<ClasseAgenda, number>
}>()

const filtro = ref<'todos' | ClasseAgenda>('todos')

const filtros = computed(() => {
  const base: { id: 'todos' | ClasseAgenda, rotulo: string, n: number }[] = [
    { id: 'todos', rotulo: 'Todos', n: props.dias.reduce((n, d) => n + d.eventos.length, 0) },
    { id: 'acao', rotulo: 'Ações', n: props.contagens.acao },
    { id: 'fii', rotulo: 'FIIs', n: props.contagens.fii },
    { id: 'bdr', rotulo: 'BDRs', n: props.contagens.bdr },
  ]
  if (props.contagens.outro > 0) base.push({ id: 'outro', rotulo: 'Outros', n: props.contagens.outro })
  return base.filter((f) => f.id === 'todos' || f.n > 0)
})

function visivel(evento: EventoAgenda): boolean {
  return filtro.value === 'todos' || evento.classe === filtro.value
}

function diaVisivel(dia: DiaAgenda): boolean {
  return dia.eventos.some(visivel)
}

const algum = computed(() => props.dias.some(diaVisivel))
</script>

<template>
  <div class="agl">
    <div class="agl__filtros" role="group" aria-label="Filtrar por tipo de ativo">
      <button
        v-for="f in filtros"
        :key="f.id"
        type="button"
        class="agl__filtro"
        :aria-pressed="filtro === f.id"
        @click="filtro = f.id"
      >
        {{ f.rotulo }} <span class="agl__filtro-n">{{ f.n }}</span>
      </button>
    </div>

    <p v-if="!algum" class="agl__vazio">Nenhum provento deste tipo com pagamento neste mês.</p>

    <section v-for="dia in dias" v-show="diaVisivel(dia)" :key="dia.data" class="agl__dia">
      <h3 class="agl__dia-titulo">{{ dia.titulo }}</h3>

      <!-- C1 (auditoria 17/12): o HTML do servidor leva as duas formas, como antes (SEO e primeira
           pintura iguais); o navegador hidrata só a que a largura mostra. A outra hidrata se a
           largura mudar. -->
      <LazyAgendaCartoes hydrate-on-media-query="(max-width: 800px)" :dia="dia" :filtro="filtro" />
      <LazyAgendaTabela hydrate-on-media-query="not all and (max-width: 800px)" :dia="dia" :filtro="filtro" />
    </section>
  </div>
</template>

<!-- O prefixo .agl mantém a especificidade do escopo sem gravar um
     atributo data-v em cada célula, inclusive na lista móvel. -->
<style>
.agl .agl__filtros { display: flex; flex-wrap: wrap; gap: 8px; max-width: 1080px; margin: 0 auto clamp(28px, 4vw, 40px); }
.agl .agl__filtro {
  appearance: none; border: 1px solid var(--nu-line); background: transparent; color: var(--nu-ink);
  border-radius: 999px; padding: 8px 14px; font: inherit; font-size: 14px; font-weight: var(--nu-w-medio);
  letter-spacing: var(--nu-ls-texto); cursor: pointer;
}
.agl .agl__filtro[aria-pressed="true"] { background: var(--nu-ink); color: var(--nu-white); border-color: var(--nu-ink); }
.agl .agl__filtro:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.agl .agl__filtro-n { font-variant-numeric: tabular-nums; opacity: .72; }

.agl .agl__vazio {
  max-width: 1080px; margin: 0 auto; color: var(--nu-gray-3); font-size: var(--nu-fs-md); line-height: 1.5;
}

.agl .agl__dia { max-width: 1080px; margin: 0 auto 28px; min-width: 0; }
.agl .agl__dia-titulo {
  margin: 0 0 12px; color: var(--nu-ink); font-size: clamp(18px, 2vw, 22px);
  font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.2;
}

.agl .agl__cards { display: none; list-style: none; margin: 0; padding: 0; }
.agl .agl__card {
  background: var(--nu-white); border-radius: var(--nu-r-panel); padding: 16px 16px 14px;
  box-shadow: var(--nu-shadow-branco); min-width: 0;
}
.agl .agl__card + .agl__card { margin-top: 10px; }
.agl .agl__card-top { display: flex; align-items: center; gap: 10px; min-width: 0; }
.agl .agl__valor { margin-left: auto; color: var(--nu-ink); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; white-space: nowrap; }
.agl .agl__nome { margin: 8px 0 0; color: var(--nu-gray-3); font-size: 14px; line-height: 1.35; overflow-wrap: anywhere; }
.agl .agl__dl { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 16px; margin: 12px 0 0; }
.agl .agl__dl div { min-width: 0; }
.agl .agl__dl dt { margin: 0; color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-medio); }
.agl .agl__dl dd { margin: 2px 0 0; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }

.agl .agl__ticker { color: var(--nu-ink); font-weight: var(--nu-w-forte); letter-spacing: 0.01em; text-decoration: none; }
.agl a.agl__ticker:hover { color: var(--nu-blue-text); }
.agl a.agl__ticker:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; border-radius: 4px; }

.agl .agl__scroll { overflow-x: auto; background: var(--nu-white); border-radius: var(--nu-r-card-lg); box-shadow: var(--nu-shadow-branco); }
.agl .agl__table { width: 100%; border-collapse: collapse; min-width: 760px; }
.agl .agl__table th {
  text-align: left; padding: 14px 12px; color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-medio);
  letter-spacing: 0.04em; text-transform: uppercase; border-bottom: 1px solid var(--nu-line);
}
.agl .agl__table td {
  padding: 12px; border-bottom: 1px solid var(--nu-line-2); color: var(--nu-ink);
  font-size: 14.5px; vertical-align: middle; overflow-wrap: anywhere;
}
.agl .agl__table tr:last-child td { border-bottom: 0; }
.agl .agl__num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.agl .agl__nome-td { min-width: 140px; }
.agl .agl__papel { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }

@media (max-width: 800px) {
  .agl .agl__cards { display: flex; flex-direction: column; }
  .agl .agl__scroll { display: none; }
}
@media (max-width: 420px) {
  .agl .agl__dl { grid-template-columns: 1fr; }
  .agl .agl__card { padding: 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .agl .agl__filtro { transition: none; }
}
</style>
