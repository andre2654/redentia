<script setup lang="ts">
/**
 * Wizard de conexão do Aportou MCP, aberto pela /mcp e pela seção MCP da
 * /conta. Nasceu no painel do escritório (RbConexaoModal); quando o B2B saiu
 * deste front (12/11/2026), ficou só o caminho do investidor.
 *
 * FORMATO WIZARD (direção do dono 2026-08-25: "passos simples e em formato
 * de wizard steps", e "de opção apenas claude e chatgpt, tire o resto"):
 * uma pergunta por tela, um artefato por tela, botão grande. Primeiro a
 * escolha (clicar já avança); depois, o caminho de cada um, conferido na
 * documentação oficial dos dois em 23/12/2026:
 *
 *   Claude    a chave e o botão que abre o conector preenchido → testar
 *   ChatGPT   abrir os plugins → criar com a URL → instalar e autorizar com
 *             a chave → testar
 *
 * A última tela era instalar o pack de skills; saiu em 24/10/2026: o servidor
 * MCP já ensina o assistente na conexão e devolve telas prontas. A frase dela
 * é FRASE_DO_TESTE (era a primeira da lista sem clientes do escritório, a
 * mesma desde então).
 *
 * Cursor/Claude Code/Claude Desktop saíram do modal por decisão do dono;
 * as instruções deles continuam vivas na /mcp.
 *
 * Shell forkado do padrão AcaoEtfXrayModal (Teleport + useModalA11y +
 * Escape + scroll-lock). plainKey null = aberto por CTA sem chave nova: a
 * chave só aparece ao ser gerada, na /conta, e a tela dela vira um link para lá.
 *
 * A chave é uma por pessoa e serve nos dois assistentes; gerar outra derruba a
 * antiga em até um minuto. Por isso a janela manda usar a mesma. E ela não traz
 * a carteira: a última tela diz o que falta (CV-21 em copy-compliance.test.ts).
 */
