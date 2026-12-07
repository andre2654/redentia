<script setup lang="ts">
// Captura no resultado da preço teto (21/10/2026). A página traz ~40 cliques
// por dia, e quase todo mundo calcula e vai embora. Aqui a pessoa pode voltar:
//  - o alerta "avise quando cruzar o preço teto" pede conta e sai no e-mail das
//    19h dos ativos seguidos, no pregão em que o fechamento cruzar o alvo
//    (useAlertaPrecoTeto, Backend: WatchlistDigestComposer);
//  - a newsletter da semana ("O mercado da semana", toda sexta) pede o e-mail
//    e um código, que cria a conta de quem não tem (useNewsletter). O envio é
//    do newsletter:enviar do Backend, que o dono dispara.
//    NUXT_PUBLIC_NEWSLETTER_LIGADA=false esconde o formulário.
// Título, H1, URL e os rótulos do resultado não mudam: o dono liberou mexer
// na página só para isto. O HTML cacheado na borda é o mesmo para todo mundo;
// sessão, alerta criado e inscrição só existem depois do mount.
// Robustez (11/11/2026), só o acabamento: os botões respondem ao apertar, o
// campo ganha o anel de 3px no foco e a cor muda nas curvas dos tokens. Texto,
// tamanho e ordem iguais.
// Site novo (07/12/2026, ZPrecoTeto): o convite saiu de perto do resultado e o
// alerta virou uma linha só dentro do azul ("Avisar quando cruzar R$ 61,00").
// Por isso as duas metades se separam por prop: a página põe o alerta no azul
// (`linha`, sem a newsletter) e a newsletter mais embaixo (`:alerta="false"`).
// Sem props novas, o bloco é o de sempre (a página do ticker).
// Identidade nova (07/12/2026): cada metade é o painel creme do canvas (o fio
// de 1px por dentro, raio 16); o "Criar alerta" é o botão carvão (a ação forte
// que não é a compra, como o "Avisar quando cruzar" do ZPrecoTeto) e os da
// newsletter, de contorno; o campo é a pílula de 44px com o fio creme.
const props = withDefaults(defineProps<{
  ticker: string
  /** o preço teto médio do resultado; null some com o alerta */
  alvo: number | null
  /** mostra o alerta (padrão true) */
  alerta?: boolean
  /** mostra a newsletter (padrão true; ainda depende do NUXT_PUBLIC_NEWSLETTER_LIGADA) */
  newsletter?: boolean
  /** o alerta numa linha, sobre o azul: o título vira o botão e o texto vai embaixo */
  linha?: boolean
}>(), { alerta: true, newsletter: true, linha: false })

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const papel = computed(() => props.ticker.trim().toUpperCase())
const alvoFmt = computed(() => (props.alvo != null && props.alvo > 0 ? brl.format(props.alvo) : null))

const { pending, criar, criado, confirmacao, erro, etapa, emailPendente, enviando, erroEntrega, pedirCodigo, confirmarCodigo, ligarResumo } = useAlertaPrecoTeto(papel, () => props.alvo)
const emailAlerta = ref('')
const codigo = ref('')
const entrega = computed(() => criado.value?.entrega ?? null)
// O alerta deste papel foi criado nesta visita: a confirmação fica. Se o alvo
// da calculadora já é outro (slider mexido, ou a volta do login recalculou),
// aparece também a troca para o valor de agora.
const confirmado = computed(() => !!criado.value && criado.value.ticker === papel.value)
const alvoMudou = computed(() => confirmado.value && props.alvo != null && Math.abs(criado.value!.alvo - props.alvo) >= 0.005)

const newsletterLigada = useRuntimeConfig().public.newsletterLigada === true
const { isAuthenticated } = useAuthState()
const nl = useNewsletter('bloco')
const { pronto: nlPronto, emailDaConta, assinante, etapa: nlEtapa, emailPendente: nlEmail, enviando: nlEnviando, inscricaoEmCurso: nlEmCurso, erro: nlErro, confirmacao: nlConfirmacao, legal: nlLegal } = nl
const nlJaAssina = computed(() => assinante.value && nlPronto.value && !nlEnviando.value && !nlEmCurso.value && nlEtapa.value === 'email' && !nlErro.value)
const emailNews = ref('')
const codigoNews = ref('')
/** isca para robô: gente não vê nem preenche */
const isca = ref('')
</script>

