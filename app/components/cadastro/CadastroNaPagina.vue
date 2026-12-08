<script setup lang="ts">
// O convite DENTRO da página (C1NaPagina, 07/12/2026), para quem chega do
// Google sem conta: logo abaixo do resultado, a pílula com o e-mail e o botão
// que diz a ação ("Guardar esta conta"), e embaixo "Grátis, sem cartão. Ou
// entre com Google ou Apple." Nada cobre a página e nada abre sozinho: o código
// de 6 números chega aqui mesmo, no lugar da pílula, sem folha e sem ir ao
// /login. Só o Google e a Apple, que precisam dos botões deles, abrem a folha
// de conta, e só no toque.
// Quem já tem conta não vê esta peça (o pai decide: ORDEM['na-pagina']).
import type { CadastroContexto, CadastroFeito } from '~/composables/useCadastroFolha'
import { RODAPE_DA_FOLHA } from '~/utils/cadastro'
import LoginCodigo from '~/components/login/LoginCodigo.vue'

const props = defineProps<{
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
const codigoRef = ref<{ focar: () => void } | null>(null)
const id = useId()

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

    <!-- 2 · o código, no lugar da pílula -->
    <div v-else-if="cad.etapa.value === 'codigo'" class="cnp__codigo">
      <p class="cnp__nota">Digite os 6 números que enviamos para <b>{{ cad.contato.value }}</b>.</p>
      <LoginCodigo ref="codigoRef" :verifying="cad.enviando.value" :error="cad.erro.value" @submit="confirmar" />
      <p v-if="cad.erro.value" class="cnp__erro" role="alert">{{ cad.erro.value }}</p>
      <div class="cnp__links">
        <span v-if="cad.reenviarEm.value > 0" class="cnp__espera">Reenviar em {{ cad.reenviarEm.value }} s</span>
        <NuLinkSeta v-else @click="cad.reenviar(voltar)">Reenviar código</NuLinkSeta>
        <NuLinkSeta tom="tinta" seta="voltar" @click="cad.trocarContato()">Trocar o e-mail</NuLinkSeta>
      </div>
    </div>

    <!-- 1 · a pílula: o sino, o e-mail e a ação -->
    <template v-else>
      <form class="cnp__pilula" :class="{ 'cnp__pilula--erro': cad.erro.value }" :aria-label="rotulo" @submit.prevent="enviar">
        <span class="cnp__sino" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></svg>
        </span>
        <label :for="`${id}-email`" class="cnp__rotulo">Seu e-mail</label>
        <input
          :id="`${id}-email`" v-model="valor" class="cnp__campo" type="email" inputmode="email" autocomplete="email" required
          placeholder="Seu e-mail" :aria-invalid="!!cad.erro.value" :aria-describedby="cad.erro.value ? `${id}-erro` : undefined"
        >
        <input v-model="isca" type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="cnp__isca">
        <button type="submit" class="cnp__botao" :disabled="cad.enviando.value" :aria-busy="cad.enviando.value || undefined">
          {{ cad.enviando.value ? 'Enviando…' : botao }}
        </button>
      </form>
      <p v-if="cad.erro.value" :id="`${id}-erro`" class="cnp__erro" role="alert">{{ cad.erro.value }}</p>
      <p class="cnp__pe">
        {{ RODAPE_DA_FOLHA }} Ou entre com <button type="button" class="cnp__link" @click="social">Google</button> ou <button type="button" class="cnp__link" @click="social">Apple</button>.
        Ao criar a conta, você aceita a <NuxtLink class="cnp__link" to="/institucional/privacy">Privacidade</NuxtLink>.
      </p>
    </template>
  </div>
</template>

<style scoped>
.cnp { display: flex; flex-direction: column; gap: 10px; min-width: 0; width: 100%; max-width: 560px; }
/* a pílula branca de 54px: o sino azul, o campo sem borda e o botão carvão dentro */
.cnp__pilula {
  display: flex; align-items: center; gap: 8px; height: 54px; box-sizing: border-box; padding: 5px 5px 5px 16px;
  border-radius: var(--nu-r-pill); background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-line), 0 14px 30px -18px var(--nu-ink-30);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.cnp__pilula:focus-within { box-shadow: 0 0 0 2px var(--nu-blue), 0 14px 30px -18px var(--nu-ink-30); }
.cnp__pilula--erro { box-shadow: 0 0 0 2px var(--nu-red); }
.cnp__sino { display: flex; flex: none; color: var(--nu-blue); }
.cnp__rotulo { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.cnp__campo {
  flex: 1; min-width: 0; height: 44px; padding: 0; border: 0; background: transparent; outline: none;
  color: var(--nu-ink); font: inherit; font-size: 15.5px; font-weight: var(--nu-w-texto);
}
.cnp__campo::placeholder { color: var(--nu-placeholder); }
.cnp__isca { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
.cnp__botao {
  flex: none; height: 44px; padding: 0 18px; border: 0; border-radius: var(--nu-r-pill); cursor: pointer;
  background: var(--nu-ink); color: var(--nu-white); font: inherit; font-size: 14.5px; font-weight: var(--nu-w-medio); white-space: nowrap;
  transition: background var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cnp__botao:hover { background: var(--nu-ink-hover); }
.cnp__botao:active { transform: scale(.98); }
.cnp__botao:disabled { cursor: default; opacity: .8; }
.cnp__botao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
/* "Grátis, sem cartão. Ou entre com Google ou Apple." */
.cnp__pe { margin: 0; color: var(--nu-gray); font-size: 13.5px; line-height: 1.45; }
.cnp__link {
  padding: 0; border: 0; background: none; cursor: pointer; color: var(--nu-ink); font: inherit; font-weight: var(--nu-w-medio);
  text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px;
}
.cnp__link:hover { color: var(--nu-blue-text); }
.cnp__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: var(--nu-r-tag-p); }
.cnp__erro { margin: 0; color: var(--nu-red-text); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.45; }
/* o código: as seis casas do /login */
.cnp__codigo { display: flex; flex-direction: column; gap: 10px; }
.cnp__nota { margin: 0; color: var(--nu-gray); font-size: 14px; line-height: 1.45; }
.cnp__nota b { color: var(--nu-ink); font-weight: var(--nu-w-medio); overflow-wrap: anywhere; }
.cnp__links { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 24px; min-height: 44px; font-size: 15px; }
.cnp__espera { color: var(--nu-gray); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
/* pronto */
.cnp__pronto { display: flex; align-items: center; gap: 10px; margin: 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.4; }
.cnp__check { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: var(--nu-green-bg); color: var(--nu-green-text); }
.cnp__check--aviso { background: var(--nu-amber-bg); color: var(--nu-amber-text); }

/* celular (C1NaPagina_cel): a pílula ocupa a linha; o botão encolhe o texto antes de quebrar */
@media (max-width: 480px) {
  .cnp__pilula { padding-left: 14px; }
  .cnp__botao { padding: 0 14px; font-size: 14px; }
}
</style>