const props = defineProps<{
  open: boolean
  plainKey: string | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

/** A frase do teste na última tela: o que a pessoa cola e o que aparece depois. */
const FRASE_DO_TESTE = {
  // começa pelo nome que a pessoa deu ao conector (nomeConector, a Aportou)
  texto: `${MARCA.nome}, o que mudou hoje em PETR4, VALE3 e HGLG11?`,
  resultado: 'As cotações numa tela só, com a notícia de quem se mexeu.',
}

const temChave = computed(() => props.plainKey !== null)

type Assistente = 'claude' | 'chatgpt'
type Tela = 'prep' | 'url' | 'chave' | 'fim'
// o Claude tem um link que abre o conector preenchido; o ChatGPT não tem, e segue à mão
const CAMINHOS: Record<Assistente, Tela[]> = { claude: ['chave', 'fim'], chatgpt: ['prep', 'url', 'chave', 'fim'] }
const assistente = ref<Assistente | null>(null)
/** 0 = a escolha; 1 em diante = as telas do caminho */
const idx = ref(0)
const caminho = computed(() => (assistente.value ? CAMINHOS[assistente.value] : []))

const NOME: Record<Assistente, string> = { claude: 'Claude', chatgpt: 'ChatGPT' }
// o nome que a pessoa digita no conector (11/11/2026)
const nomeConector = MARCA.nome

const telaId = computed(() => caminho.value[idx.value - 1] ?? 'escolha')
// sem a chave na mão, o gesto da tela dela é gerar em Configurações: só segue quem já ligou
const faltaChave = computed(() => telaId.value === 'chave' && !temChave.value)
const titulo = computed(() => {
  if (telaId.value === 'escolha') return 'Onde você pergunta?'
  if (telaId.value === 'prep') return 'Abra os plugins do ChatGPT.'
  if (telaId.value === 'url') return `Crie o plugin da ${nomeConector}.`
  if (telaId.value === 'fim') return 'Pronto. Agora é só perguntar.'
  if (assistente.value === 'chatgpt') return 'Instale o plugin e cole a chave.'
  return temChave.value ? 'Copie a chave e abra no Claude.' : 'Gere a sua chave.'
})

/** Troca a tela e leva o foco ao título novo: o botão que estava em foco some com a
 *  anterior, e sem isto o leitor de tela não anuncia o passo. */
const tituloRef = ref<HTMLElement | null>(null)
function irPara(n: number) {
  idx.value = n
  nextTick(() => tituloRef.value?.focus())
}
function escolher(a: Assistente) {
  assistente.value = a
  irPara(1)
}
function voltar() {
  if (idx.value <= 1) { assistente.value = null; irPara(0); return }
  irPara(idx.value - 1)
}
function avancar() {
  if (idx.value >= caminho.value.length) { emit('close'); return }
  irPara(idx.value + 1)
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

        <!-- progresso: contador + barras, o mesmo idioma dos passadores do hero.
             Só depois da escolha: cada assistente tem a sua conta de passos -->
        <template v-if="assistente">
          <div class="rbcx__prog" aria-hidden="true">
            <span v-for="n in caminho.length" :key="n" class="rbcx__prog-bar" :class="{ 'rbcx__prog-bar--on': n <= idx }" />
          </div>
          <p class="rbcx__prog-txt">Passo {{ idx }} de {{ caminho.length }}</p>
        </template>

        <h4 :id="titleId" ref="tituloRef" class="rbcx__title" tabindex="-1">{{ titulo }}</h4>

        <!-- ——— a escolha ——— -->
        <div v-if="telaId === 'escolha'" class="rbcx__body">
          <p class="rbcx__dek">
            O passo a passo muda conforme o assistente. Dá para conectar os dois com a mesma chave.
            <template v-if="!temChave">Ela é gerada em Configurações, na seção MCP.</template>
          </p>
          <div class="rbcx__opcoes">
            <button type="button" class="rbcx__opcao" @click="escolher('claude')">
              <span class="rbcx__opcao-nome">Claude</span>
              <span class="rbcx__opcao-hint">no navegador e no app; em conta de empresa, quem administra adiciona</span>
              <span class="rbcx__opcao-seta" aria-hidden="true">→</span>
            </button>
            <button type="button" class="rbcx__opcao" @click="escolher('chatgpt')">
              <span class="rbcx__opcao-nome">ChatGPT</span>
              <span class="rbcx__opcao-hint">no navegador, depende do seu plano no ChatGPT</span>
              <span class="rbcx__opcao-seta" aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <!-- ——— ChatGPT: abrir os plugins ——— -->
        <div v-else-if="telaId === 'prep'" class="rbcx__body">
          <p class="rbcx__dek">
            Na página de plugins, clique no <strong>+</strong> e escolha
            <strong>Adicionar servidor MCP personalizado</strong> (em inglês, Add custom MCP server).
          </p>
          <a href="https://chatgpt.com/plugins" target="_blank" rel="noopener" class="rbcx__acao">
            Abrir os plugins do ChatGPT
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
          </a>
          <p class="rbcx__nota">
            A opção não aparece? Ela depende do seu plano no ChatGPT e, numa conta de empresa,
            de quem administra.
          </p>
        </div>

        <!-- ——— ChatGPT: criar o plugin ——— -->
        <div v-else-if="telaId === 'url'" class="rbcx__body">
          <p class="rbcx__dek">
            No nome, digite <code class="rbcx__inline">{{ nomeConector }}</code>. Em
            <strong>Server URL</strong>, cole o endereço abaixo e, na autenticação, escolha
            <strong>OAuth</strong>.
          </p>
          <div class="rbcx__code-wrap">
            <button type="button" class="rbcx__copy" @click="copiar('url', MCP_ENDPOINT)">{{ copiado === 'url' ? 'Copiado' : 'Copiar' }}</button>
            <pre class="rbcx__code rbcx__code--wrap"><code>{{ MCP_ENDPOINT }}</code></pre>
          </div>
          <p class="rbcx__nota">
            Leia o aviso, marque <strong>Entendo e quero continuar</strong> e clique em
            <strong>Criar como plugin</strong> (em inglês, Create as a plugin).
          </p>
        </div>

        <!-- ——— a chave: no Claude, com o botão que abre o conector preenchido ——— -->
        <div v-else-if="telaId === 'chave'" class="rbcx__body">
          <p v-if="assistente === 'chatgpt'" class="rbcx__dek">
            Na <a href="https://chatgpt.com/plugins?view=personal" target="_blank" rel="noopener" class="rbcx__link">página dos seus plugins</a>,
            abra o que você criou e clique no <strong>+</strong> para instalar. Quando a página de
            autorização da {{ nomeConector }} abrir, cole a chave e clique em <strong>Autorizar</strong>.
          </p>
          <template v-if="temChave">
            <div class="rbcx__code-wrap">
              <button type="button" class="rbcx__copy" @click="copiar('chave', plainKey!)">{{ copiado === 'chave' ? 'Copiada' : 'Copiar' }}</button>
              <pre class="rbcx__code rbcx__code--wrap" data-clarity-mask="true"><code>{{ plainKey }}</code></pre>
            </div>
            <p class="rbcx__nota">
              Guarde a chave: ela não aparece de novo depois que você sair desta página. Se gerar outra,
              esta para de valer.
            </p>
            <div v-if="assistente === 'claude'" class="rbcx__claude">
              <p class="rbcx__dek">
                O Claude abre uma janela para você conferir o endereço. Clique em Conectar e cole a sua chave.
              </p>
              <a :href="linkConectorClaude(nomeConector)" target="_blank" rel="noopener" class="rbcx__acao">
                Abrir no Claude
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
              </a>
              <p class="rbcx__nota">
                O endereço certo é <code class="rbcx__inline">{{ MCP_ENDPOINT }}</code>. Se aparecerem
                <strong>Continuar</strong> e <strong>Adicionar</strong>, clique neles antes de Conectar.
              </p>
            </div>
          </template>
          <template v-else>
            <div class="rbcx__aviso" role="status">
              <p class="rbcx__aviso-p">
                A chave é gerada em Configurações, na seção MCP, e aparece uma única vez. Ao gerar,
                este passo a passo abre de novo, com ela pronta para copiar.
              </p>
              <NuxtLink to="/conta#mcp" class="rbcx__aviso-btn" @click="emit('close')">Abrir Configurações</NuxtLink>
            </div>
            <p class="rbcx__nota">
              Já guardou a sua chave? Use a mesma:
              <template v-if="assistente === 'claude'">
                <a :href="linkConectorClaude(nomeConector)" target="_blank" rel="noopener" class="rbcx__link">abra o conector no Claude</a>
                e cole a chave na página da {{ nomeConector }}.
              </template>
              <template v-else>ela vale nos dois assistentes.</template>
              Se gerar outra, a antiga para de valer e o assistente já ligado precisa da nova.
            </p>
          </template>
        </div>

        <!-- ——— testar com uma frase pronta ——— -->
        <div v-else class="rbcx__body">
          <p v-if="assistente === 'chatgpt'" class="rbcx__dek">
            Abra uma conversa nova. Se aparecerem as opções Chat e Work, escolha <strong>Work</strong>.
            Digite <strong>@</strong>, escolha <strong>{{ nomeConector }}</strong> e cole a frase abaixo.
          </p>
          <p v-else class="rbcx__dek">
            Abra uma conversa nova e cole a frase abaixo. O Claude já sabe quando chamar a
            {{ nomeConector }}, e a resposta vem pronta. Não precisa instalar nada.
          </p>
          <div class="rbcx__code-wrap">
            <button type="button" class="rbcx__copy" @click="copiar('frase', FRASE_DO_TESTE.texto)">{{ copiado === 'frase' ? 'Copiada' : 'Copiar' }}</button>
            <pre class="rbcx__code rbcx__code--wrap"><code>{{ FRASE_DO_TESTE.texto }}</code></pre>
          </div>
          <p class="rbcx__nota">
            {{ FRASE_DO_TESTE.resultado }}
          </p>
          <p class="rbcx__nota">
            Para o assistente ler a sua carteira, conecte os seus bancos na {{ nomeConector }}. A conexão
            faz parte da assinatura.
          </p>
        </div>

        <div v-if="telaId !== 'escolha'" class="rbcx__foot">
          <button type="button" class="rbcx__btn rbcx__btn--ghost" @click="voltar">Voltar</button>
          <button type="button" class="rbcx__btn" :class="{ 'rbcx__btn--ghost': faltaChave }" @click="avancar">
            {{ idx >= caminho.length ? 'Concluir' : faltaChave ? 'Já conectei' : 'Continuar' }}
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
  background: var(--nu-day-card); border-radius: var(--nu-r-card-lg);
  padding: 36px 40px 34px; box-shadow: var(--nu-shadow-day-modal);
  animation: rbcxrise .24s var(--nu-ease-saida);
}
.rbcx__card:focus, .rbcx__title:focus { outline: none; }
@keyframes rbcxfade { from { opacity: 0; } }
@keyframes rbcxrise { from { opacity: 0; transform: translateY(14px) scale(.98); } }

.rbcx__head { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
.rbcx__eyebrow { color: var(--nu-blue-text); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); text-transform: uppercase; letter-spacing: 1.6px; }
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
  font-variant-numeric: tabular-nums; text-transform: uppercase; letter-spacing: 1px;
}

