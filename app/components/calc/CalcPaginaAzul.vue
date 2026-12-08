<script setup lang="ts">
// O topo das outras calculadoras no desenho novo (site novo, 07/12/2026). O
// modelo é a preço teto refeita (ZPrecoTeto, C5Calc, FCalc): o topo azul com a
// trilha, o H1 de sempre pequeno e o RESULTADO da conta como número gigante; o
// cartão da conta encaixado sobre a borda do azul ("a conta à esquerda e o
// resultado grande", n_f_FCalc); logo abaixo, a caixa de conversa com a
// pergunta já escrita a partir do resultado (n_num_calc, item 3).
//
// Tem os mesmos slots do CalcConta (o cartão de antes), para cada calculadora
// trocar uma peça pela outra sem mexer na conta:
//   h1, apoio → o H1 da página e a linha de apoio, no alto do azul
//   title     → o H2 escondido da seção (segue no DOM, como no CalcConta)
//   frase     → a conta escrita como frase, com os campos que se mexem
//   topo      → o "Contas guardadas" ao lado da frase
//   lado      → o que vai ao lado do número, depois do selo e da explicação
//   numero-vazio → no lugar do número quando a conta ainda não tem resultado
//   acoes     → "Salvar esta conta" e "Compartilhar"
//   grafico   → a curva da conta, no cartão
//   premissas → o resto da conta, fechado e já preenchido
//   depois    → o detalhe da conta, no pé do cartão
// O número vem pela prop `numero` (o mesmo objeto que ia para o CalcNumero:
// legenda, valor, unidade, selo, tom, explica). O que a conta calcula não muda:
// aqui só se escolhe onde cada pedaço aparece.
import type { ContextoDaConversa, SugestaoDaConversa } from '~/components/nu/NuConversa.vue'

export interface NumeroDaConta {
  legenda: string
  valor: string
  unidade?: string
  selo?: string
  tom?: 'azul' | 'ok' | 'falta'
  explica?: string
}

const props = withDefaults(defineProps<{
  trilha: { name: string; path: string }[]
  numero: NumeroDaConta | null
  /** a pergunta escrita a partir do resultado */
  pergunta: string
  /** o que vai junto da pergunta no seletor ("Esta conta") */
  contexto?: ContextoDaConversa | null
  sugestoes?: SugestaoDaConversa[]
  tituloConversa?: string
  sectionId?: string
  /** compatível com o CalcConta: o fundo é sempre o creme da página */
  bg?: 'white' | 'cream'
}>(), {
  contexto: null,
  sugestoes: undefined,
  tituloConversa: 'Ficou com dúvida sobre a conta? Pergunte.',
  sectionId: undefined,
  bg: undefined,
})

const { perfil } = useMoldura()

const partes = computed(() => {
  const n = props.numero
  if (!n) return null
  const p = partesDoNumero(n.valor)
  const sufixo = [p.sufixo, n.unidade].filter(Boolean).join('') || undefined
  return { ...p, sufixo, ...tamanhoDoAzul({ valor: p.valor, moeda: p.moeda, sufixo }) }
})
const rotuloDoNumero = computed(() => (props.numero ? `${props.numero.legenda} ${props.numero.valor}${props.numero.unidade ?? ''}` : ''))

/* ——— a conversa, logo abaixo da conta ———
   A pergunta entra no campo depois de montar (o HTML do servidor leva a mesma
   pergunta como exemplo do campo vazio) e acompanha a conta enquanto a pessoa
   não escreveu outra coisa: o mesmo jeito da preço teto. */
const textoDaConversa = ref('')
let escrita = ''
onMounted(() => {
  watch(() => props.pergunta, (q) => {
    if (textoDaConversa.value && textoDaConversa.value !== escrita) return
    textoDaConversa.value = q
    escrita = q
  }, { immediate: true })
})
</script>

