<script setup lang="ts">
// "Sobre a empresa" do /asset (A1Ativo, 07/12/2026): à esquerda o eyebrow, o
// H2 e o texto; à direita o cartão de fatos (setor, o que o código é, valor de
// mercado, cadência dos proventos, onde negocia). O texto é a primeira seção
// do editorial (o mesmo H2 de antes, "Sobre Petrobras"); sem editorial, os
// parágrafos do resumo factual. As outras seções do editorial (tese, riscos,
// pares, história) seguem nas sanfonas do fim da página. "Controle" do esboço
// não tem dado na API: ficou de fora.
import type { AcaoPayload, AcaoStatRow } from '~/types/acao'
import { tipoDoPapel } from '~/utils/ativoA1'

const props = defineProps<{ a: AcaoPayload; t: string; nome: string; linhas: AcaoStatRow[] }>()

const secao = computed(() => props.a.editorial?.sections[0] ?? null)
const titulo = computed(() => secao.value?.heading ?? `Sobre ${props.nome}`)
const paragrafos = computed(() => (secao.value ? paragrafosDoAtivo(secao.value.body) : props.a.resumo?.paragrafos ?? []))
const eyebrow = computed(() => (props.a.kind === 'fii' || props.a.kind === 'etf' ? 'O fundo' : props.a.kind === 'crypto' ? 'O ativo' : 'A empresa'))
const fatos = computed(() => {
  const out: { l: string; v: string }[] = []
  if (props.a.setorNome) out.push({ l: 'Setor', v: props.a.setorNome })
  const tipo = tipoDoPapel(props.t, props.a.kind)
  if (tipo) out.push({ l: `${props.a.kind === 'stock' ? 'A' : 'O'} ${props.t} é`, v: tipo })
  const vm = props.linhas.find((r) => r.l === 'Valor de Mercado')
  if (vm) out.push({ l: 'Valor de mercado', v: vm.v })
  const freq = props.a.dividends?.rows.find((r) => r.l === 'Frequência')?.v
  if (freq) out.push({ l: props.a.kind === 'fii' ? 'Rendimentos' : 'Proventos', v: freq })
  out.push({ l: 'Negociada na', v: props.a.hero.exchangeLabel || 'B3' })
  return out
})
</script>

<template>
  <section v-if="paragrafos.length" id="sobre" v-contexto-chat="{ id: `editorial:${t}:sobre`, tipo: 'secao', rotulo: rotuloCurto(titulo) }" class="aso">
    <div class="aso__texto">
      <p class="aso__eyebrow">{{ eyebrow }}</p>
      <h2 class="aso__h2">{{ titulo }}</h2>
      <p v-for="(p, i) in paragrafos" :key="i" class="aso__p">{{ p }}</p>
    </div>
    <dl v-if="fatos.length > 1" class="aso__fatos">
      <div v-for="f in fatos" :key="f.l" class="aso__fato"><dt>{{ f.l }}</dt><dd>{{ f.v }}</dd></div>
    </dl>
  </section>
</template>

<style scoped>
.aso { --aso-fio: color-mix(in srgb, var(--nu-lateral-fio) 62%, var(--nu-white)); display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 72px; align-items: start; }
.aso__eyebrow { margin: 0 0 10px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.aso__h2 { margin: 0; font-size: 30px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; color: var(--nu-ink); }
.aso__p { margin: 14px 0 0; max-width: 600px; font-size: 16.5px; line-height: 1.62; color: var(--nu-gray); text-wrap: pretty; }
.aso__h2 + .aso__p { margin-top: 18px; }
.aso__fatos { margin: 4px 0 0; padding: 4px 22px; border-radius: 20px; background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); }
.aso__fato { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 50px; }
.aso__fato + .aso__fato { border-top: 1px solid var(--aso-fio); }
.aso__fato dt { font-size: 14.5px; color: var(--nu-gray); }
.aso__fato dd { margin: 0; font-size: 15px; font-weight: var(--nu-w-medio); text-align: right; color: var(--nu-ink); }
@media (max-width: 1023px) {
  .aso { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .aso__h2 { font-size: 26px; }
  .aso__p { font-size: 16px; }
  .aso__fatos { padding: 4px 18px; }
}
</style>
