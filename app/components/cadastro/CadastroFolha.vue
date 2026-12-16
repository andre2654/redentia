<script setup lang="ts">
import { TEXTO_ACEITE_WHATSAPP } from '~/utils/assinatura'

// A folha de conta (C1Folha, 07/12/2026). Uma folha só para todos os gatilhos:
// mudam o selo, o título, as duas linhas e o botão (C1FolhaVariantes); Google,
// Apple e o e-mail ficam sempre no mesmo lugar, e o rodapé é "Grátis, sem
// cartão. Já tem conta? Entrar". A folha diz o que a pessoa ganha AGORA e nunca
// fala de teste nem de preço (regra do dono). Só abre depois de um clique.
// O código de 6 números chega na mesma folha; confirmado, a conta é criada e a
// ação do gatilho roda sozinha (seguir, guardar, ligar o resumo, a conversa).
// No computador é um cartão de 400px no centro; no celular, a folha sobe do pé
// com a alça. A lógica do cadastro é a de antes (useCadastroInline): o código
// do /login (LoginCodigo), a isca para robô, o erro no próprio campo, o foco
// preso (useModalA11y) e o Esc.
// Montada uma vez no layout; quem abre é useCadastroFolha().abrir().
import type { DadosAtivo, DadosResumo } from '~/composables/useCadastroDados'
import type { CadastroFeito } from '~/composables/useCadastroFolha'
import type { AppleCredencial } from '~/composables/useAppleAuth'
import { ICONES, seloDaCalculadora } from '~/utils/cadastro'
import LoginCodigo from '~/components/login/LoginCodigo.vue'

const { aberta, fechar: fecharFolha } = useCadastroFolha()
const cad = useCadastroInline()
const dados = useCadastroDados()
const route = useRoute()

const ctx = computed(() => aberta.value?.contexto ?? null)
const gesto = computed(() => ctx.value?.gesto ?? 'pergunta')
const aberto = computed(() => !!aberta.value)
const voltar = computed(() => aberta.value?.voltar ?? '/')
const ticker = computed(() => (ctx.value?.gesto === 'seguir' ? ctx.value.ticker.toUpperCase() : ''))

// contato e código são do cadastro (useCadastroInline); "pronto" é da folha
const finalizado = ref(false)
const etapa = computed(() => (finalizado.value ? 'pronto' : cad.etapa.value))
const valor = ref('')
const codigo = ref('')
/** isca para robô: gente não vê nem preenche */
const isca = ref('')
const feito = ref<CadastroFeito | null>(null)
const acaoFalhou = ref(false)

const ativo = ref<DadosAtivo | null>(null)
const resumo = ref<DadosResumo | null>(null)
const logoFalhou = ref<string | null>(null)
const logo = computed(() => (ativo.value?.logo && ativo.value.logo !== logoFalhou.value ? ativo.value.logo : null))

const texto = computed(() => {
  const c = ctx.value
  return textoDoGesto(gesto.value, {
    ticker: ticker.value,
    minutos: resumo.value?.minutos,
    calculadora: seloDaCalculadora(route.path) ?? undefined,
    ...(c?.gesto === 'simulacao' ? { inicial: c.inicial, mensal: c.mensal, taxa: c.taxa, anos: c.anos } : {}),
    ...(c?.gesto === 'aposentadoria' ? { aposentaAos: c.aposentaAos, total: c.total, necessario: c.necessario } : {}),
    ...(c?.gesto === 'conta' ? { rotulo: c.rotulo, valor: c.valor } : {}),
    ...(c?.gesto === 'pergunta' ? { pergunta: c.pergunta } : {}),
    ...(c?.gesto === 'tese' ? { tese: c.nome, ativos: c.ativos } : {}),
  })
})
const ehWhats = computed(() => cad.canal.value === 'whatsapp')
// de onde veio o erro: só o do contato pinta o campo de vermelho (o da Apple ou
// do Google aparece só na frase)
const erroDoSocial = ref(false)
const campoComErro = computed(() => !!cad.erro.value && !erroDoSocial.value)

