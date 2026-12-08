<script setup lang="ts">
// PR10 — tabela do conteúdo SEO dentro de um card do design (radius 26,
// max-width 1080 centrado, mesma moldura do card de steps): th eyebrow
// uppercase, linhas com hairline, coluna de destaque azul, tabular-nums,
// scroll horizontal próprio no mobile (regra do app: a página nunca
// scrolla lateralmente). Fundo do card alterna com a banda via tone.
const props = defineProps<{
  columns: string[]
  rows: string[][]
  /** índice da coluna destacada em azul (ex.: Montante Final) */
  accentCol?: number
  /** nota pequena abaixo da tabela (texto verbatim do SEO antigo) */
  note?: string
  tone?: 'cream' | 'white'
  /**
   * Até 600 px, troca a tabela por cartões empilhados (um por linha, rótulo
   * acima do valor): nada de rolagem lateral escondida. Opt-in por página.
   */
  cardsMobile?: boolean
  /**
   * Robustez (11/11/2026): as colunas de número (toda célula começa com um
   * número ou com R$) vão alinhadas pela direita, em coluna, e a última
   * encosta na borda do cartão. Opt-in: a /dividendos fica como está.
   */
  alinharNumeros?: boolean
  /**
   * Quantas linhas a tela mostra (o resto fica no HTML, escondido, e aparece com
   * `abertas`). O botão de abrir é de quem usa (o texto dele é da página): o
   * histórico do /dividendos/[ticker] mostra 12 e abre o resto num toque.
   */
  visiveis?: number
  /** com `visiveis`: mostra todas as linhas */
  abertas?: boolean
}>()
/** a linha i fica escondida? (as que passam de `visiveis`, enquanto não abrir) */
const escondida = (i: number) => props.visiveis != null && !props.abertas && i >= props.visiveis
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()
const NUMERICO = /^[−+-]?\s*(?:R\$\s*)?\d/
const colunasDeNumero = computed(() => {
  const set = new Set<number>()
  if (!props.alinharNumeros || !props.rows.length) return set
  for (let j = 1; j < props.columns.length; j++) {
    if (props.rows.every((r) => NUMERICO.test((r[j] ?? '').trim()))) set.add(j)
  }
  return set
})
</script>

<template>
  <div class="ctc" :class="{ 'ctc--cream': tone === 'cream', 'ctc--cards': cardsMobile, 'ctc--numeros': alinharNumeros }">
    <ul v-if="cardsMobile" class="ctc__cards">
      <li v-for="(r, i) in rows" v-show="!escondida(i)" :key="i" v-contexto-chat="{ id: `tabela:${sobre}:${columns[0]}:${r[0]}`, tipo: 'grafico', rotulo: rotuloComSobre(`${columns[0]} ${r[0]}`, sobre), texto: columns.map((c, j) => `${c}: ${r[j] ?? ''}`).join(' · ') }" class="ctc__card">
        <p class="ctc__card-head"><span class="ctc__card-kicker">{{ columns[0] }}</span>{{ r[0] }}</p>
        <dl class="ctc__card-grid">
          <div v-for="(cell, j) in r.slice(1)" :key="j" class="ctc__card-item">
            <dt>{{ columns[j + 1] }}</dt>
            <dd :class="{ 'ctc__td--accent': j + 1 === accentCol }">{{ cell }}</dd>
          </div>
        </dl>
      </li>
    </ul>
    <!-- a tabela que rola de lado também rola pelo teclado (WCAG 2.1.1) -->
    <div class="ctc__scroll" tabindex="0" role="region" :aria-label="`Tabela: ${columns.join(', ')}`">
      <table class="ctc__table">
        <thead>
          <tr><th v-for="(c, j) in columns" :key="c" :class="{ ctc__num: colunasDeNumero.has(j) }">{{ c }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in rows" v-show="!escondida(i)" :key="i" v-contexto-chat="{ id: `tabela:${sobre}:${columns[0]}:${r[0]}`, tipo: 'grafico', rotulo: rotuloComSobre(`${columns[0]} ${r[0]}`, sobre), texto: columns.map((c, j) => `${c}: ${r[j] ?? ''}`).join(' · ') }">
            <td v-for="(cell, j) in r" :key="j" :class="{ 'ctc__td--accent': j === accentCol, ctc__num: colunasDeNumero.has(j) }">{{ cell }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="note" class="ctc__note">{{ note }}</p>
  </div>
</template>

<style scoped>
/* Identidade nova (07/12/2026): a tabela calma do canvas (ZPrecoTeto). Cartão
   branco de raio 24 com o anel e a sombra fria; o cabeçalho de 44px quase
   branco, em 13px 600 cinza, sem caixa alta; linhas de 56px com o fio creme;
   respiro lateral de 24px. O tom 'cream' fica aceito e sai igual. */
.ctc {
  background: var(--nu-white);
  border-radius: var(--nu-r-cartao-g);
  box-shadow: var(--nu-cartao-sombra);
  overflow: hidden;
  max-width: 1080px;
}
.ctc__scroll { overflow-x: auto; }
.ctc__table { width: 100%; border-collapse: collapse; min-width: 520px; font-variant-numeric: tabular-nums; }
.ctc__table th {
  height: 44px; padding: 0 16px 0 24px; background: var(--nu-tabela-cabeca); border-bottom: 1px solid var(--nu-painel-fio);
  color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); text-align: left; white-space: nowrap;
}
.ctc__table td {
  height: 56px; padding: 8px 16px 8px 24px; border-top: 1px solid var(--nu-cartao-fio);
  color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45;
}
.ctc__table tbody tr:first-child td { border-top: 0; }
.ctc__table th:last-child, .ctc__table td:last-child { padding-right: 24px; }
.ctc__table td:first-child { font-weight: var(--nu-w-medio); }
.ctc__td--accent { color: var(--nu-blue-text) !important; font-weight: var(--nu-w-medio) !important; }
/* números pela direita, em coluna */
.ctc--numeros .ctc__num { text-align: right; }
.ctc__cards { display: none; }
@media (max-width: 600px) {
  .ctc--cards .ctc__scroll { display: none; }
  .ctc--cards .ctc__cards {
    display: flex; flex-direction: column; gap: 0;
    list-style: none; margin: 0; padding: 0;
  }
  /* no celular os cartões empilham dentro do cartão branco, separados pelo fio */
  .ctc--cards { padding: 4px 20px; }
  .ctc--cards .ctc__note { padding-left: 0; padding-right: 0; }
  .ctc__card { padding: 16px 0; }
  .ctc__card + .ctc__card { border-top: 1px solid var(--nu-cartao-fio); }
  .ctc__card-head {
    margin: 0 0 10px; color: var(--nu-ink); font-size: var(--nu-fs-md);
    font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums;
  }
  .ctc__card-kicker {
    display: block; margin-bottom: 2px; color: var(--nu-gray); font-size: var(--nu-fs-xs);
    font-weight: var(--nu-w-medio); line-height: 1.3;
  }
  .ctc__card-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px 16px; margin: 0;
  }
  .ctc__card-item { min-width: 0; }
  .ctc__card-item dt {
    color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); line-height: 1.3;
  }
  .ctc__card-item dd {
    margin: 2px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-md);
    font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; line-height: 1.4;
    overflow-wrap: anywhere;
  }
}
.ctc__note {
  margin: 0; padding: 12px 24px 16px; border-top: 1px solid var(--nu-cartao-fio); color: var(--nu-gray); font-size: 13px;
  font-weight: var(--nu-w-texto); line-height: 1.6;
}
</style>