<template>
  <div class="cct" :class="{ 'cct--linha': linha }">
    <div v-if="alerta && alvoFmt" class="cct__bloco">
      <!-- na linha, o título é o próprio botão (o mesmo texto) -->
      <button v-if="linha && (!confirmado || alvoMudou)" type="button" class="cct__chamada" :disabled="pending" @click="criar()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        <span>{{ pending ? 'Criando o alerta…' : alvoMudou ? `Trocar o alerta para ${alvoFmt}` : `Avise quando ${papel} cruzar ${alvoFmt}` }}</span>
      </button>
      <p v-else class="cct__titulo">Avise quando {{ papel }} cruzar {{ alvoFmt }}</p>
      <p class="cct__texto">Um e-mail no fim do pregão em que a cotação cruzar o preço teto que você calculou. Grátis, com a sua conta.</p>
      <p v-if="confirmado" :class="entrega === 'email' ? 'cct__ok' : 'cct__nota'" role="status">{{ confirmacao }}</p>

      <!-- Sem e-mail confirmado (entrou pelo celular): confirma um aqui. -->
      <template v-if="confirmado && entrega === 'sem-email'">
        <form v-if="etapa === 'email'" class="cct__linha" @submit.prevent="pedirCodigo(emailAlerta)">
          <input v-model="emailAlerta" type="email" required autocomplete="email" inputmode="email" placeholder="seu@email.com" aria-label="Seu e-mail" class="cct__input">
          <button type="submit" class="cct__btn cct__btn--linha" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Enviar código' }}</button>
        </form>
        <form v-else class="cct__linha" @submit.prevent="confirmarCodigo(codigo)">
          <p class="cct__texto cct__texto--cheio">Mandamos um código para {{ emailPendente }}. Ele vale 10 minutos.</p>
          <input v-model="codigo" type="text" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Código de 6 dígitos" aria-label="Código" class="cct__input">
          <button type="submit" class="cct__btn cct__btn--linha" :disabled="enviando">{{ enviando ? 'Confirmando…' : 'Confirmar' }}</button>
        </form>
      </template>
      <button v-if="confirmado && entrega === 'desligado'" type="button" class="cct__btn" :disabled="enviando" @click="ligarResumo()">
        {{ enviando ? 'Ligando…' : 'Ligar o resumo por e-mail' }}
      </button>
      <p v-if="erroEntrega" class="cct__erro" role="alert">{{ erroEntrega }}</p>

      <button v-if="!linha && (!confirmado || alvoMudou)" type="button" class="cct__btn" :disabled="pending" @click="criar()">
        {{ pending ? 'Criando o alerta…' : alvoMudou ? `Trocar o alerta para ${alvoFmt}` : 'Criar alerta' }}
      </button>
      <p v-if="erro" class="cct__erro" role="alert">{{ erro }}</p>
    </div>

    <div v-if="newsletter && newsletterLigada" class="cct__bloco">
      <p class="cct__titulo">O mercado da semana no seu e-mail</p>
      <p class="cct__texto">Toda sexta, o resumo da semana na bolsa. Dá para sair em um clique.</p>

      <p v-if="nlEtapa === 'ok'" class="cct__ok" role="status">{{ nlConfirmacao }}</p>
      <p v-else-if="nlJaAssina" class="cct__ok" role="status">Você já recebe O mercado da semana{{ emailDaConta ? ` em ${emailDaConta}` : '' }}, toda sexta.</p>
      <template v-else-if="isAuthenticated && !nlPronto" />

      <!-- Logado com e-mail confirmado: um clique. -->
      <template v-else-if="isAuthenticated && emailDaConta && nlEtapa === 'email'">
        <button type="button" class="cct__btn cct__btn--contorno" :disabled="nlEnviando" @click="nl.assinarComConta()">
          {{ nlEnviando ? 'Assinando…' : `Assinar com ${emailDaConta}` }}
        </button>
        <p class="cct__legal">{{ nlLegal }} <NuxtLink to="/institucional/privacy">Privacidade</NuxtLink>.</p>
      </template>

      <!-- E-mail → código. Para quem não tem conta, o código cria a conta. -->
      <form v-else-if="nlEtapa === 'email'" @submit.prevent="nl.pedirCodigo(emailNews, isca)">
        <div class="cct__linha">
          <input v-model="emailNews" type="email" required autocomplete="email" inputmode="email" placeholder="seu@email.com" aria-label="Seu e-mail" class="cct__input">
          <button type="submit" class="cct__btn cct__btn--linha cct__btn--contorno" :disabled="nlEnviando">{{ nlEnviando ? 'Enviando…' : 'Assinar' }}</button>
        </div>
        <input v-model="isca" type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="cct__isca">
        <p class="cct__legal">{{ nlLegal }} <NuxtLink to="/institucional/privacy">Privacidade</NuxtLink>.</p>
      </form>
      <form v-else class="cct__linha" @submit.prevent="nl.confirmarCodigo(codigoNews)">
        <p class="cct__texto cct__texto--cheio">Mandamos um código para {{ nlEmail }}. Ele vale 10 minutos.</p>
        <input v-model="codigoNews" type="text" required inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Código de 6 dígitos" aria-label="Código" class="cct__input">
        <button type="submit" class="cct__btn cct__btn--linha cct__btn--contorno" :disabled="nlEnviando">{{ nlEnviando ? 'Confirmando…' : 'Confirmar' }}</button>
        <button type="button" class="cct__trocar" @click="nl.trocarEmail()">Trocar o e-mail</button>
      </form>
      <p v-if="nlErro" class="cct__erro" role="alert">{{ nlErro }}</p>
    </div>
  </div>