/* ——— abrir: zera a folha e busca o dado do selo ——— */
const cardRef = ref<HTMLElement | null>(null)
const campoRef = ref<HTMLInputElement | null>(null)
const codigoRef = ref<{ focar: () => void } | null>(null)
useModalA11y(cardRef, aberto)
const CANAIS = [{ valor: 'whatsapp', rotulo: 'WhatsApp' }, { valor: 'email', rotulo: 'E-mail' }] as const

watch(() => aberta.value?.id, async (id) => {
  if (import.meta.server) return
  document.documentElement.style.overflow = id ? 'hidden' : ''
  if (!id) return
  finalizado.value = false
  valor.value = ''
  codigo.value = ''
  isca.value = ''
  feito.value = null
  acaoFalhou.value = false
  cad.trocarContato()
  cad.canal.value = gesto.value === 'resumo' ? 'whatsapp' : 'email'
  ativo.value = null
  resumo.value = null
  await nextTick()
  campoRef.value?.focus()
  const c = aberta.value?.contexto
  if (!c) return
  if (c.gesto === 'resumo') void cad.conferirCanais()
  if (c.gesto === 'seguir') {
    const d = await dados.ativo(c.ticker)
    if (aberta.value?.id === id) ativo.value = d
  }
  if (c.gesto === 'resumo') {
    const d = await dados.resumo()
    if (aberta.value?.id === id) resumo.value = d
  }
})

// Só no dev (como o ?entrar-estado= do /login): ?folha-estado=codigo|pronto|falhou
// mostra as etapas que só existem depois de um request, sem request nenhum.
if (import.meta.dev) {
  const forcar = String(route.query['folha-estado'] ?? '')
  watch(aberto, async (a) => {
    if (!a || !forcar) return
    await nextTick()
    await nextTick()
    cad.contato.value = 'voce@email.com'
    if (forcar === 'codigo') cad.etapa.value = 'codigo'
    if (forcar === 'pronto' || forcar === 'falhou') {
      feito.value = { canal: 'email', novaConta: true, contato: 'voce@email.com' }
      acaoFalhou.value = forcar === 'falhou'
      finalizado.value = true
    }
  })
}

function fechar() {
  fecharFolha()
}

function trocarCanal(c: 'email' | 'whatsapp') {
  if (cad.canal.value === c) return
  cad.canal.value = c
  valor.value = ''
  cad.erro.value = null
  void nextTick(() => campoRef.value?.focus())
}

/* ——— contato → código ——— */
async function enviarContato() {
  erroDoSocial.value = false
  const ok = await cad.pedirCodigo(valor.value, voltar.value, isca.value)
  if (!ok) return
  codigo.value = ''
  await nextTick()
  codigoRef.value?.focar()
}

// o sexto número confere sozinho (LoginCodigo emite o código inteiro)
function aoCompletarCodigo(v: string) {
  codigo.value = v
  void confirmarCodigo()
}

/* ——— código → conta → ação ——— */
async function confirmarCodigo() {
  const f = await cad.confirmar(codigo.value)
  if (!f) {
    codigo.value = ''
    return
  }
  await contaFeita(f)
}

// Google ou Apple: a conta nasce sem código e segue o mesmo fim
async function entrarSocial(provedor: 'google' | 'apple', credencial: string | AppleCredencial) {
  erroDoSocial.value = true
  const f = await cad.entrarSocial(provedor, credencial)
  if (f) await contaFeita(f)
}

async function contaFeita(f: CadastroFeito) {
  feito.value = f
  eventoCadastro('cadastro_folha_conta', { gesto: gesto.value, canal: f.canal, nova: f.novaConta })
  try {
    acaoFalhou.value = (await aberta.value?.acao(f)) === false
  }
  catch {
    acaoFalhou.value = true
  }
  finalizado.value = true
}

