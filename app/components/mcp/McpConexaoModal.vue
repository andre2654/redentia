<script setup lang="ts">
/**
 * Wizard de conexão do Aportou MCP, aberto pela /mcp e pela seção MCP da
 * /conta. Nasceu no painel do escritório (RbConexaoModal); quando o B2B saiu
 * deste front (12/11/2026), ficou só o caminho do investidor.
 *
 * FORMATO WIZARD (direção do dono 2026-08-25: "passos simples e em formato
 * de wizard steps", e "de opção apenas claude e chatgpt, tire o resto"):
 * uma pergunta por tela, um artefato por tela, botão grande. Cinco telas:
 *
 *   1. Escolha o assistente (Claude ou ChatGPT — clicar já avança)
 *   2. Preparar (Claude: abrir os conectores · ChatGPT: ligar o dev mode)
 *   3. Criar o conector (nome + URL copiável)
 *   4. Autorizar (a CHAVE REAL copiável; sem chave, o aviso com o link para a /conta)
 *   5. Testar com uma frase pronta — Concluir
 *
 * O passo 5 era instalar o pack de skills; saiu em 24/10/2026: o servidor MCP
 * já ensina o assistente na conexão e devolve telas prontas. A frase do
 * passo 5 é FRASE_DO_TESTE (era a primeira da lista sem clientes do
 * escritório, a mesma desde então).
 *
 * Cursor/Claude Code/Claude Desktop saíram do modal por decisão do dono;
 * as instruções deles continuam vivas na /mcp.
 *
 * Shell forkado do padrão AcaoEtfXrayModal (Teleport + useModalA11y +
 * Escape + scroll-lock). plainKey null = aberto por CTA sem chave nova: a
 * chave pessoal vive na /conta, e o passo 4 vira um link para lá.
 */
