<script setup lang="ts">
/**
 * A tabela calma do ranking (R1Rankings, 07/12/2026): o cartão branco com
 * dez linhas (posição, logo, nome e ticker, a barrinha e o número, o preço) e
 * "Ver os 50" no pé. TODAS as linhas saem no HTML do servidor; as que passam
 * de dez ficam escondidas até a pessoa abrir (o Google lê a lista inteira).
 *
 * No celular (R1Rankings_cel) a barrinha sai, o preço desce para baixo do
 * número e a coluna da posição encolhe.
 *
 * Quem assina vê, em cada papel que tem, a marca "Na carteira" (os tickers do
 * GET /portfolio/today, useCarteiraNoTopo): só no cliente e depois de montar,
 * igual em servidor e cliente na hidratação.
 *
 * O cabeçalho do cartão (slot #topo) é opcional: o DY põe ali a pergunta
 * "Quer saber quando eles pagam?" com a agenda de dividendos.
 *
 * Props
 *   linhas      as linhas, na ordem do ranking (LinhaCalma)
 *   rotulo      o nome da coluna do número ("DY em 12 meses")
 *   rotuloPreco o nome da coluna do preço ("Preço"); vazio tira a coluna
 *   visiveis    quantas linhas aparecem fechada (10)
 *   pe          o texto do pé ("Ações e BDRs. Atualizado depois do pregão…")
 *   titulo      o aria-label do cartão
 *   ocupada     o dado novo está chegando: a lista fica esmaecida
 */
import type { LinhaCalma } from '~/utils/rankingCalmo'

const props = withDefaults(defineProps<{
  linhas: LinhaCalma[]
  rotulo: string
  rotuloPreco?: string
  visiveis?: number
  pe?: string | null
  titulo?: string
  ocupada?: boolean
}>(), { rotuloPreco: 'Preço', visiveis: 10, pe: null, titulo: 'O ranking', ocupada: false })

const aberta = ref(false)
const id = useId()
const maior = computed(() => Math.max(0, ...props.linhas.map((l) => Math.abs(l.bruto ?? 0))))
const largura = (l: LinhaCalma) => (l.bruto == null || maior.value <= 0 ? 0 : Math.max(2, (Math.abs(l.bruto) / maior.value) * 100))
const temMais = computed(() => props.linhas.length > props.visiveis)

/* quem assina: a marca dos papéis que ele tem (no cliente, depois de montar) */
const { perfil } = useMoldura()
const { carteira, carregar } = useCarteiraNoTopo()
const montado = ref(false)
onMounted(() => { montado.value = true })
watch(perfil, (p) => { if (p === 'assinante') void carregar() }, { immediate: import.meta.client })
const meus = computed(() => (montado.value && perfil.value === 'assinante' ? new Set(carteira.value?.tickers ?? []) : new Set<string>()))

function alternar() {
  aberta.value = !aberta.value
  // fechou: a pessoa volta para o pé da lista curta, não fica perdida lá embaixo
  if (!aberta.value) nextTick(() => document.getElementById(`${id}-pe`)?.scrollIntoView({ block: 'nearest' }))
}
</script>

<template>
  <section class="rcm" :class="{ 'rcm--ocupada': ocupada }" :aria-label="titulo" :aria-busy="ocupada || undefined">
    <div v-if="$slots.topo" class="rcm__topo"><slot name="topo" /></div>
    <table class="rcm__tabela">
      <thead>
        <tr>
          <th scope="col" class="rcm__th rcm__th--pos">#</th>
          <th scope="col" class="rcm__th rcm__th--ativo">Ativo</th>
          <th scope="col" class="rcm__th rcm__th--num">{{ rotulo }}</th>
          <th v-if="rotuloPreco" scope="col" class="rcm__th rcm__th--preco">{{ rotuloPreco }}</th>
        </tr>
      </thead>
      <tbody :id="`${id}-linhas`">
        <tr
          v-for="(l, i) in linhas" v-show="aberta || i < visiveis" :key="`${l.ticker}-${i}`"
          class="rcm__linha" :class="{ 'rcm__linha--minha': meus.has(l.ticker) }"
        >
          <td class="rcm__td rcm__td--pos">{{ i + 1 }}</td>
          <td class="rcm__td rcm__td--ativo">
            <NuxtLink :to="l.href" class="rcm__ativo" :title="`Página de ${l.nome}`">
              <NuAssetLogo v-if="l.logo" class="rcm__logo" :ticker="l.ticker" :letter="l.ticker.charAt(0) || '?'" tile-bg="var(--nu-page)" tile-fg="var(--nu-ink)" :size="36" :radius="10" />
              <span class="rcm__quem">
                <span class="rcm__nome">{{ l.nome }}</span>
                <span class="rcm__sub">{{ l.sub }}<span v-if="meus.has(l.ticker)" class="rcm__minha">Na sua carteira</span></span>
              </span>
            </NuxtLink>
          </td>
          <td class="rcm__td rcm__td--num">
            <span class="rcm__num">
              <span class="rcm__barra" aria-hidden="true"><span :style="{ width: `${largura(l)}%` }" /></span>
              <span class="rcm__valor">{{ l.valor }}<span v-if="rotuloPreco" class="rcm__preco-cel">{{ l.preco }}</span></span>
            </span>
          </td>
          <td v-if="rotuloPreco" class="rcm__td rcm__td--preco">{{ l.preco }}</td>
        </tr>
      </tbody>
    </table>
    <div :id="`${id}-pe`" class="rcm__pe">
      <span v-if="pe" class="rcm__pe-texto">{{ pe }}</span>
      <button
        v-if="temMais" type="button" class="rcm__ver" :aria-expanded="aberta" :aria-controls="`${id}-linhas`"
        @click="alternar"
      >
        {{ aberta ? `Ver só os ${visiveis}` : `Ver os ${linhas.length}` }}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </button>
      <slot name="pe" />
    </div>
  </section>