async function concluir() {
  const depois = aberta.value?.depois
  fecharFolha()
  await depois?.()
}

/* ——— textos do código e do fim ——— */
const fimDoCodigo = computed(() => ({
  seguir: `${ticker.value} fica seguida`,
  resumo: 'o resumo fica ligado',
  simulacao: 'a conta fica guardada',
  aposentadoria: 'a conta fica guardada',
  conta: 'a conta fica guardada',
  carteira: 'você segue para conectar a carteira',
  pergunta: 'a pergunta segue para a Aportou',
  tese: 'a tese abre inteira',
  geral: 'a conta fica pronta',
}[gesto.value]))

const pronto = computed(() => {
  const f = feito.value
  const onde = f ? (f.canal === 'whatsapp' ? 'no seu WhatsApp' : f.contato ? `em ${f.contato}` : 'no seu e-mail') : ''
  if (acaoFalhou.value) {
    return { titulo: 'Sua conta está criada.', linha: 'Só não conseguimos terminar o que você pediu agora. Tente de novo na página.' }
  }
  return {
    seguir: { titulo: `Pronto. Você segue ${ticker.value}.`, linha: `O resumo das 19h chega ${onde}, no fim de cada pregão.` },
    resumo: { titulo: 'Pronto. O resumo chega às 7h30.', linha: `A partir do próximo dia útil, ${onde}.` },
    simulacao: { titulo: 'Pronto. A conta está guardada.', linha: 'Ela fica no Histórico desta calculadora, pronta para reabrir.' },
    aposentadoria: { titulo: 'Pronto. A conta está guardada.', linha: 'Ela fica no Histórico desta calculadora, pronta para reabrir.' },
    conta: { titulo: 'Pronto. A conta está guardada.', linha: 'Ela fica no Histórico desta calculadora, pronta para reabrir.' },
    carteira: { titulo: 'Pronto. Agora é conectar.', linha: 'Na sua carteira, toque em "Conectar pelo Open Finance" e autorize no app do seu banco.' },
    pergunta: { titulo: 'Pronto. Sua conta está criada.', linha: 'A pergunta segue guardada. Continue para a Aportou responder.' },
    tese: { titulo: 'Pronto. A tese está aberta.', linha: 'Todos os ativos, os sinais de risco e o diário, nesta página.' },
    geral: { titulo: 'Pronto. Sua conta está criada.', linha: 'As contas que você guardar e os ativos que seguir ficam com você.' },
  }[gesto.value]
})
const botaoFinal = computed(() => (gesto.value === 'carteira' ? 'Ir para a carteira' : 'Continuar'))
const linkLogin = computed(() => `/login?redirect=${encodeURIComponent(voltar.value)}`)
</script>

