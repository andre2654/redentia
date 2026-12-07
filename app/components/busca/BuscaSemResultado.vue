<script setup lang="ts">
// Nada casou (07/12/2026, quadro Y1BuscaSemResultado): a frase com o que foi
// digitado, como conferir o código, os ativos parecidos (pelo prefixo, do
// índice), a pergunta em destaque (o Enter pergunta) e por onde explorar.
// Os parecidos são de verdade (utils/buscaPaginas.ts, prefixosParecidos);
// sem nenhum, o bloco some.
import type { BuscaItem } from '~/composables/useBuscaIndex'

const props = defineProps<{
  texto: string
  parecidos: BuscaItem[]
  /** o prefixo que achou os parecidos ("xp"): ganha o marca-texto */
  prefixo: string
  ativo: number
  apoioDaPergunta: string
}>()
const emit = defineEmits<{
  (e: 'escolher', item: BuscaItem, ev: MouseEvent): void
  (e: 'perguntar'): void
  (e: 'marcar', i: number): void
}>()

/** parece um código de negociação (letras e número no fim): a frase fala de ativo */
const codigo = computed(() => /^[a-z]{3,6}\d{1,2}$/i.test(props.texto.trim()))
const fii = computed(() => /11$/.test(props.texto.trim()))
const exemplo = computed(() => props.parecidos.find((p) => p.classe === (fii.value ? 'REIT' : 'STOCK'))?.titulo ?? (fii.value ? null : 'PETR4'))
const titulo = computed(() => (codigo.value ? `Nenhum ativo chamado ${props.texto.trim().toUpperCase()}.` : `Nada encontrado para «${props.texto.trim()}».`))
const dica = computed(() => {
  if (codigo.value && fii.value) return exemplo.value ? `Confira o código. Fundos imobiliários terminam em 11, como ${exemplo.value}.` : 'Confira o código. Fundos imobiliários terminam em 11.'
  if (codigo.value) return `Confira o código. Ações terminam em 3 ou 4, como ${exemplo.value ?? 'PETR4'}.`
  return 'Confira a grafia ou busque pelo código, como PETR4.'
})
const explore = computed(() => (fii.value
  ? [
      { rotulo: 'Rankings de FIIs', to: '/rankings/fiis', icone: 'ranking' },
      { rotulo: 'Agenda de dividendos', to: '/dividendos/agenda', icone: 'calendario' },
      { rotulo: 'Preço teto de FIIs', to: '/calculadora/preco-teto/fii', icone: 'calc' },
      { rotulo: 'Guias', to: '/guias', icone: 'livro' },
    ]
  : [
      { rotulo: 'Rankings', to: '/rankings', icone: 'ranking' },
      { rotulo: 'Agenda de dividendos', to: '/dividendos/agenda', icone: 'calendario' },
      { rotulo: 'Preço teto', to: '/calculadora/preco-teto', icone: 'calc' },
      { rotulo: 'Guias', to: '/guias', icone: 'livro' },
    ]))
const n = computed(() => props.parecidos.length)
</script>

<template>
  <div id="busca-lista" class="bsr" role="listbox" :aria-label="titulo">
    <div class="bsr__topo">
      <span class="bsr__icone" aria-hidden="true"><BuscaIcone nome="lupa-menos" :tamanho="22" /></span>
      <h2 class="bsr__titulo">{{ titulo }}</h2>
      <p class="bsr__dica">{{ dica }}</p>
    </div>

    <div v-if="n" class="bsr__bloco">
      <div class="bsr__cab">Parecidos com «{{ props.texto.trim() }}»</div>
      <BuscaLinha
        v-for="(it, i) in props.parecidos" :id="`busca-op-${i}`" :key="it.id"
        :item="it" :posicao="i" :ativo="props.ativo === i" :termo="props.prefixo"
        @escolher="emit('escolher', it, $event)" @marcar="emit('marcar', i)"
      />
    </div>
    <div v-if="n" class="bsr__fio" aria-hidden="true" />

    <div class="bsr__bloco">
      <div class="bsr__cab">Ou pergunte</div>
      <BuscaPerguntaCartao
        :id="`busca-op-${n}`" :texto="props.texto.trim()" :apoio="props.apoioDaPergunta" :ativo="props.ativo === n"
        @perguntar="emit('perguntar')" @marcar="emit('marcar', n)"
      />
    </div>

    <nav class="bsr__explore" aria-label="Ou explore">
      <div class="bsr__cab bsr__cab--solto">Ou explore</div>
      <ul class="bsr__chips">
        <li v-for="c in explore" :key="c.to">
          <NuxtLink :to="c.to" class="bsr__chip"><BuscaIcone :nome="c.icone" :tamanho="16" class="bsr__chip-icone" />{{ c.rotulo }}</NuxtLink>
        </li>
      </ul>
    </nav>
  </div>
</template>

<style scoped>
.bsr {
  background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) both;
}
.bsr__topo { padding: 36px 32px 14px; display: flex; flex-direction: column; align-items: flex-start; }
.bsr__icone {
  width: 48px; height: 48px; border-radius: 14px; background: var(--bsc-tile); color: var(--nu-gray);
  display: flex; align-items: center; justify-content: center; margin-bottom: 20px;
}
.bsr__titulo { margin: 0; font-size: 26px; font-weight: var(--nu-w-texto); letter-spacing: -0.025em; line-height: 1.2; overflow-wrap: anywhere; }
.bsr__dica { margin: 8px 0 0; font-size: 15px; color: var(--nu-gray); line-height: 1.45; }
.bsr__bloco { padding: 0 10px; }
.bsr__cab { padding: 14px 14px 6px; font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.bsr__cab--solto { padding: 14px 0 10px; }
.bsr__fio { height: 1px; background: var(--nu-band); margin: 14px 24px 4px; }
.bsr__explore { padding: 10px 24px 28px; }
.bsr__chips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.bsr__chip {
  height: 38px; box-sizing: border-box; padding: 0 12px 0 10px; border-radius: 999px; border: 1px solid var(--nu-line-2); background: var(--nu-white);
  font-size: 14px; font-weight: var(--nu-w-texto); color: var(--nu-ink); display: flex; align-items: center; gap: 8px;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.bsr__chip:hover { color: var(--nu-ink); background: var(--bsc-painel); border-color: var(--nu-line); }
.bsr__chip:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.bsr__chip-icone { color: var(--nu-gray); }
@media (max-width: 1023px) {
  .bsr { border-radius: 22px; }
  .bsr__topo { padding: 24px 20px 8px; }
  .bsr__titulo { font-size: 22px; }
  .bsr__bloco { padding: 0 6px; }
  .bsr__explore { padding: 8px 20px 22px; }
}
@media (prefers-reduced-motion: reduce) { .bsr { animation: none; } .bsr__chip { transition: none; } }
</style>