.rbcx__title { margin: 8px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-forte); letter-spacing: -0.03em; line-height: 1.15; }

.rbcx__body { margin-top: 14px; }
.rbcx__dek { margin: 0; color: var(--nu-gray-2); font-size: var(--nu-fs-md); font-weight: 500; line-height: 1.65; }
.rbcx__dek strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.rbcx__nota { margin: 14px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-dense); font-weight: 500; line-height: 1.6; }
.rbcx__nota strong { color: var(--nu-ink); font-weight: var(--nu-w-forte); }
.rbcx__inline {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; overflow-wrap: anywhere;
  font-size: .92em; color: var(--nu-blue-deep); background: var(--nu-cream); padding: 1px 6px; border-radius: 5px;
}
/* a segunda parte da tela da chave: depois de copiar, abrir no Claude */
.rbcx__claude { margin-top: 22px; padding-top: 22px; border-top: 1px solid var(--nu-line-2); }
.rbcx__link { color: var(--nu-blue-deep); font-weight: var(--nu-w-forte); text-decoration: underline; text-underline-offset: 3px; }
.rbcx__link:hover { color: var(--nu-blue-hover); }
.rbcx__link:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

/* ——— escolha: dois cards grandes, clicar avança ——— */
.rbcx__opcoes { margin-top: 20px; display: grid; gap: 12px; }
.rbcx__opcao {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto;
  align-items: center; column-gap: 14px; text-align: left;
  padding: 20px 22px; border: 1.5px solid var(--nu-cream-2); border-radius: var(--nu-r-tile);
  background: var(--nu-white); cursor: pointer; font-family: inherit;
  transition: border-color .2s, background .2s, transform .18s;
}
.rbcx__opcao:hover { border-color: var(--nu-blue); background: var(--nu-cream); transform: translateY(-2px); }
.rbcx__opcao:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
.rbcx__opcao-nome { grid-column: 1; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -0.02em; }
.rbcx__opcao-hint { grid-column: 1; margin-top: 3px; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: 500; }
.rbcx__opcao-seta { grid-column: 2; grid-row: 1 / span 2; color: var(--nu-blue-deep); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); }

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
.rbcx__code-wrap { position: relative; margin-top: 18px; padding-top: 44px; background: var(--nu-navy); border-radius: 16px; }
.rbcx__code {
  margin: 0; padding: 0 22px 18px; overflow-x: auto;
  color: var(--nu-blue-soft); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--nu-fs-sm); line-height: 1.65; white-space: pre;
}
/* a chave quebra em qualquer letra; a frase e o endereço, entre as palavras */
.rbcx__code--wrap { white-space: pre-wrap; overflow-wrap: anywhere; }
.rbcx__copy {
  position: absolute; top: 8px; right: 10px; border: 0; border-radius: var(--nu-r-pill);
  cursor: pointer; font-family: inherit;
  padding: 8px 18px; background: var(--nu-cream-text-14); color: var(--nu-cream-text);
  font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); transition: background .2s;
}
.rbcx__copy:hover { background: var(--nu-cream-text-22); }
.rbcx__copy:focus-visible { outline: 2px solid var(--nu-cream-text); outline-offset: 2px; }

.rbcx__aviso {
  margin-top: 18px; padding: 16px 18px; border-radius: 14px;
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
.rbcx__btn--ghost { background: var(--nu-cream); color: var(--nu-ink); }
.rbcx__btn--ghost:hover { background: var(--nu-cream-2); }
.rbcx__btn:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

@media (max-width: 760px) {
  .rbcx { padding: 16px; }
  .rbcx__card { padding: 26px 20px 24px; }
  .rbcx__title { font-size: var(--nu-fs-2xl); }
  .rbcx__acao { width: 100%; justify-content: center; }
  .rbcx__foot .rbcx__btn { flex: 1; }
}
</style>