<template>
  <Teleport to="body">
    <Transition name="ncf">
      <div v-if="aberta" class="ncf" @click.self="fechar">
        <section
          ref="cardRef" class="ncf__card" role="dialog" aria-modal="true" aria-labelledby="ncf-titulo"
          tabindex="-1" @keydown.esc="fechar"
        >
          <span class="ncf__alca" aria-hidden="true" />
          <!-- o selo do assunto e o fechar: iguais nas três etapas -->
          <div class="ncf__topo">
            <span class="ncf__selo">
              <img v-if="logo" :src="logo" alt="" width="28" height="28" class="ncf__selo-logo" @error="logoFalhou = logo">
              <span v-else class="ncf__selo-icone" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in ICONES[texto.seloIcone]" :key="d" :d="d" /></svg>
              </span>
              {{ texto.selo }}
            </span>
            <button type="button" class="ncf__fechar" aria-label="Fechar" @click="fechar">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>

          <div :key="etapa" class="ncf__corpo">
            <!-- 1 · o contato -->
            <template v-if="etapa === 'contato'">
              <h2 id="ncf-titulo" class="ncf__titulo">{{ texto.titulo }}</h2>
              <ul class="ncf__linhas">
                <li v-for="l in texto.linhas" :key="l.titulo" class="ncf__linha">
                  <span class="ncf__icone" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in ICONES[l.icone]" :key="d" :d="d" /></svg></span>
                  <span class="ncf__linha-texto">{{ l.titulo }}<span>{{ l.texto }}</span></span>
                </li>
              </ul>

              <NuTrilho
                v-if="gesto === 'resumo' && !cad.whatsappFora.value" class="ncf__canais" :model-value="cad.canal.value" :opcoes="CANAIS"
                rotulo="Onde receber" largo @update:model-value="trocarCanal"
              />
              <LoginSocial
                v-if="!ehWhats" class="ncf__social" divisor="ou com o seu e-mail" :disabled="cad.enviando.value"
                @google="entrarSocial('google', $event)" @apple="entrarSocial('apple', $event)" @error="erroDoSocial = true; cad.erro.value = $event"
              />
              <form class="ncf__form" @submit.prevent="enviarContato">
                <label class="ncf__rotulo" for="ncf-contato">{{ ehWhats ? 'Seu celular com DDD' : 'Seu e-mail' }}</label>
                <input
                  id="ncf-contato" ref="campoRef" v-model="valor" class="ncf__campo" :class="{ 'ncf__campo--erro': campoComErro }" required
                  :type="ehWhats ? 'tel' : 'email'" :inputmode="ehWhats ? 'tel' : 'email'"
                  :autocomplete="ehWhats ? 'tel-national' : 'email'"
                  :placeholder="ehWhats ? '(11) 90000-0000' : 'seu@email.com'"
                  :aria-invalid="campoComErro" :aria-describedby="cad.erro.value ? 'ncf-erro' : undefined"
                >
                <input v-model="isca" type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="ncf__isca">
                <p v-if="ehWhats" class="ncf__apoio">{{ TEXTO_ACEITE_WHATSAPP }}</p>
                <NuBotaoSeta type="submit" variante="carvao" tamanho="m" largo class="ncf__botao" :loading="cad.enviando.value">{{ cad.enviando.value ? 'Enviando…' : texto.botao }}</NuBotaoSeta>
              </form>
              <Transition name="ncf-erro">
                <p v-if="cad.erro.value" id="ncf-erro" class="ncf__erro" role="alert">
                  <svg class="ncf__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg>
                  <span>{{ cad.erro.value }}</span>
                </p>
              </Transition>
              <div class="ncf__pe">
                <span>{{ texto.rodape }}</span>
                <span class="ncf__entrar">Já tem conta? <NuxtLink :to="linkLogin" @click="fechar">Entrar</NuxtLink></span>
              </div>
              <!-- o aceite fica: criar a conta é aceitar a política de privacidade -->
              <p class="ncf__aceite">Ao criar a conta, você aceita a <NuxtLink to="/institucional/privacy">Privacidade</NuxtLink>.</p>
            </template>

            <!-- 2 · o código, na mesma folha -->
            <template v-else-if="etapa === 'codigo'">
              <h2 id="ncf-titulo" class="ncf__titulo">Digite o código.</h2>
              <p class="ncf__apoio">Enviamos 6 números {{ ehWhats ? 'pelo WhatsApp para' : 'para' }} <b>{{ cad.contato.value }}</b>. Eles valem 10 minutos.</p>
              <LoginCodigo ref="codigoRef" class="ncf__codigo" :verifying="cad.enviando.value" :error="cad.erro.value" @submit="aoCompletarCodigo" />
              <!-- a ajuda, o "confirmando" e o erro moram na mesma linha: nada pula -->
              <p class="ncf__nota" aria-live="polite">
                <Transition name="ncf-troca" mode="out-in">
                  <span v-if="cad.erro.value" key="erro" class="ncf__nota-in ncf__nota--erro" role="alert">
                    <svg class="ncf__erro-icone" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg>
                    <span>{{ cad.erro.value }}</span>
                  </span>
                  <span v-else-if="cad.enviando.value" key="confirmando" class="ncf__nota-in">Confirmando…</span>
                  <span v-else key="ajuda" class="ncf__nota-in">Com os 6 números, a conta é criada e {{ fimDoCodigo }}. Não precisa apertar nada.</span>
                </Transition>
              </p>
              <div class="ncf__links">
                <span v-if="cad.reenviarEm.value > 0" class="ncf__espera">Reenviar em {{ cad.reenviarEm.value }} s</span>
                <NuLinkSeta v-else @click="cad.reenviar(voltar)">Reenviar código</NuLinkSeta>
                <NuLinkSeta tom="tinta" seta="voltar" @click="cad.trocarContato()">{{ ehWhats ? 'Trocar o número' : 'Trocar o e-mail' }}</NuLinkSeta>
              </div>
            </template>

            <!-- 3 · pronto: o check se desenha, uma vez -->
            <template v-else>
              <span class="ncf__check" :class="{ 'ncf__check--aviso': acaoFalhou }" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
              <h2 id="ncf-titulo" class="ncf__titulo">{{ pronto.titulo }}</h2>
              <p class="ncf__apoio">{{ pronto.linha }}</p>
              <NuBotaoSeta variante="carvao" tamanho="m" largo class="ncf__botao ncf__botao--fim" @click="concluir">{{ botaoFinal }}</NuBotaoSeta>
            </template>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* acima do conteúdo e dos modais Nu (9999); o véu claro do C1Folha */