<template>
  <div class="cpa">
    <NuAzul rotulo="O resultado da conta" :encaixe="false" class="cpa__azul">
      <template #linha-topo>
        <NuTrilha :crumbs="trilha" class="cpa__trilha" />
      </template>
      <template v-if="perfil === 'visitante'" #acoes>
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>

      <template #numero>
        <h1 class="cpa__h1 nu-t4-in"><slot name="h1" /></h1>
        <p v-if="$slots.apoio" class="cpa__apoio nu-t4-in"><slot name="apoio" /></p>
        <template v-if="numero && partes">
          <p class="cpa__legenda nu-t4-in">{{ numero.legenda }}</p>
          <NuAzulNumero
            :moeda="partes.moeda" :valor="partes.valor" :sufixo="partes.sufixo"
            :maximo="partes.maximo" :minimo="partes.minimo" :rotulo="rotuloDoNumero"
          />
        </template>
        <div v-else class="cpa__vazio"><slot name="numero-vazio" /></div>
      </template>

      <template v-if="numero?.selo || numero?.explica || $slots.lado" #lado>
        <div
          v-contexto-chat="numero ? { id: `conta:${numero.legenda}`, tipo: 'grafico', rotulo: rotuloCurto(numero.legenda.replace(/[,:]\s*$/, ''), 30), texto: [rotuloDoNumero, numero.selo, numero.explica].filter(Boolean).join('\n') } : undefined"
          class="cpa__lado" aria-live="polite"
        >
          <p v-if="numero?.selo" class="cpa__selo" :class="[numero.tom ? `cpa__selo--${numero.tom}` : '', { 'cpa__selo--longo': numero.selo.length > 34 }]">{{ numero.selo }}</p>
          <p v-if="numero?.explica" class="cpa__explica">{{ numero.explica }}</p>
          <slot name="lado" />
        </div>
      </template>
    </NuAzul>

    <div class="cpa__coluna">
      <!-- ============ A conta, encaixada na borda do azul ============ -->
      <section :id="sectionId" class="cpa__cartao nu-t4-in">
        <h2 v-if="$slots.title" class="nu-sr-only"><slot name="title" /></h2>
        <div class="cpa__grade" :class="{ 'cpa__grade--sem-grafico': !$slots.grafico }">
          <div class="cpa__conta">
            <div class="cpa__cabeca">
              <div class="cpa__frase"><slot name="frase" /></div>
              <div v-if="$slots.topo" class="cpa__topo"><slot name="topo" /></div>
            </div>
            <div v-if="$slots.acoes" class="cpa__acoes"><slot name="acoes" /></div>
          </div>
          <div v-if="$slots.grafico" class="cpa__grafico"><slot name="grafico" /></div>
        </div>
        <div v-if="$slots.premissas" class="cpa__premissas"><slot name="premissas" /></div>
        <div v-if="$slots.depois" class="cpa__depois"><slot name="depois" /></div>
      </section>

      <!-- ============ A conversa, com a pergunta já escrita a partir do resultado ============ -->
      <div class="cpa__conversa">
        <p class="cpa__conversa-titulo">{{ tituloConversa }}</p>
        <p class="cpa__conversa-sub">A Aportou explica a conta, aqui ou no WhatsApp. Sem criar conta.</p>
        <NuConversa
          v-model:valor="textoDaConversa" :largura="820" :contexto="contexto"
          :exemplos="[pergunta]" :sugestoes="sugestoes"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Medidas da preço teto (ZPrecoTeto/C5Calc, 1440): o pé do azul alto para o
   cartão subir 96px, raio 24, a conversa de 820 logo abaixo. */
section.cpa__azul.naz { padding-bottom: 136px; }
.cpa__trilha :deep(.ntr__link), .cpa__trilha :deep(.ntr__aqui) { min-height: 40px; color: var(--nu-azul-apoio); font-size: 14px; font-weight: var(--nu-w-texto); }
.cpa__trilha :deep(.ntr__aqui) { color: var(--nu-white); }
.cpa__trilha :deep(.ntr__link:hover) { color: var(--nu-white); }
.cpa__trilha :deep(.ntr__link:focus-visible) { outline-color: var(--nu-white); }
.cpa__trilha :deep(.ntr__sep) { color: var(--nu-azul-apoio); opacity: .7; }

/* o H1 de sempre, pequeno, no lugar da chamada do quadro */
.cpa__h1 {
  margin: 22px 0 0; max-width: 640px; color: var(--nu-white); font-size: 18px; font-weight: var(--nu-w-medio);
  letter-spacing: -0.005em; line-height: 1.35;
}
.cpa__apoio { margin: 4px 0 0; max-width: 640px; color: var(--nu-azul-apoio); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.4; animation-delay: .05s; }
.cpa__legenda { margin: 14px 0 20px; max-width: 640px; color: var(--nu-azul-apoio); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.4; animation-delay: .1s; }
.cpa__vazio { margin-top: 18px; color: var(--nu-white); }
/* o que a conta põe no lugar do número (vazio, erro, esqueleto) fala branco sobre o azul */
.cpa__vazio :deep(p) { color: var(--nu-azul-apoio); }
.cpa__vazio :deep([role='alert'] p) { color: var(--nu-white); }
.cpa__vazio :deep([aria-busy='true'] > *) { opacity: .55; }