</template>

<style scoped>
.cct { display: grid; gap: 12px; margin-top: 20px; min-width: 0; }
.cct__bloco {
  position: relative; min-width: 0;
  background: var(--nu-cream); border-radius: var(--nu-r-cartao-p); padding: 20px 22px;
  box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
}
.cct__titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; overflow-wrap: break-word; }
.cct__texto { margin: 6px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.55; overflow-wrap: break-word; }
.cct__btn {
  margin-top: 16px; max-width: 100%; min-height: 44px; background: var(--nu-ink); color: var(--nu-white); border: none;
  border-radius: var(--nu-r-pill); padding: 10px 20px; font-size: 14.5px; font-weight: var(--nu-w-medio); line-height: 1.25;
  box-shadow: var(--nu-botao-sombra-carvao);
  white-space: normal; overflow-wrap: break-word; text-align: center;
  cursor: pointer; -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cct__btn:hover { background: var(--nu-ink-hover); }
/* a secundária (a newsletter): branco com o fio creme */
.cct__btn--contorno { background: var(--nu-white); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno); }
.cct__btn--contorno:hover { background: var(--nu-row-hover); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno-hover); }
.cct__btn:active:not(:disabled) { transform: scale(.98); }
.cct__btn:disabled { opacity: .6; cursor: default; }
.cct__btn--linha { margin-top: 0; flex-shrink: 0; }
.cct__linha { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.cct__input {
  flex: 1 1 200px; min-width: 0; min-height: 44px; box-sizing: border-box;
  background: var(--nu-white); color: var(--nu-ink);
  border: 1px solid var(--nu-botao-contorno); border-radius: var(--nu-r-pill);
  padding: 10px 18px; font-size: 16px; font-weight: var(--nu-w-texto);
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cct__input:hover { border-color: var(--nu-borda-campo); }
.cct__input:focus { outline: 3px solid var(--nu-blue); outline-offset: 1px; border-color: var(--nu-blue); }
.cct__legal { margin: 10px 0 0; color: var(--nu-gray-2); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-texto); overflow-wrap: break-word; }
.cct__legal a { color: inherit; text-decoration: underline; }
.cct__ok { margin: 12px 0 0; color: var(--nu-green-2); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5; overflow-wrap: break-word; }
.cct__nota { margin: 12px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5; overflow-wrap: break-word; }
.cct__texto--cheio { flex: 1 1 100%; margin: 0; }
.cct__erro { margin: 10px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); overflow-wrap: break-word; }
/* 390px: o campo e o botão empilham, cada um na largura do cartão. A partir
   de 760px voltam para a mesma linha do hub. */
@media (max-width: 759px) {
  .cct__linha { flex-direction: column; align-items: stretch; }
  .cct__input { flex-basis: auto; width: 100%; }
  .cct__btn--linha { width: 100%; }
}
/* a linha sobre o azul (ZPrecoTeto): a chamada branca, o texto em azul-claro embaixo */
.cct--linha { margin-top: 0; gap: 0; }
.cct--linha .cct__bloco { background: transparent; border-radius: 0; padding: 0; box-shadow: none; }
.cct--linha .cct__titulo { color: var(--nu-white); }
.cct--linha .cct__texto { margin-top: 10px; max-width: 420px; color: var(--nu-azul-apoio); font-size: 13.5px; line-height: 1.45; }
.cct--linha .cct__ok, .cct--linha .cct__nota { color: var(--nu-white); }
.cct--linha .cct__erro { color: var(--nu-azul-queda); }
.cct--linha .cct__btn { background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-botao-sombra-branco); }
.cct--linha .cct__btn:hover { background: var(--nu-blue-on-blue); }
.cct__chamada {
  display: inline-flex; align-items: center; gap: 8px; max-width: 100%; min-height: 42px; padding: 9px 18px 9px 14px;
  border: 0; border-radius: var(--nu-r-pill); background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-azul-sombra-chamada);
  font: inherit; font-size: 14.5px; font-weight: var(--nu-w-medio); line-height: 1.25; text-align: left; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cct__chamada svg { flex: none; }
.cct__chamada:hover { background: var(--nu-blue-on-blue); }
.cct__chamada:active:not(:disabled) { transform: scale(.97); }
.cct__chamada:focus-visible { outline: 3px solid var(--nu-white); outline-offset: 2px; }
.cct__chamada:disabled { opacity: .7; cursor: default; }
.cct__isca { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
.cct__trocar {
  flex: 1 1 100%; justify-self: start; margin: 0; padding: 0; background: none; border: none;
  color: var(--nu-gray-2); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); text-align: left;
  text-decoration: underline; cursor: pointer;
}
</style>
