<script setup lang="ts">
// O convite DENTRO da página (C1NaPagina, 07/12/2026), para quem chega do
// Google sem conta: logo abaixo do resultado, uma frase, o campo do e-mail com o
// botão da ação ("Guardar") e, embaixo, "Ou entre com Google ou Apple." Nada
// cobre a página e nada abre sozinho: o código de 6 números chega aqui mesmo, no
// lugar do campo, sem folha e sem ir ao /login. Só o Google e a Apple, que
// precisam dos botões deles, abrem a folha de conta, e só no toque.
// Convite não fala de cartão nem de grátis (dono, 10/12/2026).
// Quem já tem conta não vê esta peça: o pai decide, e a mantém enquanto `emUso`
// (a sessão abre no meio do código, antes de a ação terminar).
import type { CadastroContexto, CadastroFeito } from '~/composables/useCadastroFolha'
import { ICONES } from '~/utils/cadastro'
import LoginCodigo from '~/components/login/LoginCodigo.vue'

const props = defineProps<{
  /** a frase ao lado do campo: o que a pessoa ganha */
  chamada: string
  /** o botão: a ação, não "criar conta" */
  botao: string
  /** o nome do formulário para o leitor de tela ("Guardar a conta de juros compostos") */
  rotulo: string
  /** o gesto da folha que o Google e a Apple abrem */
  contexto: CadastroContexto
  /** antes de pedir o código (ex.: estacionar a conta para quem prefere o /login) */
  antes?: () => unknown
  /** com a sessão aberta: a ação do gesto; `false` = não deu */
  acao: (feito: CadastroFeito) => unknown
  /** para onde o código por e-mail devolve */
  voltar: string
  /** o lugar, para a medição (origem do convite) */
  lugar: string
  /** o "pronto" desta peça */
  pronto: string
}>()

const cad = useCadastroInline()
const folha = useCadastroFolha()
const convites = useConvites()
const valor = ref('')
const isca = ref('')
const feito = ref(false)
const acaoFalhou = ref(false)
const contatoRef = ref<HTMLInputElement>()
function trocarContato() {
  cad.trocarContato()
  nextTick(() => contatoRef.value?.focus())
}
const codigoRef = ref<{ focar: () => void } | null>(null)
const id = useId()
const emUso = computed(() => feito.value || cad.etapa.value === 'codigo')
defineExpose({ emUso })

function medir(nome: string) {
  convites.medir(nome, { gesto: props.contexto.gesto, origem: convites.origem(props.lugar) })
}

async function enviar() {
  await props.antes?.()
  const ok = await cad.pedirCodigo(valor.value, props.voltar, isca.value)
  if (!ok) return
  medir('convite_na_pagina_codigo')
  await nextTick()
  codigoRef.value?.focar()
}

async function confirmar(pin: string) {
  const f = await cad.confirmar(pin)
  if (!f) return
  eventoCadastro('cadastro_folha_conta', { gesto: props.contexto.gesto, canal: f.canal, nova: f.novaConta })
  try {
    acaoFalhou.value = (await props.acao(f)) === false
  }
  catch {
    acaoFalhou.value = true
  }
  feito.value = true
}

// Google e Apple têm botões próprios: a folha de conta abre no toque, com o mesmo gesto
async function social() {
  medir('convite_na_pagina_social')
  await props.antes?.()
  folha.abrir(props.contexto, props.acao, props.voltar)
}
</script>