.cpa__lado { width: 430px; max-width: 100%; display: flex; flex-direction: column; gap: 10px; }
.cpa__selo {
  margin: 0; color: var(--nu-white); font-size: 28px; font-weight: var(--nu-w-display);
  letter-spacing: -0.02em; line-height: 1.15; font-variant-numeric: tabular-nums;
}
.cpa__selo--longo { font-size: 22px; line-height: 1.25; }
.cpa__selo--ok { color: var(--nu-azul-alta); }
.cpa__selo--falta { color: var(--nu-azul-queda); }
.cpa__explica { margin: 0; color: var(--nu-azul-apoio); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; }

.cpa__coluna { padding: 0 var(--nu-coluna); }

/* o cartão da conta, encaixado na borda do azul */
.cpa__cartao {
  position: relative; z-index: 2; margin-top: -96px; padding: 24px 28px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-m);
  box-shadow: 0 0 0 1px rgba(17, 24, 39, .06), 0 18px 40px -20px rgba(12, 28, 80, .35), 0 40px 80px -50px rgba(16, 57, 189, .45);
  animation-delay: .25s;
}
.cpa__grade { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 460px); gap: 24px 48px; align-items: start; }
.cpa__grade--sem-grafico { grid-template-columns: minmax(0, 1fr); }
.cpa__conta { display: flex; flex-direction: column; gap: 20px; min-width: 0; height: 100%; }
.cpa__cabeca { display: flex; align-items: flex-start; gap: 16px; }
.cpa__frase { flex: 1; min-width: 0; }
/* a frase no tamanho do cartão (no CalcConta ela era o título da página) */
.cpa__frase :deep(.cfr) { font-size: clamp(22px, 2.3vw, 30px); line-height: 1.6; }
.cpa__topo { flex: none; }
.cpa__acoes { margin-top: auto; }
.cpa__grafico { min-width: 0; padding: 14px 16px 10px; border-radius: 16px; background: var(--nu-page); }
.cpa__premissas { margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--nu-line-2); }
.cpa__depois { margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--nu-line-2); }

/* a conversa logo abaixo da conta */
.cpa__conversa { margin-top: 44px; }
.cpa__conversa-titulo { margin: 0; text-align: center; color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; }
.cpa__conversa-sub { margin: 6px 0 18px; text-align: center; color: var(--nu-gray); font-size: 14.5px; font-weight: var(--nu-w-texto); }

