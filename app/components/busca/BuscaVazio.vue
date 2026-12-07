<script setup lang="ts">
// O campo vazio da /busca (07/12/2026, quadros Y1BuscaVazio e _cel). No
// computador, um cartão em duas colunas: à esquerda as buscas recentes e as
// maiores ações da B3 em cartõezinhos; à direita, na coluna creme, as
// calculadoras e as perguntas prontas. No celular, cartões em fila: recentes,
// as ações em duas colunas e um cartão com calculadoras e perguntas.
// Só o que tem dado: sem recente guardada, o bloco some; as ações são as
// maiores pelo valor de mercado do próprio índice (esqueleto até chegar); as
// perguntas prontas não afirmam nada sobre o dia.
// As setas andam por tudo, na ordem de leitura: recentes, ações, calculadoras,
// perguntas (a contagem é da página, os ids são busca-op-N).
import type { BuscaItem } from '~/composables/useBuscaIndex'

const props = defineProps<{
  recentes: BuscaItem[]
  acoes: BuscaItem[]
  /** as ações ainda chegando: esqueleto no lugar dos cartões */
  carregandoAcoes: boolean
  calculadoras: BuscaItem[]
  perguntas: string[]
  ativo: number
}>()
const emit = defineEmits<{
  (e: 'escolher', item: BuscaItem, ev: MouseEvent): void
  (e: 'perguntar', texto: string): void
  (e: 'marcar', i: number): void
  (e: 'limpar'): void
}>()

const iAcoes = computed(() => props.recentes.length)
const iCalc = computed(() => iAcoes.value + props.acoes.length)
const iPerg = computed(() => iCalc.value + props.calculadoras.length)
const tiles = computed(() => props.acoes.map((a, i) => tileFor(a.ticker ?? a.titulo, null, i)))
</script>

