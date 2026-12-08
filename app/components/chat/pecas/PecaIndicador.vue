<script setup lang="ts">
// Cartão de indicador (o cartão da carteira): o valor grande, as variações em
// selos, a barra de alocação com a legenda e até cinco destaques. Branco
// sobre o creme do painel (brief 5.4). Conversa 7 do apêndice do brief.
// O ícone do ativo (06/12/2026) nas linhas de destaque que são ativo
// ("HGLG11 +1,9%"). Se alguma linha tem ícone, a que não tem reserva a casa
// vazia, para os rótulos começarem na mesma coluna.
import type { CartaoDeIndicador, LinhaComValor } from '~/types/chat-pecas'

const props = defineProps<{ peca: CartaoDeIndicador }>()

/** as cores da barra de alocação, na ordem dos segmentos (a família da alocação da carteira) */
const CORES = ['var(--nu-alloc-stock)', 'var(--nu-alloc-fii)', 'var(--nu-alloc-fixed)', 'var(--nu-alloc-cash)', 'var(--nu-alloc-crypto)', 'var(--nu-sand)']

const valor = computed(() => valorDaPeca(props.peca.valor, props.peca.unidade ?? 'brl'))
const linhaFmt = (l: LinhaComValor) => valorDaPeca(l.valor, l.unidade ?? 'pct')
/** a cor da alta e da queda só no que é variação (%); um valor em reais fica na tinta */
const sentido = (l: LinhaComValor) => ((l.unidade ?? 'pct') !== 'pct' ? '' : l.valor > 0 ? 'sobe' : l.valor < 0 ? 'cai' : '')

const linhas = computed(() => (props.peca.linhas ?? []).map((l) => ({ ...l, ticker: pareceTicker(l.rotulo) })))
const comIcone = computed(() => linhas.value.some((l) => l.ticker))

const segmentos = computed(() => {
  const s = (props.peca.segmentos ?? []).filter((x) => x.pct > 0)
  const soma = s.reduce((t, x) => t + x.pct, 0) || 1
  return s.map((x, i) => ({ ...x, largura: (x.pct / soma) * 100, cor: CORES[i % CORES.length]!, texto: valorDaPeca(x.pct, 'pct', { sinal: false }) }))
})

const rotulo = computed(() => {
  const p = props.peca
  const partes = [`${p.titulo}: ${valor.value}`]
  for (const v of p.variacoes ?? []) partes.push(`${linhaFmt(v)} ${v.rotulo}`)
  if (segmentos.value.length) partes.push(`alocação: ${segmentos.value.map((s) => `${s.rotulo} ${s.texto}`).join(', ')}`)
  for (const l of p.linhas ?? []) partes.push(`${l.rotulo} ${linhaFmt(l)}`)
  return partes.join('; ')
})
</script>

<template>
  <PecaMoldura :titulo="peca.titulo" :fonte="peca.fonte" :rotulo="rotulo">
    <p class="pin__valor">{{ valor }}</p>
    <ul v-if="peca.variacoes?.length" class="pin__vars">
      <li v-for="v in peca.variacoes" :key="v.rotulo" class="pin__var" :class="`pin__var--${sentido(v) || 'neutro'}`">
        <span class="pin__var-num">{{ linhaFmt(v) }}</span> {{ v.rotulo }}
      </li>
    </ul>

    <div v-if="segmentos.length" class="pin__aloc">
      <div class="pin__barra" aria-hidden="true">
        <span v-for="s in segmentos" :key="s.rotulo" class="pin__seg" :style="{ width: `${s.largura}%`, background: s.cor }" />
      </div>
      <ul class="pin__legenda">
        <li v-for="s in segmentos" :key="s.rotulo" class="pin__leg">
          <span class="pin__ponto" :style="{ background: s.cor }" aria-hidden="true" />
          <span class="pin__leg-rot">{{ s.rotulo }}</span>
          <span class="pin__leg-pct">{{ s.texto }}</span>
        </li>
      </ul>
    </div>

    <ul v-if="linhas.length" class="pin__linhas">
      <li v-for="(l, k) in linhas" :key="l.rotulo" class="pin__linha" :class="{ 'pin__linha--icone': comIcone }">
        <span v-if="comIcone" class="pin__icone">
          <ChatLogoDoAtivo v-if="l.ticker" :ticker="l.ticker" :tamanho="40" :raio="12" :indice="k" />
        </span>
        <span class="pin__linha-rot">{{ l.rotulo }}</span>
        <span class="pin__linha-val" :class="sentido(l) && `pin__linha-val--${sentido(l)}`">{{ linhaFmt(l) }}</span>
      </li>
    </ul>
  </PecaMoldura>
</template>

<style scoped>
.pin__valor {
  margin: 0; color: var(--nu-ink); font-size: 34px; font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-display); line-height: 1.05;
  overflow-wrap: anywhere;
}
.pin__vars { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 0; padding: 0; list-style: none; }
.pin__var {
  padding: 3px 10px; border-radius: var(--nu-r-pill); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.5;
  background: var(--nu-cream); color: var(--nu-gray-3);
}
.pin__var-num { font-weight: var(--nu-w-forte); }
.pin__var--sobe { background: var(--nu-green-bg); color: var(--nu-green-text); }
.pin__var--cai { background: var(--nu-red-bg); color: var(--nu-red-text); }

.pin__aloc { margin-top: 16px; }
.pin__barra { display: flex; gap: 2px; height: 10px; border-radius: var(--nu-r-pill); overflow: hidden; }
.pin__seg { display: block; min-width: 3px; transform-origin: left; animation: pin-crescer var(--nu-dur-entrada) var(--nu-ease-saida) both; }
@keyframes pin-crescer { from { transform: scaleX(0); } }
.pin__legenda { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; margin: 10px 0 0; padding: 0; list-style: none; }
.pin__leg { display: flex; align-items: center; gap: 7px; min-width: 0; font-size: var(--nu-fs-dense); line-height: 1.4; }
.pin__ponto { flex: none; width: 8px; height: 8px; border-radius: 50%; }
.pin__leg-rot { flex: 1; min-width: 0; color: var(--nu-gray); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pin__leg-pct { flex: none; color: var(--nu-ink); font-weight: var(--nu-w-forte); }

.pin__linhas { margin: 14px 0 0; padding: 0; list-style: none; }
.pin__linha {
  display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 9px 0;
  border-top: 1px solid var(--nu-cartao-fio); font-size: var(--nu-fs-sm); line-height: 1.4;
}
.pin__linha--icone { align-items: center; padding: 7px 0; }
.pin__icone { flex: none; width: 40px; height: 40px; display: grid; place-items: center; }
.pin__linha--icone .pin__linha-rot { flex: 1; }
.pin__linha-rot { min-width: 0; color: var(--nu-ink); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pin__linha-val { flex: none; color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.pin__linha-val--sobe { color: var(--nu-green-text); }
.pin__linha-val--cai { color: var(--nu-red-text); }
</style>