@media (max-width: 1180px) {
  .cpa__grade { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  /* uma coluna: a frase, a curva e, no pé, salvar e compartilhar */
  .cpa__conta { display: contents; }
  .cpa__cabeca { order: 0; }
  .cpa__grafico { order: 1; }
  .cpa__acoes { order: 2; margin-top: 0; }
}
@media (max-width: 1023px) {
  section.cpa__azul.naz { padding-bottom: 72px; }
  .cpa__h1 { margin-top: 10px; font-size: 14px; }
  .cpa__apoio { font-size: 13.5px; }
  .cpa__legenda { margin: 10px 0 12px; font-size: 13.5px; }
  .cpa__selo, .cpa__selo--longo { font-size: 20px; }
  .cpa__explica { font-size: 13.5px; }
  .cpa__lado { width: 100%; }
  .cpa__cartao { margin-top: -56px; padding: 16px 14px 18px; border-radius: 22px; }
  .cpa__cabeca { flex-direction: column-reverse; gap: 10px; }
  .cpa__frase :deep(.cfr) { font-size: 22px; line-height: 1.7; }
  .cpa__topo { align-self: flex-end; }
  .cpa__grafico { padding: 10px 10px 6px; }
  .cpa__conversa { margin-top: 32px; }
  .cpa__conversa-titulo, .cpa__conversa-sub { text-align: left; }
  .cpa__conversa-titulo { font-size: 20px; }
}
</style>

<style>
/* ——— O corpo das calculadoras no desenho novo (fora do escopo: as páginas usam) ———
   Depois da conta e da conversa: os cenários e listas à vista, os textos longos
   em sanfonas fechadas (CalcBand/CalcSplit com `sanfona`, os mesmos H2), as
   perguntas no cartão branco, as outras calculadoras e o pé com a fonte.
   As medidas são as da preço teto (ptz__*). */
.cpa-corpo { display: flex; flex-direction: column; padding: 0 var(--nu-coluna); }
.cpa-corpo > * { min-width: 0; }
.cpa-sanfonas { margin-top: 64px; border-top: 1px solid var(--nu-cream-line); }
.cpa-secao { margin-top: 88px; }
.cpa-secao--perto { margin-top: 56px; }
.cpa-h2 { margin: 0; color: var(--nu-ink); font-size: 30px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; }
.cpa-dek { margin: 8px 0 0; max-width: 720px; color: var(--nu-gray); font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.6; }
.cpa-dek p { margin: 0; }
.cpa-dek a { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 3px; }

/* os cenários e atalhos: fichas brancas pequenas */
.cpa-fichas { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr)); gap: 10px; margin-top: 20px; }
.cpa-ficha {
  display: flex; flex-direction: column; gap: 3px; padding: 14px 18px; border-radius: 16px;
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cpa-ficha:hover { transform: translateY(-1px); box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 16px 36px -18px rgba(12, 21, 36, .26); }
.cpa-ficha:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cpa-ficha__titulo { font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.3; }
.cpa-ficha__sub { color: var(--nu-gray); font-size: 13.5px; line-height: 1.4; }

/* perguntas: o título à esquerda, o cartão branco à direita */
.cpa-faq { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 72px; align-items: start; margin-top: 96px; }
.cpa-faq__lado { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.cpa-faq__lado .cpi { margin-top: 6px; }
.cpa-faq__cartao { padding: 4px 28px; background: var(--nu-white); border-radius: var(--nu-r-cartao-m); box-shadow: var(--nu-cartao-sombra); }
.cpa-faq__cartao .nfa { border-top: 0; }
.cpa-faq__cartao .nfa__item:last-child { border-bottom: 0; }

/* rankings e outras calculadoras: os cartões brancos pequenos do quadro */
.cpa-cartoes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 20px; }
.cpa-cartao {
  display: flex; flex-direction: column; gap: 4px; padding: 18px 20px; border-radius: 16px;
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cpa-cartao:hover { transform: translateY(-1px); box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 16px 36px -18px rgba(12, 21, 36, .26); }
.cpa-cartao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cpa-cartao__titulo { margin: 0; font-size: 16px; font-weight: var(--nu-w-medio); line-height: 1.3; }
.cpa-cartao__sub { margin: 0; color: var(--nu-gray); font-size: 13.5px; line-height: 1.45; }

/* a metodologia (E-E-A-T) e o pé com a fonte */
.cpa-nota { margin-top: 40px; padding: 22px 24px; border-radius: 16px; background: var(--nu-white); box-shadow: var(--nu-cartao-anel); }
.cpa-nota p { margin: 0; color: var(--nu-gray-3); font-size: 14.5px; line-height: 1.6; }
.cpa-nota p + p { margin-top: 8px; }
.cpa-nota p:first-child { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.cpa-nota a { text-decoration: underline; }
.cpa-nota a:hover { color: var(--nu-blue-text); }
.cpa-pe { display: flex; flex-direction: column; gap: 12px; margin-top: 48px; }
.cpa-pe .cms.cms { padding: 12px 0 18px; background: transparent; }
.cpa-pe__fonte { margin: 0; padding-top: 24px; border-top: 1px solid var(--nu-cream-line); color: var(--nu-gray); font-size: 13.5px; line-height: 1.5; }

/* as peças de sempre que trazem a própria margem lateral: dentro do corpo, a
   margem é a da coluna */
.cpa-corpo > .cft.cft { padding: 0; }
.cpa-corpo > .nvt.nvt { padding-left: 0; padding-right: 0; background: transparent; }
.cpa-corpo > .nvt.nvt { margin-top: 56px; padding-bottom: 0; }

/* o convite de criar conta saiu de perto do resultado (n_num_calc, item 2):
   na tela, a faixa compacta desce para depois das perguntas; no HTML segue no
   lugar de sempre (a ordem dos H2 não muda) */
.cpa-corpo > .cpa-convite.cpa-convite { order: 9; margin-top: 72px; padding-bottom: 0; }
.cpa-corpo > .cpa-fim { order: 10; }
.cpa-corpo > .cpa-final.cpa-final { order: 11; margin-top: 56px; padding-bottom: 0; }
.cpa-corpo > .cpa-pe { order: 12; }

@media (max-width: 1023px) {
  .cpa-sanfonas { margin-top: 48px; }
  .cpa-secao { margin-top: 64px; }
  .cpa-h2 { font-size: 24px; }
  .cpa-dek { font-size: 15px; }
  .cpa-faq { grid-template-columns: minmax(0, 1fr); gap: 20px; margin-top: 64px; }
  .cpa-faq__cartao { padding: 0 18px; }
  .cpa-cartoes { grid-template-columns: minmax(0, 1fr); }
}
</style>