</template>

<style scoped>
.rcm {
  background: var(--nu-white); border-radius: 20px; box-shadow: var(--nu-cartao-sombra); overflow: hidden;
  transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
}
.rcm--ocupada { opacity: .55; }
.rcm__topo {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 68px; padding: 0 16px 0 24px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--nu-blue) 5%, var(--nu-white)), var(--nu-white) 70%);
  border-bottom: 1px solid var(--nu-line-2);
}
.rcm__tabela { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.rcm__th { height: 40px; padding: 0 0 0 16px; font-size: 13px; font-weight: var(--nu-w-forte); color: var(--nu-gray); text-align: right; white-space: nowrap; }
.rcm__th--pos { width: 28px; padding-left: 24px; text-align: left; }
.rcm__th--ativo { text-align: left; }
.rcm__th--num { width: 210px; }
.rcm__th--preco { width: 100px; padding-right: 24px; }
.rcm__td { height: 56px; padding: 0 0 0 16px; border-top: 1px solid var(--nu-cream-2); }
.rcm__linha { transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor); }
.rcm__linha:hover { background: color-mix(in srgb, var(--nu-page) 65%, var(--nu-white)); }
.rcm__td--pos { padding-left: 24px; font-size: 15px; font-weight: var(--nu-w-texto); color: var(--nu-gray); }
.rcm__ativo { display: flex; align-items: center; gap: 12px; min-width: 0; padding: 6px 0; border-radius: 10px; }
.rcm__ativo:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.rcm__logo { flex: none; box-shadow: 0 0 0 1px rgba(17, 24, 39, .08); }
.rcm__quem { display: flex; flex-direction: column; line-height: 1.3; min-width: 0; }
.rcm__nome {
  font-size: 15px; font-weight: var(--nu-w-texto); color: var(--nu-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px;
  transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.rcm__ativo:hover .rcm__nome { text-decoration-color: var(--nu-line); }
.rcm__sub { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--nu-placeholder); }
.rcm__minha {
  display: inline-flex; align-items: center; height: 18px; padding: 0 7px; border-radius: var(--nu-r-pill);
  background: color-mix(in srgb, var(--nu-blue) 10%, var(--nu-white)); color: var(--nu-blue-text);
  font-size: 11.5px; font-weight: var(--nu-w-forte); white-space: nowrap; animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida);
}
.rcm__linha--minha .rcm__td--pos { color: var(--nu-blue-text); }
.rcm__num { display: flex; align-items: center; justify-content: flex-end; gap: 14px; }
.rcm__barra { display: block; width: 110px; height: 4px; border-radius: var(--nu-r-pill); background: var(--nu-cream-2); overflow: hidden; }
.rcm__barra > span { display: block; height: 4px; background: var(--nu-ink); opacity: .55; }
.rcm__valor { display: flex; flex-direction: column; align-items: flex-end; min-width: 70px; font-size: 15px; font-weight: var(--nu-w-forte); color: var(--nu-ink); white-space: nowrap; }
.rcm__preco-cel { display: none; }
.rcm__td--preco { padding-right: 24px; text-align: right; font-size: 15px; font-weight: var(--nu-w-texto); color: var(--nu-ink); white-space: nowrap; }
.rcm__pe {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 52px; padding: 8px 24px;
  border-top: 1px solid var(--nu-line-2);
}
.rcm__pe-texto { font-size: 13.5px; color: var(--nu-gray); line-height: 1.4; }
.rcm__ver {
  display: inline-flex; align-items: center; gap: 4px; min-height: 40px; margin-left: auto; padding: 0 4px; border: 0; background: none; border-radius: 10px;
  font: inherit; font-size: 14px; font-weight: var(--nu-w-forte); color: var(--nu-ink); cursor: pointer; white-space: nowrap;
  transition: color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.rcm__ver svg { transition: transform var(--nu-dur-media) var(--nu-ease-troca); }
.rcm__ver[aria-expanded="true"] svg { transform: rotate(-90deg); }
.rcm__ver:hover { color: var(--nu-blue-text); }
.rcm__ver:hover svg { transform: translateX(2px); }
.rcm__ver[aria-expanded="true"]:hover svg { transform: rotate(-90deg); }
.rcm__ver:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

/* celular: sem barrinha, o preço embaixo do número, a posição estreita (R1Rankings_cel) */
@media (max-width: 760px) {
  .rcm__topo { min-height: 0; padding: 16px; flex-direction: column; align-items: stretch; }
  .rcm__tabela { table-layout: fixed; }
  .rcm__th { height: 36px; }
  .rcm__td--ativo { overflow: hidden; }
  .rcm__th--pos { padding-left: 12px; width: 32px; color: transparent; }
  .rcm__th--num { width: 118px; padding-right: 16px; white-space: normal; line-height: 1.2; }
  .rcm__th--preco, .rcm__td--preco, .rcm__barra { display: none; }
  .rcm__td { height: 64px; padding-left: 10px; }
  .rcm__td--pos { padding-left: 12px; width: 20px; font-size: 14px; }
  .rcm__td--num { padding-right: 16px; }
  .rcm__logo { width: 34px; height: 34px; }
  .rcm__sub { font-size: 12.5px; }
  .rcm__valor { font-size: 16px; gap: 2px; }
  .rcm__preco-cel { display: block; font-size: 12.5px; font-weight: var(--nu-w-texto); color: var(--nu-gray); line-height: 1.2; }
  .rcm__pe { padding: 6px 16px; flex-wrap: wrap; }
}
</style>