<template>
  <div class="cnp">
    <!-- 3 · pronto -->
    <p v-if="feito" class="cnp__pronto" role="status">
      <span class="cnp__check" :class="{ 'cnp__check--aviso': acaoFalhou }" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </span>
      {{ acaoFalhou ? 'Sua conta está criada. Só não deu para terminar agora; tente de novo.' : pronto }}
    </p>

    <template v-else>
      <p class="cnp__chamada">{{ chamada }}</p>

      <!-- 2 · o código, no lugar do campo -->
      <div v-if="cad.etapa.value === 'codigo'" class="cnp__peca">
        <p class="cnp__nota">Digite os 6 números que enviamos para <b>{{ cad.contato.value }}</b>.</p>
        <LoginCodigo ref="codigoRef" :key="Number(cad.reenviando.value)" @editar="cad.erro.value = null" :verifying="cad.enviando.value" :error="cad.erro.value" @submit="confirmar" />
        <p v-if="cad.erro.value" class="cnp__erro" role="alert">{{ cad.erro.value }}</p>
        <p v-else-if="cad.enviando.value" class="cnp__nota" role="status">{{ cad.reenviando.value ? 'Reenviando…' : 'Confirmando…' }}</p>
        <LoginReenvio :espera="cad.reenviarEm.value" :ocupado="cad.enviando.value" @trocar="trocarContato" @reenviar="cad.reenviar(voltar)" />
      </div>

      <!-- 1 · o e-mail e a ação -->
      <div v-else class="cnp__peca">
        <form class="cnp__linha" :class="{ 'cnp__linha--erro': cad.erro.value }" :aria-label="rotulo" @submit.prevent="enviar">
          <svg class="cnp__icone" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in ICONES.envelope" :key="d" :d="d" /></svg>
          <label :for="`${id}-email`" class="cnp__rotulo">Seu e-mail</label>
          <input
            :id="`${id}-email`" ref="contatoRef" v-model="valor" class="cnp__campo" :disabled="cad.enviando.value" @input="cad.erro.value = null" type="email" inputmode="email" autocomplete="email" required
            placeholder="Seu e-mail" :aria-invalid="!!cad.erro.value" :aria-describedby="cad.erro.value ? `${id}-erro` : undefined"
          >
          <input v-model="isca" type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="cnp__isca">
          <button type="submit" class="cnp__botao" :disabled="cad.enviando.value" :aria-busy="cad.enviando.value || undefined">
            {{ cad.enviando.value ? 'Enviando…' : botao }}
          </button>
        </form>
        <p v-if="cad.erro.value" :id="`${id}-erro`" class="cnp__erro" role="alert">{{ cad.erro.value }}</p>
        <p class="cnp__pe">
          Ou entre com <button type="button" class="cnp__link" @click="social">Google</button> ou <button type="button" class="cnp__link" @click="social">Apple</button>.
          Ao criar a conta, você aceita a <NuxtLink class="cnp__link" to="/institucional/privacy">Privacidade</NuxtLink>.
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* no papel: a frase na serifa à esquerda, o campo à direita; no celular, um embaixo do outro */
.cnp { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 48px; min-width: 0; }
.cnp__chamada {
  flex: 1 1 300px; max-width: 460px; margin: 0; color: var(--nu-hn-tinta);
  font: 300 clamp(24px, 2.1vw, 30px)/1.12 var(--nu-hn-serifa); letter-spacing: -.025em; text-wrap: balance;
}
.cnp__peca { flex: 1 1 380px; max-width: 540px; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
/* a caixa branca: o envelope, o campo sem borda e o botão de tinta dentro, nos cantos da faixa ao lado */
.cnp__linha {
  position: relative; display: flex; align-items: center; gap: 10px; height: 54px; box-sizing: border-box; padding: 5px 5px 5px 16px;
  border-radius: 12px; background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-hn-fio-2);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.cnp__linha:focus-within { box-shadow: 0 0 0 2px var(--nu-blue); }
.cnp__linha--erro { box-shadow: 0 0 0 2px var(--nu-red); }
.cnp__icone { flex: none; color: var(--nu-blue); }
.cnp__rotulo { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.cnp__campo {
  flex: 1; min-width: 0; height: 44px; padding: 0; border: 0; background: transparent; outline: none;
  color: var(--nu-hn-tinta); font: 400 16px var(--nu-font);
}
.cnp__campo::placeholder { color: var(--nu-hn-cinza); opacity: 1; }
.cnp__isca { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
.cnp__botao {
  flex: none; height: 44px; padding: 0 20px; border: 0; border-radius: 8px; cursor: pointer;
  background: var(--nu-hn-tinta); color: var(--nu-white); font: 500 15px var(--nu-font); white-space: nowrap;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cnp__botao:hover { background: var(--nu-hn-tinta-azul); }
.cnp__botao:active { transform: scale(.98); }
.cnp__botao:disabled { cursor: default; opacity: .8; }
.cnp__botao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
/* "Ou entre com Google ou Apple." */
.cnp__pe, .cnp__nota { margin: 0; color: var(--nu-hn-cinza); font-size: 14px; line-height: 1.45; }
.cnp__nota b { color: var(--nu-hn-tinta); font-weight: var(--nu-w-medio); overflow-wrap: anywhere; }
.cnp__link {
  padding: 0; border: 0; background: none; cursor: pointer; color: var(--nu-hn-tinta); font: inherit; font-weight: var(--nu-w-medio);
  text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px;
}
.cnp__link:hover { color: var(--nu-blue-text); }
.cnp__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 4px; }
.cnp__erro { margin: 0; color: var(--nu-red-text); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.45; }
/* pronto */
.cnp__pronto { display: flex; align-items: center; gap: 10px; margin: 0; color: var(--nu-hn-tinta); font-size: 16px; font-weight: var(--nu-w-medio); line-height: 1.4; }
.cnp__check { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: var(--nu-green-bg); color: var(--nu-green-text); }
.cnp__check--aviso { background: var(--nu-amber-bg); color: var(--nu-amber-text); }
</style>
