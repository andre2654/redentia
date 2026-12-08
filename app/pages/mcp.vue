<script setup lang="ts">
// /mcp — documentação pública do Aportou MCP (até 11/11/2026, Redentia MCP). REBUILD guiado pelo dono
// (2026-07-17): a 1ª versão saiu do padrão visual; esta é reconstruída
// componente a componente, cada um aprovado antes do próximo. Régua de
// design: a gramática EXATA dos hubs (calculadoras/teses) — hero creme com
// eyebrow + H1 gigante + sub (valores copiados verbatim do chb__hero) — e a
// identidade MCP do ContaMcp só onde for a banda azul.
//
// CTA auth-aware sem variar o SSR (regra do repo: CDN não varia por cookie):
// servidor sempre renderiza o destino anônimo (/login?redirect=/conta#mcp,
// que pra quem já está logado repassa na hora); pós-mount troca pra direto.
import { referenciaOrganizacao } from '~/utils/json-ld'

const { isAuthenticated } = useAuthState()
const entidade = String(useRuntimeConfig().public.siteUrl)
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const ctaTo = computed(() => (mounted.value && isAuthenticated.value ? '/conta#mcp' : '/login?redirect=%2Fconta%23mcp'))

/* O wizard de conexão é o McpConexaoModal (o mesmo da seção MCP da /conta). */
/* os três passos (texto de antes), no NuPassos da base */
const PASSOS = [
  { titulo: 'Gere a chave', texto: 'Em Configurações, seção MCP. A chave aparece uma única vez, copie na hora.' },
  { titulo: 'Conecte no assistente', texto: 'O passo a passo abre logo abaixo, no formato do Claude ou do ChatGPT.' },
  { titulo: 'Pergunte', texto: '"Como está a minha carteira hoje?" e a resposta vem com os seus dados reais.' },
]
const conexaoAberta = ref(false)
// repasse (07/12/2026): o topo é o azul curto; no celular o topo fino vai por cima
definePageMeta({ azul: true })

/* ——— tabela comparativa (referência do dono 2026-07-18, perguntas de
       INVESTIDOR): o que muda quando a IA ganha os dados da Redentia ——— */
type Cell = 'yes' | 'no' | 'partial' | 'na'
const COMPARE_COLS = ['App da corretora', 'App de carteira', 'IA sem conexão']
/** o rótulo de cada resposta no celular (a célula leva o nome da coluna: o cabeçalho sai da vista) */
const ROTULOS_CMP = [...COMPARE_COLS, 'Aportou MCP']
const COMPARE: { q: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { q: 'Ver a carteira consolidada de várias corretoras', cells: ['no', 'yes', 'no', 'yes'] },
  { q: 'Perguntar em linguagem natural sobre a MINHA carteira', cells: ['no', 'no', 'partial', 'yes'] },
  { q: '"Quanto recebi de dividendos este ano?"', cells: ['partial', 'yes', 'no', 'yes'] },
  { q: 'Cruzar a carteira com uma tese de investimento', cells: ['no', 'no', 'no', 'yes'] },
  { q: 'Cotações e fundamentos da B3 na conversa, sem alucinação', cells: ['na', 'na', 'no', 'yes'] },
  { q: 'Enxergar concentração e risco antes de aportar', cells: ['no', 'partial', 'no', 'yes'] },
  { q: 'Funcionar dentro do Claude e do Cursor', cells: ['no', 'no', 'na', 'yes'] },
  { q: 'Notícias do dia com leitura de IA sobre os seus ativos', cells: ['no', 'no', 'partial', 'yes'] },
  { q: '"E se o dólar for a R$ 7?" com a faixa em reais de hoje, por ativo', cells: ['no', 'no', 'no', 'yes'] },
  { q: 'Somente leitura, revogável em um clique', cells: ['na', 'yes', 'na', 'yes'] },
]