<template>
  <div id="busca-lista" class="bvz" role="listbox" aria-label="Sugestões da busca">
    <div class="bvz__esq">
      <section v-if="props.recentes.length" class="bvz__bloco bvz__bloco--recentes" aria-labelledby="bvz-rec">
        <div class="bvz__cab">
          <span id="bvz-rec" class="bvz__rotulo">Buscas recentes</span>
          <button type="button" class="bvz__acao" @click="emit('limpar')">Limpar</button>
        </div>
        <div class="bvz__linhas">
          <BuscaLinha
            v-for="(it, i) in props.recentes" :id="`busca-op-${i}`" :key="it.id"
            :item="it" :posicao="i" :ativo="props.ativo === i"
            @escolher="emit('escolher', it, $event)" @marcar="emit('marcar', i)"
          />
        </div>
      </section>

      <section class="bvz__bloco bvz__bloco--acoes" aria-labelledby="bvz-acoes">
        <div class="bvz__cab">
          <span id="bvz-acoes" class="bvz__rotulo">Ações</span>
          <NuxtLink to="/rankings" class="bvz__acao bvz__acao--forte">Ver os rankings</NuxtLink>
        </div>
        <div class="bvz__grade">
          <template v-if="props.carregandoAcoes">
            <div v-for="i in 6" :key="i" class="bvz__acao-cartao bvz__acao-cartao--sk" aria-hidden="true">
              <span class="bvz__ac-topo">
                <NuSkeleton variant="block" width="36px" height="36px" radius="chip" />
                <span class="bvz__ac-nomes"><NuSkeleton variant="line" width="56px" height="14px" radius="chip" /><NuSkeleton variant="line" width="72px" height="11px" radius="chip" /></span>
              </span>
              <NuSkeleton variant="line" width="100%" height="16px" radius="chip" />
            </div>
          </template>
          <NuxtLink
            v-for="(a, i) in props.acoes" v-else :id="`busca-op-${iAcoes + i}`" :key="a.id"
            :to="a.href" data-sem-espiar class="bvz__acao-cartao" :class="{ 'bvz__acao-cartao--ativo': props.ativo === iAcoes + i }"
            role="option" :aria-selected="props.ativo === iAcoes + i"
            @click="emit('escolher', a, $event)" @mousemove="props.ativo !== iAcoes + i && emit('marcar', iAcoes + i)"
          >
            <span class="bvz__ac-topo">
              <NuAssetLogo :ticker="a.ticker!" :letter="a.ticker!.charAt(0)" :tile-bg="tiles[i]![0]" :tile-fg="tiles[i]![1]" :size="36" :radius="10" />
              <span class="bvz__ac-nomes">
                <span class="bvz__ac-tk">{{ a.titulo }}</span>
                <span class="bvz__ac-nome">{{ a.nome ?? a.sub }}</span>
              </span>
            </span>
            <span class="bvz__ac-pe">
              <span class="bvz__ac-preco">{{ a.valor }}</span>
              <span v-if="a.pct" class="bvz__ac-pct" :class="a.dir === 'down' ? 'bvz__ac-pct--down' : 'bvz__ac-pct--up'">{{ a.dir === 'down' ? '▼' : '▲' }} {{ a.pct }}</span>
            </span>
          </NuxtLink>
        </div>
      </section>
    </div>

    <div class="bvz__dir">
      <section class="bvz__bloco" aria-labelledby="bvz-calc">
        <div class="bvz__cab"><span id="bvz-calc" class="bvz__rotulo">Calculadoras</span></div>
        <div class="bvz__linhas">
          <BuscaLinha
            v-for="(it, i) in props.calculadoras" :id="`busca-op-${iCalc + i}`" :key="it.id"
            :item="it" :posicao="i" :ativo="props.ativo === iCalc + i"
            :class="{ 'bvz__so-pc': i >= 2 }"
            @escolher="emit('escolher', it, $event)" @marcar="emit('marcar', iCalc + i)"
          />
        </div>
      </section>
      <section class="bvz__bloco" aria-labelledby="bvz-perg">
        <div class="bvz__cab"><span id="bvz-perg" class="bvz__rotulo">Perguntas prontas</span></div>
        <div class="bvz__linhas">
          <button
            v-for="(t, i) in props.perguntas" :id="`busca-op-${iPerg + i}`" :key="t"
            type="button" class="bvz__perg" :class="{ 'bvz__perg--ativo': props.ativo === iPerg + i }"
            role="option" :aria-selected="props.ativo === iPerg + i"
            @click="emit('perguntar', t)" @mousemove="props.ativo !== iPerg + i && emit('marcar', iPerg + i)"
          >
            <BuscaIcone nome="pergunta" class="bvz__perg-icone" />
            <span class="bvz__perg-txt">{{ t }}</span>
            <BuscaIcone nome="chevron" :tamanho="16" class="bvz__seta" />
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.bvz {
  display: grid; grid-template-columns: minmax(0, 1fr) 340px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both;
}
.bvz__esq { padding: 6px 10px 18px; display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.bvz__dir {
  padding: 6px 10px 18px; display: flex; flex-direction: column; gap: 10px; min-width: 0;
  background: var(--bsc-painel); border-left: 1px solid var(--nu-band); border-radius: 0 24px 24px 0;
}
.bvz__cab { display: flex; align-items: center; justify-content: space-between; padding: 14px 14px 6px; }
.bvz__rotulo { font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.bvz__acao {
  font: inherit; font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-gray); background: none; border: 0; padding: 4px 2px; cursor: pointer;
  border-radius: 6px; transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.bvz__acao--forte { color: var(--nu-ink); }
.bvz__acao:hover { color: var(--nu-blue-text); }
.bvz__acao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.bvz__linhas { display: flex; flex-direction: column; }

.bvz__grade { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 4px 14px; }
.bvz__acao-cartao {
  display: flex; flex-direction: column; gap: 12px; padding: 16px; border-radius: 18px; background: var(--nu-white);
  box-shadow: 0 0 0 1px var(--bsc-cartao-fio); color: var(--nu-ink); -webkit-tap-highlight-color: transparent;
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida), background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.bvz__acao-cartao:hover { color: var(--nu-ink); }
.bvz__acao-cartao--ativo { background: var(--bsc-marcada); box-shadow: 0 0 0 1px var(--nu-line-2); }
.bvz__acao-cartao:active { transform: scale(.98); }
.bvz__acao-cartao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.bvz__ac-topo { display: flex; align-items: center; gap: 10px; min-width: 0; }
.bvz__ac-nomes { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.bvz__ac-tk { font-size: 15px; font-weight: var(--nu-w-forte); }
.bvz__ac-nome { font-size: 12.5px; color: var(--nu-gray); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bvz__ac-pe { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.bvz__ac-preco { font-size: 17px; font-weight: var(--nu-w-texto); letter-spacing: -0.01em; white-space: nowrap; font-variant-numeric: tabular-nums; }
.bvz__ac-pct { font-size: 12px; font-weight: var(--nu-w-medio); white-space: nowrap; font-variant-numeric: tabular-nums; }
.bvz__ac-pct--up { color: var(--nu-green-text); }
.bvz__ac-pct--down { color: var(--nu-red-text); }

.bvz__perg {
  display: flex; align-items: center; gap: 12px; min-height: 50px; padding: 0 14px; border: 0; border-radius: 14px;
  background: none; text-align: left; font: inherit; color: var(--nu-ink); cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor), box-shadow var(--nu-dur-rapida) var(--nu-ease-cor);
}
.bvz__perg--ativo { background: var(--bsc-marcada); box-shadow: inset 0 0 0 1px var(--nu-line-2); }
.bvz__perg:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -1px; }
.bvz__perg-icone { color: var(--nu-blue); }
.bvz__perg-txt { flex: 1; font-size: 14.5px; font-weight: var(--nu-w-texto); line-height: 1.3; padding: 8px 0; }
.bvz__seta { color: var(--bsc-chevron); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.bvz__perg:hover .bvz__seta, .bvz__perg--ativo .bvz__seta { transform: translateX(2px); }

@media (max-width: 1023px) {
  /* celular: cartões em fila (recentes; as ações soltas, em duas colunas; calculadoras e perguntas) */
  .bvz { display: flex; flex-direction: column; gap: 12px; background: none; box-shadow: none; border-radius: 0; }
  .bvz__esq, .bvz__dir { padding: 0; gap: 12px; background: none; border: 0; border-radius: 0; }
  .bvz__bloco--recentes, .bvz__dir {
    background: var(--nu-white); border-radius: 22px; box-shadow: var(--nu-cartao-sombra); padding: 2px 6px 8px;
  }
  .bvz__dir { gap: 0; }
  .bvz__bloco--acoes .bvz__cab { padding: 6px 4px 8px; }
  .bvz__grade { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; padding: 0; }
  .bvz__acao-cartao { padding: 12px; }
  .bvz__so-pc { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .bvz { animation: none; }
  .bvz__acao-cartao, .bvz__perg, .bvz__seta { transition: none; }
  .bvz__acao-cartao:active { transform: none; }
}
</style>