const props = defineProps<{
  open: boolean
  plainKey: string | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

/** A frase do teste no passo 5: o que a pessoa cola e o que aparece depois. */
const FRASE_DO_TESTE = {
  // começa pelo nome que a pessoa deu ao conector (nomeConector, a Aportou)
  texto: `${MARCA.nome}, o que mudou hoje em PETR4, VALE3 e HGLG11?`,
  resultado: 'As cotações numa tela só, com a notícia de quem se mexeu.',
}

const ENDPOINT = 'https://redentia-api.saraivada.com/mcp'
const temChave = computed(() => props.plainKey !== null)

type Assistente = 'claude' | 'chatgpt'
const assistente = ref<Assistente | null>(null)
/** 0 = escolha; 1..4 = prep, url, chave, fim */
const idx = ref(0)
const TOTAL = 5

const NOME: Record<Assistente, string> = { claude: 'Claude', chatgpt: 'ChatGPT' }
// o nome que a pessoa digita no conector (11/11/2026)
const nomeConector = MARCA.nome

const TITULOS: Record<string, string> = {
  'prep-claude': 'Abra os conectores.',
  'prep-chatgpt': 'Ligue o modo desenvolvedor.',
  url: 'Crie o conector.',
  chave: 'Autorize com a chave.',
  fim: 'Pronto. Agora é só perguntar.',
}
const telaId = computed(() => {
  if (idx.value === 0) return 'escolha'
  const passo = ['prep', 'url', 'chave', 'fim'][idx.value - 1]
  return passo === 'prep' ? `prep-${assistente.value}` : passo!
})
const titulo = computed(() => {
  if (telaId.value === 'escolha') return 'Onde você pergunta?'
  return TITULOS[telaId.value] ?? ''
})

function escolher(a: Assistente) {
  assistente.value = a
  idx.value = 1
}
function voltar() {
  if (idx.value <= 1) { idx.value = 0; assistente.value = null; return }
  idx.value--
}
function avancar() {
  if (idx.value >= TOTAL - 1) { emit('close'); return }
  idx.value++
}

/* copiar com feedback; clipboard pode estar bloqueado e o timer se limpa */
const copiado = ref<string | null>(null)
let copiaTimer: ReturnType<typeof setTimeout> | undefined
async function copiar(id: string, texto: string) {
  try { await navigator.clipboard?.writeText(texto) }
  catch { /* clipboard bloqueado */ }
  copiado.value = id
  clearTimeout(copiaTimer)
  copiaTimer = setTimeout(() => { copiado.value = null }, 1600)
}

const cardRef = ref<HTMLElement | null>(null)
useModalA11y(cardRef, toRef(props, 'open'))
const titleId = useId()

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

watch(() => props.open, (open) => {
  if (import.meta.server) return
  document.documentElement.style.overflow = open ? 'hidden' : ''
  if (open) {
    assistente.value = null
    idx.value = 0
    copiado.value = null
    document.addEventListener('keydown', onKey)
    nextTick(() => cardRef.value?.focus())
  } else {
    document.removeEventListener('keydown', onKey)
  }
})

onBeforeUnmount(() => {
  if (import.meta.server) return
  document.removeEventListener('keydown', onKey)
  document.documentElement.style.overflow = ''
  clearTimeout(copiaTimer)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="rbcx" @click="emit('close')">
      <div ref="cardRef" class="rbcx__card" role="dialog" aria-modal="true" :aria-labelledby="titleId" tabindex="-1" @click.stop>
        <div class="rbcx__head">
          <span class="rbcx__eyebrow">
            {{ assistente ? `Conectar · ${NOME[assistente]}` : 'Conectar · Aportou MCP' }}
          </span>
          <button type="button" class="rbcx__close" aria-label="Fechar" @click="emit('close')">✕</button>
        </div>

        <!-- progresso: contador + barras, o mesmo idioma dos passadores do hero -->
        <div class="rbcx__prog" aria-hidden="true">
          <span v-for="n in TOTAL" :key="n" class="rbcx__prog-bar" :class="{ 'rbcx__prog-bar--on': n <= idx + 1 }" />
        </div>
        <p class="rbcx__prog-txt">Passo {{ idx + 1 }} de {{ TOTAL }}</p>

        <h4 :id="titleId" class="rbcx__title">{{ titulo }}</h4>

        <!-- ——— 1 · escolha ——— -->
        <div v-if="telaId === 'escolha'" class="rbcx__body">
          <p class="rbcx__dek">O passo a passo muda conforme o assistente. Dá pra conectar os dois, um de cada vez.</p>
          <div class="rbcx__opcoes">
            <button type="button" class="rbcx__opcao" @click="escolher('claude')">
              <span class="rbcx__opcao-nome">Claude</span>
              <span class="rbcx__opcao-hint">claude.ai, no navegador ou no app</span>
              <span class="rbcx__opcao-seta" aria-hidden="true">→</span>
            </button>
            <button type="button" class="rbcx__opcao" @click="escolher('chatgpt')">
              <span class="rbcx__opcao-nome">ChatGPT</span>
              <span class="rbcx__opcao-hint">pelo modo desenvolvedor, em plano pago</span>
              <span class="rbcx__opcao-seta" aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <!-- ——— 2 · preparar ——— -->
        <div v-else-if="telaId === 'prep-claude'" class="rbcx__body">
          <p class="rbcx__dek">
            Abra as configurações de conectores do Claude e clique em
            <strong>Add custom connector</strong>.
          </p>
          <a href="https://claude.ai/settings/connectors" target="_blank" rel="noopener" class="rbcx__acao">
            Abrir claude.ai/settings/connectors
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
          </a>
          <p class="rbcx__nota">O botão fica no fim da lista de conectores.</p>
        </div>

        <div v-else-if="telaId === 'prep-chatgpt'" class="rbcx__body">
          <p class="rbcx__dek">
            No ChatGPT, vá em <strong>Settings → Apps &amp; Connectors → Advanced settings</strong>
            e ligue o <strong>Developer mode</strong>.
          </p>
          <p class="rbcx__nota">Precisa de plano pago da OpenAI. O interruptor fica no fim da tela de Advanced.</p>
        </div>

        <!-- ——— 3 · criar o conector ——— -->
        <div v-else-if="telaId === 'url'" class="rbcx__body">
          <p v-if="assistente === 'claude'" class="rbcx__dek">
            No <strong>Name</strong>, digite <code class="rbcx__inline">{{ nomeConector }}</code>.
            Na <strong>URL</strong>, cole o endereço abaixo. Conclua com <strong>Add</strong>
            e clique em <strong>Connect</strong>.
          </p>
          <p v-else class="rbcx__dek">
            Clique em <strong>Create</strong>, nomeie <code class="rbcx__inline">{{ nomeConector }}</code>,
            cole a URL abaixo e escolha <strong>OAuth</strong> na autenticação.
          </p>
          <div class="rbcx__code-wrap">
            <button type="button" class="rbcx__copy" @click="copiar('url', ENDPOINT)">{{ copiado === 'url' ? 'Copiado' : 'Copiar' }}</button>
            <pre class="rbcx__code"><code>{{ ENDPOINT }}</code></pre>
          </div>
        </div>

        <!-- ——— 4 · autorizar ——— -->
        <div v-else-if="telaId === 'chave'" class="rbcx__body">
          <p class="rbcx__dek">
            A página de autorização da {{ nomeConector }} abre sozinha. Cole a chave e clique em
            <strong>Autorizar</strong>.
          </p>
          <template v-if="temChave">
            <div class="rbcx__code-wrap">
              <button type="button" class="rbcx__copy" @click="copiar('chave', plainKey!)">{{ copiado === 'chave' ? 'Copiada' : 'Copiar' }}</button>
              <pre class="rbcx__code rbcx__code--wrap" data-clarity-mask="true"><code>{{ plainKey }}</code></pre>
            </div>
            <p class="rbcx__nota">Ela não aparece de novo depois que você sair do painel. Se perder, revogue e gere outra.</p>
          </template>
          <div v-else class="rbcx__aviso" role="status">
            <p class="rbcx__aviso-p">
              A sua chave pessoal (rdt_mcp_…) fica em Configurações, seção MCP. Copie de lá e
              cole na página de autorização.
            </p>
            <NuxtLink to="/conta" class="rbcx__aviso-btn" @click="emit('close')">Abrir Configurações</NuxtLink>
          </div>
        </div>

        <!-- ——— 5 · testar com uma frase pronta ——— -->
        <div v-else class="rbcx__body">
          <p class="rbcx__dek">
            Abra uma conversa nova e cole a frase abaixo. O {{ assistente ? NOME[assistente] : 'assistente' }} já sabe
            quando chamar a {{ nomeConector }}, e a resposta vem pronta. Não precisa instalar nada.
          </p>
          <div class="rbcx__code-wrap">
            <button type="button" class="rbcx__copy" @click="copiar('frase', FRASE_DO_TESTE.texto)">{{ copiado === 'frase' ? 'Copiada' : 'Copiar' }}</button>
            <pre class="rbcx__code rbcx__code--wrap"><code>{{ FRASE_DO_TESTE.texto }}</code></pre>
          </div>
          <p class="rbcx__nota">
            {{ FRASE_DO_TESTE.resultado }}
          </p>
        </div>

        <div v-if="telaId !== 'escolha'" class="rbcx__foot">
          <button type="button" class="rbcx__btn rbcx__btn--ghost" @click="voltar">Voltar</button>
          <button type="button" class="rbcx__btn" @click="avancar">
            {{ idx >= TOTAL - 1 ? 'Concluir' : 'Continuar' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.rbcx {
  position: fixed; inset: 0; z-index: 9999; background: var(--nu-day-backdrop);
  backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center; padding: 32px;
  animation: rbcxfade .18s ease;
}
.rbcx__card {
  width: min(600px, 94vw); max-height: 88vh; overflow: auto;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g);
  padding: 32px 36px; box-shadow: var(--nu-cartao-sombra-folha);
  animation: rbcxrise .24s var(--nu-ease-saida);
}
.rbcx__card:focus { outline: none; }
@keyframes rbcxfade { from { opacity: 0; } }
@keyframes rbcxrise { from { opacity: 0; transform: translateY(14px) scale(.98); } }

.rbcx__head { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
/* segunda passada (08/12/2026): a folha do site (raio 24, a sombra de folha), rótulos sem caixa alta, o código no painel creme */
.rbcx__eyebrow { color: var(--nu-blue-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.rbcx__close {
  flex-shrink: 0; width: 40px; height: 40px; border: 0; border-radius: 50%; cursor: pointer;
  background: var(--nu-day-close); color: var(--nu-gray-2); font-size: var(--nu-fs-md);
  display: grid; place-items: center; transition: background .2s;
}
.rbcx__close:hover { background: var(--nu-cream-2); }
.rbcx__close:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

/* progresso: barras finas, o idioma dos passadores de passo a passo */
.rbcx__prog { display: flex; gap: 5px; margin-top: 22px; }
.rbcx__prog-bar { flex: 1; height: 4px; border-radius: 2px; background: var(--nu-cream-2); transition: background .3s; }
.rbcx__prog-bar--on { background: var(--nu-blue-deep); }
.rbcx__prog-txt {
  margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio);
  font-variant-numeric: tabular-nums;
}

.rbcx__title { margin: 8px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; }

.rbcx__body { margin-top: 14px; }
.rbcx__dek { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: 500; line-height: 1.65; }
.rbcx__dek strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.rbcx__nota { margin: 14px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: 500; line-height: 1.6; }
.rbcx__inline {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .92em; color: var(--nu-ink); background: var(--nu-painel); padding: 2px 6px; border-radius: 6px;
}
.rbcx__link { color: var(--nu-blue-deep); font-weight: var(--nu-w-forte); text-decoration: underline; text-underline-offset: 3px; }
.rbcx__link:hover { color: var(--nu-blue-hover); }
.rbcx__link:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

/* ——— escolha: dois cards grandes, clicar avança ——— */
.rbcx__opcoes { margin-top: 20px; display: grid; gap: 12px; }
.rbcx__opcao {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto;
  align-items: center; column-gap: 14px; text-align: left;
  padding: 20px 22px; border: 0; border-radius: var(--nu-r-cartao-p);
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); cursor: pointer; font-family: inherit;
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-saida), transform var(--nu-dur-media) var(--nu-ease-saida);
}
.rbcx__opcao:hover { box-shadow: var(--nu-cartao-sombra-hover); transform: translateY(-2px); }
.rbcx__opcao:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
.rbcx__opcao-nome { grid-column: 1; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.rbcx__opcao-hint { grid-column: 1; margin-top: 3px; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: 500; }
.rbcx__opcao-seta { grid-column: 2; grid-row: 1 / span 2; color: var(--nu-blue-text); font-size: 18px; font-weight: var(--nu-w-medio); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.rbcx__opcao:hover .rbcx__opcao-seta { transform: translateX(3px); }

/* ——— o artefato de ação (link externo / download): pílula azul grande ——— */
.rbcx__acao {
  display: inline-flex; align-items: center; gap: 9px; margin-top: 18px;
  min-height: 48px; padding: 0 26px;
  background: var(--nu-blue); color: var(--nu-white); border-radius: var(--nu-r-pill);
  font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); transition: background .2s;
}
.rbcx__acao:hover { background: var(--nu-blue-hover); color: var(--nu-white); }
.rbcx__acao:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 3px; }

/* bloco de código: a faixa de 44px impede o Copiar de cobrir a primeira linha */
.rbcx__code-wrap { position: relative; margin-top: 18px; padding-top: 52px; background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); border-radius: var(--nu-r-cartao-p); }
.rbcx__code {
  margin: 0; padding: 0 22px 18px; overflow-x: auto;
  color: var(--nu-ink); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--nu-fs-sm); line-height: 1.65; white-space: pre;
}
.rbcx__code--wrap { white-space: pre-wrap; word-break: break-all; }
.rbcx__copy {
  position: absolute; top: 8px; right: 10px; border: 0; border-radius: var(--nu-r-pill);
  cursor: pointer; font-family: inherit;
  min-height: 36px; padding: 0 16px; background: var(--nu-white); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno);
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.rbcx__copy:hover { background: var(--nu-painel); }
.rbcx__copy:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.rbcx__aviso {
  margin-top: 18px; padding: 16px 18px; border-radius: var(--nu-r-cartao-p);
  background: var(--nu-amber-bg);
  display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
}
.rbcx__aviso-p { margin: 0; flex: 1 1 280px; color: var(--nu-amber-text); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.55; }
.rbcx__aviso-btn {
  display: inline-flex; align-items: center;
  border: 0; border-radius: var(--nu-r-pill); cursor: pointer; font-family: inherit;
  min-height: 44px; padding: 0 20px; background: var(--nu-ink); color: var(--nu-white);
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); transition: background .2s;
}
.rbcx__aviso-btn:hover { background: var(--nu-ink-hover); color: var(--nu-white); }
.rbcx__aviso-btn:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

.rbcx__foot { display: flex; justify-content: space-between; gap: 10px; margin-top: 28px; }
.rbcx__btn {
  border: 0; border-radius: var(--nu-r-pill); cursor: pointer; font-family: inherit;
  min-height: 48px; padding: 0 28px; background: var(--nu-ink); color: var(--nu-white);
  font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); transition: background .2s;
}
.rbcx__btn:hover { background: var(--nu-ink-hover); }
.rbcx__btn--ghost { background: var(--nu-white); color: var(--nu-ink); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno); }
.rbcx__btn--ghost:hover { background: var(--nu-painel); }
.rbcx__btn:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

@media (max-width: 760px) {
  .rbcx { padding: 16px; }
  .rbcx__card { padding: 24px 20px; }
  .rbcx__acao { width: 100%; justify-content: center; }
  .rbcx__foot .rbcx__btn { flex: 1; }
}
</style>