/* ——— FAQ (accordion padrão do site + FAQPage no JSON-LD) ——— */
const FAQS = [
  { q: 'O que é o Aportou MCP?', a: 'MCP (Model Context Protocol) é o padrão aberto que conecta assistentes de IA a fontes de dados externas. O Aportou MCP é o servidor oficial da Aportou nesse padrão: com ele, o Claude, o Cursor e outros clientes compatíveis respondem sobre a sua carteira, cotações da B3, teses e notícias com dados reais, não genéricos, e rodam o motor de projeções da Aportou sobre uma carteira.' },
  { q: 'O que são os cenários e projeções?', a: 'É o motor de projeções da Aportou dentro da sua IA, em duas ferramentas: list_scenarios lista os cenários estudados pela Aportou, com fontes, e simulate_scenario aplica um cenário (ou um choque de dólar, Selic, bolsa, petróleo ou inflação montado na hora) sobre a carteira que você descreve na conversa e devolve a faixa do patrimônio em reais de hoje, com quem mais sente o choque e por quê. O escopo vem desligado: ligue em Configurações, seção MCP, em Cenários e projeções.' },
  { q: 'A Aportou prevê o mercado?', a: 'Não. Ela mostra a faixa do que pode acontecer com uma carteira num cenário, da ponta de baixo (p10) à de cima (p90), em reais de hoje e com as premissas abertas. Cenário estudado pela Aportou vem com fontes; cenário montado na hora vem rotulado assim, sem precedente histórico que o ancore. É faixa estatística, não previsão nem promessa de retorno, e não é recomendação.' },
  { q: 'Quanto custa?', a: 'Nada. A chave é gratuita: basta ter uma conta na Aportou, gerar a chave em Configurações e colar a configuração no seu assistente.' },
  { q: 'Existe limite de uso?', a: 'Sim, um limite de uso justo: 50 consultas por dia e 60 por minuto por chave, que renovam sozinhos. A simulação de cenário é cálculo pesado e tem um sub-limite próprio, de 10 por dia e 3 por minuto, que também conta nas 50 do dia. É bem mais do que uma conversa sobre a sua carteira consome, e existe para manter a chave gratuita de pé para todo mundo. Escritório que usa o MCP como ferramenta de trabalho tem plano próprio na Redentia, o produto da mesma empresa para escritórios, com limite muito maior: redentia.com.br.' },
  { q: 'A IA consegue mexer na minha carteira?', a: 'Não. O acesso é somente leitura por design: o MCP responde consultas (posições, proventos, cotações, teses, notícias) e não executa nenhuma ação. Não existe ferramenta de compra, venda ou alteração de dados.' },
  { q: 'Quais assistentes funcionam hoje?', a: 'O claude.ai conecta como conector personalizado: cole a URL, clique em Connect e autorize com a sua chave. O ChatGPT conecta pelo modo desenvolvedor da OpenAI, do mesmo jeito. Cursor, Claude Code e Raycast conectam direto com a chave; o Claude Desktop, pela ponte mcp-remote.' },
  { q: 'De onde vem a minha carteira?', a: 'Do Open Finance, a conexão oficial regulada pelo Banco Central. Você conecta corretoras e bancos (XP, Nubank, Itaú, BTG e mais de 100 instituições) e a Aportou importa suas posições automaticamente, sempre somente leitura.' },
  { q: 'Como revogo o acesso?', a: 'Em Configurações, seção MCP: desligue o interruptor, gere uma nova chave (a antiga para de valer) ou desligue escopos individuais, como carteira ou cenários, mantendo o resto. A mudança vale em até um minuto, porque o servidor guarda a validação da chave por sessenta segundos.' },
]

usePageSeo({
  title: `${MARCA.nome} MCP: sua carteira da B3 no Claude e no Cursor`,
  description: `Servidor MCP oficial da ${MARCA.nome}: conecte sua carteira, cotações da B3, teses e notícias ao seu assistente de IA. Chave gratuita, acesso somente leitura.`,
  path: '/mcp',
  breadcrumbs: [
    { name: 'Home', path: '/' },
    { name: `${MARCA.nome} MCP`, path: '/mcp' },
  ],
  structuredData: [
    {
      '@type': 'SoftwareApplication',
      'name': `${MARCA.nome} MCP`,
      'applicationCategory': 'FinanceApplication',
      'operatingSystem': 'Web',
      'description': `Servidor MCP (Model Context Protocol) da ${MARCA.nome}: carteira da B3 via Open Finance, cotações, teses de investimento e notícias para assistentes de IA.`,
      'provider': referenciaOrganizacao(entidade),
    },
    {
      '@type': 'FAQPage',
      'mainEntity': FAQS.map((f) => ({
        '@type': 'Question',
        'name': f.q,
        'acceptedAnswer': { '@type': 'Answer', 'text': f.a },
      })),
    },
  ],
})
</script>