.ncf {
  position: fixed; inset: 0; z-index: 9999;
  display: flex; align-items: center; justify-content: center; padding: 24px 16px;
  background: var(--nu-veu);
  animation: nu-surgir var(--nu-dur-media) var(--nu-ease-cor) backwards;
}
/* o cartão branco de 400px, raio 24, padding 24/24/20 */
.ncf__card {
  position: relative; width: min(400px, 100%); max-height: calc(100dvh - 48px); overflow-y: auto; overscroll-behavior: contain;
  box-sizing: border-box; padding: 24px 24px 20px;
  background: var(--nu-white); color: var(--nu-ink); border-radius: 24px; box-shadow: var(--nu-shadow-float); outline: none;
  animation: nu-subir var(--nu-dur-lenta) var(--nu-ease-saida) backwards;
}
.ncf__alca { display: none; }

/* o selo do assunto e o fechar */
.ncf__topo { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ncf__selo {
  display: inline-flex; align-items: center; gap: 9px; min-width: 0; height: 36px; padding: 0 12px 0 4px; border-radius: var(--nu-r-pill);
  background: var(--nu-cream); color: var(--nu-ink); font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ncf__selo-logo { width: 28px; height: 28px; flex: none; border-radius: 27%; object-fit: cover; box-shadow: 0 0 0 1px var(--nu-ink-10); }
.ncf__selo-icone { width: 28px; height: 28px; flex: none; border-radius: 27%; display: grid; place-items: center; background: var(--nu-blue-bg); color: var(--nu-blue); }
.ncf__fechar {
  position: relative; flex: none; width: 36px; height: 36px; border-radius: 50%; border: 0; cursor: pointer;
  display: grid; place-items: center; background: var(--nu-band); color: var(--nu-gray);
  transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
/* o alvo de toque tem 44px, o círculo fica em 36 */
.ncf__fechar::after { content: ''; position: absolute; inset: -4px; }
.ncf__fechar:hover { background: var(--nu-cream-2); color: var(--nu-ink); }
.ncf__fechar:active { transform: scale(.94); }
.ncf__fechar:focus-visible { outline: 3px solid var(--nu-blue-soft); outline-offset: 2px; }

/* o corpo: a troca de etapa sobe com fade */
.ncf__corpo { display: flex; flex-direction: column; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) backwards; }
.ncf__titulo { margin: 18px 0 0; color: var(--nu-ink); font-size: 23px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.16; text-wrap: balance; }
.ncf__apoio { margin: 10px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.ncf__apoio b { color: var(--nu-ink); font-weight: var(--nu-w-medio); overflow-wrap: anywhere; }

/* as duas linhas: a caixa creme clara, o ícone no círculo branco, o fio entre elas */
.ncf__linhas { list-style: none; margin: 14px 0 0; padding: 2px 14px; border-radius: var(--nu-r-tile); background: color-mix(in srgb, var(--nu-cream) 55%, var(--nu-white)); }
.ncf__linha { display: flex; align-items: center; gap: 12px; padding: 11px 0; }
.ncf__linha + .ncf__linha { border-top: 1px solid var(--nu-line-2); }
.ncf__icone { width: 32px; height: 32px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--nu-white); color: var(--nu-blue); box-shadow: 0 0 0 1px var(--nu-line-2); }
.ncf__linha-texto { flex: 1; min-width: 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.3; overflow-wrap: anywhere; }
.ncf__linha-texto span { display: block; margin-top: 1px; color: var(--nu-gray); font-size: 13.5px; font-weight: 400; }

.ncf__canais { margin-top: 18px; }
/* Google e Apple em cima, nas pílulas de 46px */
.ncf__social { margin-top: 18px; }
.ncf__social :deep(.lab__pilula), .ncf__social :deep(.lgb__pilula) { min-height: 46px; font-size: 15px; }
.ncf__social :deep(.lso__ou) { font-size: 13px; font-weight: var(--nu-w-texto); }
.ncf__form { position: relative; display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }
/* o rótulo existe para o leitor de tela; na tela o placeholder diz o campo */
.ncf__rotulo { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
/* o campo em pílula: hover escurece a borda; o foco acende o anel de 3px, que aperta de 4 para 1px */
.ncf__campo {
  width: 100%; height: 48px; box-sizing: border-box; padding: 0 20px; border: 1px solid var(--nu-line); border-radius: var(--nu-r-pill);
  background: var(--nu-white); color: var(--nu-ink); font: inherit; font-size: 16px; font-weight: var(--nu-w-texto);
  outline: 3px solid transparent; outline-offset: 4px;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), outline-color var(--nu-dur-rapida) var(--nu-ease-cor), outline-offset var(--nu-dur-media) var(--nu-ease-saida);
}
.ncf__campo::placeholder { color: var(--nu-placeholder); }
.ncf__campo:hover { border-color: var(--nu-borda-campo-hover); }
.ncf__campo:focus { outline-color: var(--nu-blue); outline-offset: 1px; border-color: var(--nu-blue); }
.ncf__campo--erro, .ncf__campo--erro:hover { border-color: var(--nu-red); }
.ncf__campo--erro:focus { border-color: var(--nu-red); outline-color: var(--nu-red); }
.ncf__botao { margin-top: 0; }
.ncf__botao--fim { margin-top: 20px; }
.ncf__isca { position: absolute; left: -9999px; width: 1px; height: 1px; opacity: 0; }
/* o erro: a frase com o ícone, no vermelho, logo abaixo do botão */
.ncf__erro { display: flex; align-items: flex-start; gap: 6px; margin: 12px 0 0; color: var(--nu-red-text); font-size: 14px; font-weight: var(--nu-w-medio); line-height: 1.45; }
.ncf__erro-icone { flex: none; margin-top: 1px; }
.ncf-erro-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-media) var(--nu-ease-saida); }
.ncf-erro-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor); }
.ncf-erro-enter-from { opacity: 0; transform: translateY(-3px); }
.ncf-erro-leave-to { opacity: 0; }
/* o aceite, discreto, no pé da folha */
.ncf__aceite { margin: 8px 0 0; color: var(--nu-gray); font-size: 12px; line-height: 1.45; }
.ncf__aceite a { color: inherit; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
/* o rodapé: "Grátis, sem cartão." e "Já tem conta? Entrar" */
.ncf__pe {
  display: flex; align-items: baseline; justify-content: space-between; gap: 4px 12px; flex-wrap: wrap;
  margin-top: 14px; color: var(--nu-gray); font-size: 13px; line-height: 1.45;
}
.ncf__entrar { white-space: nowrap; }
.ncf__pe a {
  display: inline-block; padding: 12px 0; margin: -12px 0; color: var(--nu-ink); font-weight: var(--nu-w-medio);
  text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; text-decoration-color: transparent;
  transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ncf__pe a:hover { text-decoration-color: currentColor; }

/* o código: as seis casas do /login (LoginCodigo) */
.ncf__codigo { margin-top: 20px; }
.ncf__nota { margin: 12px 0 0; min-height: 1.45em; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.ncf__nota-in { display: flex; align-items: flex-start; gap: 6px; }
.ncf__nota--erro { color: var(--nu-red-text); font-weight: var(--nu-w-medio); }
.ncf-troca-enter-active { transition: opacity var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-media) var(--nu-ease-saida); }
.ncf-troca-leave-active { transition: opacity var(--nu-dur-rapida) var(--nu-ease-cor); }
.ncf-troca-enter-from { opacity: 0; transform: translateY(-3px); }
.ncf-troca-leave-to { opacity: 0; }
.ncf__links { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0 24px; min-height: 44px; margin-top: 12px; font-size: 15px; }
.ncf__espera { color: var(--nu-gray); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }

/* pronto: o check verde se desenha (uma vez) */
.ncf__check {
  flex: none; width: 44px; height: 44px; margin-top: 18px; border-radius: 50%; display: grid; place-items: center;
  background: var(--nu-green-bg); color: var(--nu-green-text);
  animation: ncf-pousa var(--nu-dur-lenta) var(--nu-ease-saida) backwards;
}
.ncf__check + .ncf__titulo { margin-top: 14px; }
.ncf__check--aviso { background: var(--nu-amber-bg); color: var(--nu-amber-text); }
.ncf__check path { stroke-dasharray: 1; stroke-dashoffset: 0; animation: ncf-desenha var(--nu-dur-lenta) var(--nu-ease-troca) 160ms backwards; }
@keyframes ncf-pousa { from { opacity: 0; transform: scale(.86); } }
@keyframes ncf-desenha { from { stroke-dashoffset: 1; } }

/* fechar: o inverso, mais rápido que abrir (entrar é a animação do próprio cartão) */
.ncf-leave-active { transition: opacity var(--nu-dur-media) var(--nu-ease-cor); }
.ncf-leave-active .ncf__card { transition: transform var(--nu-dur-media) var(--nu-ease-cor), opacity var(--nu-dur-media) var(--nu-ease-cor); }
.ncf-leave-to { opacity: 0; }
.ncf-leave-to .ncf__card { transform: translateY(8px) scale(.99); opacity: 0; }

/* celular (C1Folha_cel): a folha sobe do pé, raio 28 em cima, com a alça de 38×5 */
@media (max-width: 760px) {
  .ncf { align-items: flex-end; padding: 0; }
  .ncf__card {
    width: 100%; max-height: 92dvh; border-radius: var(--nu-r-card) var(--nu-r-card) 0 0;
    padding: 10px 20px calc(22px + env(safe-area-inset-bottom));
    animation: ncf-sobe var(--nu-dur-lenta) var(--nu-ease-saida) backwards;
  }
  .ncf__alca { display: block; width: 38px; height: 5px; margin: 0 auto 12px; border-radius: var(--nu-r-pill); background: var(--nu-line); }
  .ncf-leave-to .ncf__card { transform: translateY(100%); opacity: 1; }
}
@keyframes ncf-sobe { from { transform: translateY(100%); } }
@media (prefers-reduced-motion: reduce) {
  .ncf, .ncf__card, .ncf__corpo, .ncf__check, .ncf__check path { animation: none; }
  .ncf-leave-active .ncf__card { transition: none; }
}
</style>
