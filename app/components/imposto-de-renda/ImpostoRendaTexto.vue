<script setup lang="ts">
// O texto pronto para a discriminação de Bens e Direitos, em
// /imposto-de-renda/{TICKER}: a pessoa digita a quantidade e o custo e copia.
// O que ela digita não sai do navegador: sem formulário, sem endereço, sem medição.
// A gravação de tela não lê o cartão (data-clarity-mask), e o chat, que recebe o
// pedaço da página que a pessoa aponta, fica com o texto em branco.
import { faltaNaDiscriminacao, lerNumeroDigitado, textoDaDiscriminacao, type PapelDoTexto } from '~/utils/impostoRendaTexto'

const props = defineProps<{ papel: PapelDoTexto }>()

const quantidade = ref('')
const custo = ref('')
useDigitadoAntes('ir-quantidade', quantidade)
useDigitadoAntes('ir-custo', custo)

const digitados = computed(() => [lerNumeroDigitado(quantidade.value), lerNumeroDigitado(custo.value)] as const)
const texto = computed(() => textoDaDiscriminacao(props.papel, ...digitados.value))
const contexto = computed(() => ({
  id: `ir-texto:${props.papel.ticker}`,
  tipo: 'secao',
  rotulo: 'Texto para a declaração',
  texto: textoDaDiscriminacao(props.papel, null, null),
}))

const frase = ref<HTMLElement | null>(null)
const estado = ref<'' | 'copiado' | 'selecionado'>('')
let volta: ReturnType<typeof setTimeout> | undefined
async function copiar() {
  try {
    await navigator.clipboard.writeText(texto.value)
    estado.value = 'copiado'
  } catch {
    // o navegador não deixou: o texto fica selecionado, e a pessoa copia
    if (frase.value) window.getSelection()?.selectAllChildren(frase.value)
    estado.value = 'selecionado'
  }
  clearTimeout(volta)
  volta = setTimeout(() => { estado.value = '' }, 4000)
}
watch(texto, () => { estado.value = '' })
onBeforeUnmount(() => clearTimeout(volta))
const aviso = computed(() => {
  if (!estado.value) return 'O que você digita fica só no seu navegador.'
  // com lacuna, "é só colar" mandaria "____" para a declaração
  const falta = faltaNaDiscriminacao(props.papel, ...digitados.value)
  if (estado.value === 'copiado') return falta ? `Texto copiado. Falta completar ${falta}.` : 'Texto copiado. Agora é só colar na declaração.'
  return falta ? `Texto selecionado. Copie e complete ${falta}.` : 'Texto selecionado. Agora é só copiar.'
})
</script>

<template>
  <CalcSplit v-contexto-chat="contexto" tone="cream">
    <template #title>Texto pronto para a discriminação</template>
    <template #dek>
      <p>Escreva a quantidade e o custo, copie e cole no campo Discriminação, em Bens e Direitos. No Meu Imposto de Renda, o campo se chama Descrição.</p>
    </template>
    <template #left>
      <p class="irx__outro"><NuLinkSeta to="/imposto-de-renda">Procurar outro papel</NuLinkSeta></p>
    </template>
    <div class="irx nu-cartao nu-cartao--branco" data-clarity-mask="true">
      <div class="irx__campos">
        <div>
          <label class="irx__rotulo" for="ir-quantidade">Quantidade em 31 de dezembro</label>
          <div class="irx__linha">
            <input id="ir-quantidade" v-model="quantidade" class="irx__input" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="Ex.: 100">
          </div>
        </div>
        <div>
          <label class="irx__rotulo" for="ir-custo">Custo total</label>
          <div class="irx__linha">
            <span class="irx__prefixo" aria-hidden="true">R$</span>
            <input id="ir-custo" v-model="custo" class="irx__input" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="Ex.: 1.050,00" aria-describedby="ir-custo-apoio">
          </div>
        </div>
      </div>
      <p id="ir-custo-apoio" class="irx__apoio">O custo é quanto você pagou pelo que ainda tem, com as taxas da compra. Não é a cotação do dia.</p>
      <p ref="frase" class="irx__texto">{{ texto }}</p>
      <p v-if="!papel.cnpj" class="irx__apoio">O cadastro da CVM não traz o CNPJ deste papel. Confira no informe de rendimentos.</p>
      <NuPillButton class="irx__copiar" @click="copiar">{{ estado === 'copiado' ? 'Texto copiado' : 'Copiar texto' }}</NuPillButton>
      <p class="irx__nota" role="status">{{ aviso }}</p>
    </div>
  </CalcSplit>
</template>

<style scoped>
.irx { padding: clamp(20px, 3vw, 36px); min-width: 0; }
.irx__outro { margin: 22px 0 0; }
.irx__campos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 20px; }
.irx__rotulo { display: block; margin: 0 0 8px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
/* o campo da casa, o mesmo de /quanto-rende */
.irx__linha {
  display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 0 6px 0 16px; cursor: text;
  background: var(--nu-white); border: 1.5px solid var(--nu-borda-campo); border-radius: var(--nu-r-input);
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.irx__linha:hover { border-color: var(--nu-borda-campo-hover); }
.irx__linha:focus-within { outline: 3px solid var(--nu-blue); outline-offset: 1px; border-color: var(--nu-blue); }
.irx__prefixo { flex: 0 0 auto; color: var(--nu-gray); font-size: 18px; font-weight: var(--nu-w-medio); }
.irx__input {
  flex: 1 1 auto; width: 100%; min-width: 0; padding: 10px 12px 10px 0; border: 0; background: transparent; color: var(--nu-ink);
  font: inherit; font-size: 20px; font-weight: var(--nu-w-forte); letter-spacing: -.02em; font-variant-numeric: tabular-nums;
}
.irx__input::placeholder { color: var(--nu-gray); font-weight: var(--nu-w-texto); }
.irx__input:focus, .irx__input:focus-visible { outline: none; }
.irx__apoio { margin: 12px 0 0; color: var(--nu-gray-3); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.irx__texto {
  margin: 24px 0 0; padding: 18px 20px; border-radius: var(--nu-r-input); background: var(--nu-band); color: var(--nu-ink);
  font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); line-height: 1.5; overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums; user-select: all;
}
.irx__copiar { margin-top: 16px; }
.irx__nota { margin: 12px 0 0; color: var(--nu-gray); font-size: 13.5px; font-weight: var(--nu-w-texto); line-height: 1.5; text-align: center; }
@media (prefers-reduced-motion: reduce) { .irx__linha { transition: none; } }
</style>