<template>
  <div class="mdoc">
    <!-- O TOPO (repasse 07/12/2026): o azul curto com a trilha, o H1 e o texto
         de sempre, e o passo principal ali mesmo (gerar a chave); o passo a
         passo abre ao lado. "O que é e como ligar" cabe na primeira tela: o
         azul diz o que é, a seção de baixo mostra os três passos. -->
    <LeituraTopo
      rotulo="Aportou MCP"
      :trilha="[{ rotulo: 'Início', to: '/' }, { rotulo: 'Aportou MCP' }]"
      dek="Conecte a Aportou ao Claude, ao Cursor e a outros assistentes compatíveis. Sua IA passa a responder com a sua carteira, cotações da B3, teses e notícias, e a rodar cenários sobre ela. Grátis, somente leitura e revogável a qualquer momento."
    >
      <template #titulo>Sua carteira,<br> dentro da sua IA.</template>
      <div class="mdoc__topo-acoes">
        <NuBotaoSeta :to="ctaTo" variante="creme" tamanho="m" class="mdoc__cta">Gerar minha chave</NuBotaoSeta>
        <button type="button" class="nu-botao nu-botao--m nu-botao--fantasma" @click="conexaoAberta = true">Ver o passo a passo</button>
      </div>
    </LeituraTopo>

    <!-- COMO FUNCIONA (segunda passada, 08/12/2026): o título de seção em cima e
         dois cartões brancos da mesma altura: os passos (NuPassos) com o
         endpoint (NuCodigo) e, ao lado, o filme da conversa no painel creme de
         dentro do cartão. Os pés alinham. -->
    <section class="mdoc__band">
      <div v-revelar class="nu-secao__cabeca">
        <div>
          <p class="nu-secao__rotulo">Como funciona</p>
          <h2 class="nu-secao__titulo mdoc__band-title">Três passos e a sua IA <br>fica do lado de dentro.</h2>
        </div>
      </div>
      <div v-revelar class="mdoc__painel">
        <div class="nu-cartao-b mdoc__passos">
          <NuPassos :passos="PASSOS" :ativo="0" />
          <div class="mdoc__endpoint">
            <NuCodigo rotulo="Endpoint" :linhas="['https://redentia-api.saraivada.com/mcp']" copiar />
            <p class="mdoc__endpoint-note">streamable HTTP · <code class="nu-codigo">Authorization: Bearer rdt_mcp_…</code></p>
          </div>
        </div>
        <div class="nu-cartao-b mdoc__palco-cartao">
          <div class="mdoc__palco nu-painel">
            <McpHeroDemo />
          </div>
        </div>
      </div>
    </section>

    <!-- COMO CONECTAR — o passo a passo virou o wizard (McpConexaoModal, o
         mesmo da /conta): uma pergunta por tela, Claude ou ChatGPT. A seção
         só abre a porta; os prints e as configs por assistente saíram com
         ela (decisão do dono 2026-08-25). O texto de um lado, a porta do
         outro. -->
    <section id="como-conectar" class="mdoc__sec mdoc__sec--band mdoc__sec--porta">
      <div v-revelar class="mdoc__in mdoc__porta nu-cartao-b">
        <div class="mdoc__porta-txt">
          <p class="nu-secao__rotulo">Passo a passo</p>
          <h2 class="mdoc__h2">Como conectar</h2>
          <p class="mdoc__lead">
            Um passo a passo de um minuto, no formato do seu assistente: Claude ou ChatGPT.
            A chave fica em <NuxtLink :to="ctaTo" class="mdoc__link">Configurações → MCP</NuxtLink>.
          </p>
        </div>
        <div class="mdoc__porta-acao">
          <span class="mdoc__porta-ias" aria-hidden="true">
            <span class="mdoc__porta-ia"><img src="/icons/logo-claude.webp" alt="" width="26" height="26" loading="lazy"></span>
            <span class="mdoc__porta-ia"><img src="/icons/logo-chatgpt.webp" alt="" width="26" height="26" loading="lazy"></span>
          </span>
          <NuBotaoSeta variante="carvao" tamanho="m" @click="conexaoAberta = true">Ver o passo a passo</NuBotaoSeta>
        </div>
      </div>
    </section>

    <!-- CORRETORAS — animada (dono 2026-07-18): o filme do seletor Open
         Finance à direita, "Bancos e corretoras suportadas" ao lado -->
    <section class="mdoc__sec">
      <div v-revelar class="mdoc__in">
        <div class="mdoc__cols">
          <div class="mdoc__left">
            <p class="nu-secao__rotulo">Open Finance</p>
            <h2 class="mdoc__h2">Bancos e corretoras<br>suportadas.</h2>
            <p class="mdoc__lead">
              A carteira que a sua IA lê chega na Aportou pelo <strong>Open Finance</strong>, a conexão oficial
              regulada pelo Banco Central. XP, Nubank, Itaú, BTG Pactual, Rico, Clear, Inter, C6, Bradesco,
              Santander, Banco do Brasil, Toro, Avenue, Ágora e mais de 100 outras instituições.
            </p>
            <p class="mdoc__insts-note">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              <span>Sempre somente leitura: você escolhe o que compartilhar e desconecta quando quiser.</span>
            </p>
            <!-- os avatares das instituições, sob o texto, na régua -->
            <div class="mdoc__strip" aria-label="Instituições suportadas">
              <span v-for="s in ['xp', 'nubank', 'itau', 'btg', 'bradesco', 'santander', 'bb', 'inter', 'rico', 'c6']" :key="s" class="mdoc__ava">
                <img :src="`/instituicoes/${s}.svg`" :alt="s" width="30" height="30" loading="lazy">
              </span>
              <span class="mdoc__ava mdoc__ava--more">+100</span>
            </div>
          </div>
          <div class="mdoc__right">
            <McpInstDemo />
          </div>
        </div>
      </div>
    </section>

    <!-- COMPARATIVO: o que muda quando você conecta (perguntas de investidor).
         O cartão de tabela do site (NuTabelaCartao): a coluna da Aportou
         destacada, um ícone de "sim" só; no celular a pergunta fica presa e as
         respostas rolam de lado. -->
    <section class="mdoc__sec mdoc__sec--band">
      <div class="mdoc__in">
        <div v-revelar class="mdoc__cmp-head">
          <p class="nu-secao__rotulo">O que muda quando você conecta</p>
          <h2 class="mdoc__h2 mdoc__h2--center">O app da corretora <em>mostra</em> a carteira.<br>A sua IA com a Aportou <em>entende</em>.</h2>
          <p class="mdoc__lead mdoc__lead--center">
            Compare o que você consegue fazer hoje com o que passa a conseguir depois de colar uma configuração no seu assistente.
          </p>
        </div>
        <NuTabelaCartao v-revelar class="mdoc__cmp-card" rotulo-tabela="Comparativo: o que muda quando você conecta">
          <table class="nu-tabela nu-tabela--presa mdoc__cmp">
            <thead>
              <tr>
                <th class="mdoc__cmp-q" scope="col">Quero…</th>
                <th v-for="c in COMPARE_COLS" :key="c" scope="col">{{ c }}</th>
                <th class="nu-tabela__destaque" scope="col">Aportou MCP</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in COMPARE" :key="row.q">
                <th class="mdoc__cmp-q" scope="row">{{ row.q }}</th>
                <td v-for="(cell, i) in row.cells" :key="i" :class="{ 'nu-tabela__destaque': i === 3 }" :data-rotulo="ROTULOS_CMP[i]">
                  <span v-if="cell === 'yes'" class="mdoc__marca mdoc__marca--sim">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" /></svg>
                    <span class="nu-sr-only">sim</span>
                  </span>
                  <span v-else-if="cell === 'no'" class="mdoc__marca mdoc__marca--nao">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                    <span class="nu-sr-only">não</span>
                  </span>
                  <span v-else class="mdoc__cell-txt">{{ cell === 'partial' ? 'parcial' : 'n/a' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </NuTabelaCartao>
      </div>
    </section>

    <!-- FAQ: a seção de perguntas do site (NuSecaoFaq). O FAQPage já sai do
         usePageSeo desta página: a peça não emite outro (:schema="false"). -->
    <NuSecaoFaq v-revelar rotulo="Dúvidas" titulo="Perguntas frequentes" :itens="FAQS.map((f) => ({ q: f.q, a: f.a }))" :schema="false" regua />

    <McpConexaoModal :open="conexaoAberta" :plain-key="null" @close="conexaoAberta = false" />

    <!-- CHAMADA FINAL: o fecho do site (MercadoFecho), com o único botão azul da página -->
    <MercadoFecho rotulo="Aportou MCP" :primary="{ label: 'Gerar minha chave', to: ctaTo }">
      <template #title>Dois minutos e a sua IA <br class="mdoc__br">fica do lado de dentro.</template>
      <template #subtitle>Gere a chave grátis e conecte a Aportou ao seu assistente hoje.</template>
    </MercadoFecho>
  </div>
</template>

<style scoped>
/* Segunda passada (08/12/2026): as peças da base. Os passos no NuPassos, o
   endpoint no NuCodigo, o comparativo no NuTabelaCartao, o FAQ no NuSecaoFaq,
   o fecho no MercadoFecho. Textos, títulos, ordem e links são os de antes. */
.mdoc { --g: var(--nu-coluna); background: var(--nu-page); }
.mdoc__in { max-width: 1080px; margin: 0 auto; }

/* ——— o topo: o passo principal e o passo a passo ——— */
.mdoc__topo-acoes { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }

/* ——— como funciona: dois cartões brancos da mesma altura ——— */
.mdoc__band { padding: var(--nu-respiro-topo) var(--g) 0; }
.mdoc__painel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; align-items: stretch; }
.mdoc__passos { display: flex; flex-direction: column; padding: clamp(20px, 2.6vw, 32px); }
.mdoc__endpoint { margin-top: auto; padding-top: 24px; }
.mdoc__endpoint-note code { white-space: nowrap; }
.mdoc__endpoint-note { margin: 8px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.mdoc__palco-cartao { display: flex; padding: clamp(12px, 1.6vw, 16px); }
.mdoc__palco { flex: 1; display: flex; align-items: center; justify-content: center; padding: clamp(16px, 2.6vw, 32px); }
@media (min-width: 1100px) {
  .mdoc__painel { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
}

/* ——— seções ——— */
.mdoc__sec { padding: var(--nu-respiro-secao) var(--g) 0; }
.mdoc__h2 { margin: 8px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; }
.mdoc__lead { color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; margin: 8px 0 0; max-width: 720px; text-wrap: pretty; }
.mdoc__lead strong { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.mdoc__link {
  color: var(--nu-blue-text); font-weight: var(--nu-w-medio);
  text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1.5px; text-decoration-color: var(--nu-blue-soft);
  transition: color var(--nu-dur-media) var(--nu-ease-cor), text-decoration-color var(--nu-dur-media) var(--nu-ease-cor);
}
.mdoc__link:hover { color: var(--nu-blue-hover); text-decoration-color: currentColor; }

/* ——— como conectar: o cartão branco, o texto de um lado e a porta do outro ——— */
.mdoc__porta { display: flex; align-items: center; justify-content: space-between; gap: 24px 48px; flex-wrap: wrap; padding: clamp(24px, 3vw, 32px); }
.mdoc__porta-txt { flex: 1 1 480px; min-width: 0; }
.mdoc__porta-acao { display: flex; align-items: center; gap: 16px; flex: none; }
.mdoc__porta-ias { display: flex; }
.mdoc__porta-ia {
  display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%;
  background: var(--nu-white); box-shadow: 0 0 0 3px var(--nu-white), inset 0 0 0 1px var(--nu-painel-fio);
}
.mdoc__porta-ia + .mdoc__porta-ia { margin-left: -10px; }
.mdoc__porta-ia img { width: 24px; height: 24px; object-fit: contain; }

/* ——— corretoras: o texto e os logos à esquerda, o filme na régua da direita ——— */
.mdoc__cols { display: flex; gap: clamp(28px, 5vw, 64px); align-items: center; flex-wrap: wrap; }
.mdoc__left { flex: 1.1 1 440px; min-width: min(300px, 100%); }
.mdoc__right { flex: 1 1 360px; min-width: min(300px, 100%); display: flex; justify-content: flex-end; }
.mdoc__insts-note { display: flex; align-items: flex-start; gap: 9px; margin: 20px 0 0; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.5; max-width: 720px; }
.mdoc__insts-note svg { flex: none; margin-top: 3px; color: var(--nu-blue); }
.mdoc__strip { display: flex; align-items: center; margin-top: 28px; }
.mdoc__ava {
  width: 44px; height: 44px; border-radius: 50%; background: var(--nu-white); flex: none;
  box-shadow: 0 0 0 2.5px var(--nu-page), var(--nu-cartao-sombra);
  display: flex; align-items: center; justify-content: center; overflow: hidden;
  margin-left: -8px;
}
.mdoc__ava:first-child { margin-left: 0; }
.mdoc__ava img { width: 26px; height: 26px; object-fit: contain; }
.mdoc__ava--more { background: var(--nu-ink); color: var(--nu-white); font-size: 12.5px; font-weight: var(--nu-w-medio); }

/* ——— comparativo ——— */
.mdoc__cmp-head { display: flex; flex-direction: column; }
.mdoc__h2 em { color: var(--nu-blue-text); font-style: normal; }
.mdoc__cmp-card { margin-top: var(--nu-respiro-titulo); }
.mdoc__cmp td, .mdoc__cmp thead th:not(.mdoc__cmp-q) { text-align: center; }
.mdoc__cmp .mdoc__cmp-q { min-width: 260px; }
.mdoc__cmp tbody th.mdoc__cmp-q { font-weight: var(--nu-w-medio); line-height: 1.4; }
.mdoc__marca { display: inline-grid; place-items: center; width: 24px; height: 24px; vertical-align: middle; }
.mdoc__marca--sim { color: var(--nu-blue); }
.mdoc__marca--nao { color: var(--nu-botao-contorno); }
.mdoc__cell-txt { color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); }

@media (max-width: 760px) {
  .mdoc__cmp .mdoc__cmp-q { min-width: 200px; max-width: 200px; white-space: normal; }
  .mdoc__cmp tbody th.mdoc__cmp-q { font-size: 14px; }
  .mdoc__cmp td, .mdoc__cmp thead th:not(.mdoc__cmp-q) { min-width: 104px; }
}
/* celular (≤ 640): cada pergunta é um bloco, a pergunta em cima e as quatro
   respostas numa fileira embaixo, com o rótulo de cada uma (data-rotulo) acima da
   marca; "Aportou MCP" segue no azul claro. Nada rola, nenhuma coluna some (o
   cabeçalho fica no HTML, escondido: o rótulo vai em cada célula). */
@media (max-width: 640px) {
  .mdoc__cmp, .mdoc__cmp tbody { display: block; width: 100%; min-width: 0; }
  .mdoc__cmp thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .mdoc__cmp tr { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--nu-cartao-fio); }
  .mdoc__cmp tbody tr:first-child { border-top: 0; }
  .mdoc__cmp tr > * { width: auto; height: auto; border-top: 0; white-space: normal; }
  .mdoc__cmp tbody th.mdoc__cmp-q { grid-column: 1 / -1; min-width: 0; max-width: none; padding: 16px 16px 8px; font-size: 15px; }
  .mdoc__cmp td { display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 4px; min-width: 0; padding: 8px 4px 14px; }
  .mdoc__cmp td::before { content: attr(data-rotulo); color: var(--nu-gray); font-size: 12px; font-weight: var(--nu-w-texto); line-height: 1.25; text-align: center; }
  .mdoc__cmp td.nu-tabela__destaque::before { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); }
}
@media (max-width: 640px) {
  .mdoc__band { padding-top: var(--nu-respiro-topo); }
  .mdoc__porta-acao { gap: 12px; }
  .mdoc__topo-acoes > * { flex: 1 1 100%; }
  .mdoc__topo-acoes :deep(.nbs) { display: flex; width: 100%; }
  /* no celular a quebra feita à mão atrapalha o text-wrap: balance */
  .mdoc__band-title br, :deep(.mdoc__br) { display: none; }
  /* os logos cabem na coluna do celular (11 × 36, sobrepostos) */
  .mdoc__ava { width: 36px; height: 36px; }
  .mdoc__ava img { width: 22px; height: 22px; }
  .mdoc__ava--more { font-size: 11.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .mdoc__link { transition: none; }
}
</style>
