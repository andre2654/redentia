import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
// Redentia Nu — a nova Redentia. SSR-first (as superfícies públicas são o motor
// de aquisição/SEO). Arquitetura herdada dos dois apps anteriores:
//  - proxies em 3 camadas e routeRules de cache (Frontend)
//  - deploy git→Vercel e organização por feature (Atlas)
// Plano mestre: docs/redentia-nu/PLANO-REDENTIA-NU.md (repo raiz).
import { CABECALHOS_JSON_DO_PROXY } from './server/utils/backend-proxy-json.ts'
import { ROTAS_DA_HOME_FORA_DO_ISR, homeNaBordaNoBuild, regraDaHome } from './server/utils/home-na-borda.ts'
import { escoposDoEntry, lerEntryCss } from './scripts/escopos-do-entry.mjs'
import { cssPorEscopoDosArquivos } from './server/utils/css-embutido-podado.ts'

// Auditoria #52: cache dos defineCachedFunction compartilhado entre instâncias (server/cache/
// compartilhado.ts). Desligado por padrão; só no preset da Vercel e com a variável no build.
const CACHE_COMPARTILHADO = process.env.APORTOU_CACHE_COMPARTILHADO === '1' && (process.env.VERCEL === '1' || /^vercel/.test(process.env.NITRO_PRESET ?? ''))
// Auditoria #54: home do visitante na borda, desligada por padrão. Lido UMA vez, no build: as rotas da
// Vercel e o servidor (nitro.replace abaixo) usam o mesmo valor (revisão final, B4).
const HOME_NA_BORDA = homeNaBordaNoBuild()

/** Uma rota de app/pages/dev/ (a página ou o arquivo dela). */
function paginaDeDev(p: { path: string; file?: string }): boolean {
  return p.path === '/dev' || p.path.startsWith('/dev/') || /[\\/]pages[\\/]dev[\\/]/.test(p.file ?? '')
}

// Os mesmos módulos rodam no Nuxt e em scripts/testes executados diretamente
// pelo Node, que resolve imports relativos com a extensão .ts explícita.
// O TypeScript só verifica os projetos, quem gera os bundles é o Nuxt.
const importsDoNode = { compilerOptions: { allowImportingTsExtensions: true } }

export default defineNuxtConfig({
  typescript: {
    tsConfig: importsDoNode,
    // O módulo de catálogos importa os mesmos guias e termos da aplicação.
    nodeTsConfig: {
      compilerOptions: {
        ...importsDoNode.compilerOptions,
        paths: { '~/*': [fileURLToPath(new URL('./app/*', import.meta.url))] },
      },
    },
    sharedTsConfig: importsDoNode,
  },
  compatibilityDate: '2026-07-11',
  devtools: { enabled: false },
  ssr: true,

  css: ['~/assets/css/tokens.css', '~/assets/css/fontes.css', '~/assets/css/base.css'],

  // Embute também o CSS global (tokens, fontes, base). O padrão só embute
  // arquivo .vue; a folha de entrada seguia bloqueando a primeira pintura.
  // Os <link rel="stylesheet"> que sobram não bloqueiam: server/plugins/css-sem-bloquear.ts.
  features: { inlineStyles: true },

  // Auditoria #18: o HTML deixa de carregar um <link rel="prefetch"> para cada
  // import dinâmico (9–39 por página, 37–90 KB br baixados em toda visita). O
  // prefetch dos NuxtLink por visibilidade continua (vem do roteador, não do
  // manifesto), e os chunks preguiçosos de cadastro, quiz, painel e espiar
  // descem na intenção (plugins/intencao.client.ts, #17).
  hooks: {
    'build:manifest': (manifest) => {
      for (const chave of Object.keys(manifest)) manifest[chave]!.prefetch = false
    },
  },

  // ChatPilula é usada pelo layout (ChatBarra) e pelo ChatPainel, que é preguiçoso.
  // Sem chunk próprio, o Rollup a põe dentro do chunk do layout e passa a exportar
  // o layout como namespace: o manifesto perde a chave layouts/default.vue e o
  // HTML só faz prefetch (prioridade mínima) do JS e do CSS do layout, que a
  // hidratação de toda página espera. Com o chunk próprio o layout volta a ter
  // modulepreload. scripts/conferir-manifesto-cliente.mjs falha o build se a chave sumir.
  // O mesmo vale para o useRecado: o layout o usa (recadoNoAr, NuConverse) e a faixa
  // e a janela do recado, preguiçosas, também; dentro do chunk do layout, ele o
  // virava namespace de novo.
  vite: {
    // Auditoria #62: logos de ativo pelo próprio domínio (server/logos/servir.ts), desligado por padrão
    define: { __APORTOU_LOGOS_PELO_DOMINIO__: JSON.stringify(process.env.APORTOU_LOGOS_PELO_DOMINIO === '1') },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('/components/chat/ChatPilula.vue')) return 'chat-pilula'
            if (id.includes('/composables/useRecado.ts')) return 'recado'
            // Revisão da leva 1 (B2): o Rollup põe no chunk manual as dependências
            // sem dono; o runtime do Vue (~105 KB, usado por toda página) ia parar no
            // chunk "recado" e mudava de hash com o useRecado. Ele ganha chunk próprio.
            if (/\/node_modules\/(@vue\/(runtime-core|runtime-dom|reactivity|shared)|vue)\//.test(id)) return 'vue'
          },
        },
      },
    },
  },

  // Hover só onde há mouse (11/11/2026, robustez): no toque, o realce ficava
  // preso depois de tocar (o cartão erguido, a linha acesa, a seta adiantada).
  // Toda regra com :hover vai para dentro de @media (hover: hover), no mesmo
  // lugar da cascata (postcss/hover-com-mouse.mjs, com teste; o mesmo do B2B).
  postcss: {
    plugins: {
      [fileURLToPath(new URL('./postcss/hover-com-mouse.mjs', import.meta.url))]: {},
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      // titleTemplate NÃO pode viver aqui: função em app.head não serializa e
      // o SSR renderiza o title cru sem sufixo de marca (bug desde o PR0,
      // pego no verify do PR10). O template vive em app.vue via useHead.
      link: [
        // Fonte auto-hospedada (app/assets/css/fontes.css). Preload do arquivo
        // único: o H1 da home usa o peso 800 e não pode esperar um CSS de terceiro.
        { rel: 'preload', href: '/fonts/figtree-latin.v1.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
        { rel: 'icon', type: 'image/svg+xml', href: '/icone-bandeirinha.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
      meta: [{ name: 'theme-color', content: '#F9F3EC' }],
    },
  },

  runtimeConfig: {
    // Server-only: URL direta do Laravel pros fetches SSR (evita loopback do
    // Nitro no próprio proxy). Override: NUXT_BACKEND_DIRECT_BASE.
    backendDirectBase: process.env.NUXT_BACKEND_URL ?? 'https://redentia-api.saraivada.com/api',
    // Server-only: chave compartilhada com o Laravel (FRONT_SHARED_KEY lá). Com
    // ela, o rate limit do backend conta cada VISITANTE em vez do IP de saída
    // da Vercel. Vazia = desligada. Ver server/plugins/backend-front-key.ts.
    // Override: NUXT_BACKEND_FRONT_KEY.
    backendFrontKey: '',
    // Server-only: teto total de espera da base do Preço Teto geral no SSR (ms).
    // Depois dele a página sai no estado indisponível, sem cache compartilhado,
    // e o cliente completa. Override: NUXT_PRECO_TETO_ESPERA_MS.
    precoTetoEsperaMs: 1500,
    public: {
      // Browser SEMPRE fala com same-origin (/api/backend, /api/chat) — zero CORS.
      // chatDirectUrl: escape hatch se o proxy Vercel bufferizar SSE (lição do Atlas).
      conferirWhatsapp: true, // NUXT_PUBLIC_CONFERIR_WHATSAPP
      // Teto (ms) da espera da hidratação pelas folhas com regras podadas (NUXT_PUBLIC_CSS_ESPERA_MS).
      cssEsperaMs: 3000,
      fotoWhatsapp: process.env.NUXT_PUBLIC_FOTO_WHATSAPP === 'true',
      chatDirectUrl: process.env.NUXT_PUBLIC_CHAT_DIRECT_URL || '',
      // Origem CANÔNICA do site. É a fonte única de verdade pra canonical, og:url,
      // sitemap, robots e llms-full (ver useSiteOrigin / server/utils/site-origin).
      // Desde a virada de domínio (13/11/2026, docs/aportou/virada-de-dominio.md)
      // é https://aportou.com.br, sem www (o www manda para lá). Tem de bater com o
      // host que responde 200: canonical que aponta para o destino de um redirect
      // o Google resolve, mas gasta crawl e enfraquece o sinal. Este valor só vale
      // em produção com o aportou.com.br no ar (passo 3 da virada).
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://aportou.com.br',
      // Google OAuth Web client ID (público por design — o browser precisa
      // dele pro Google Identity Services emitir o id_token; o secret vive
      // só no Laravel, que valida via tokeninfo + aud). ENV-ONLY, sem
      // fallback hardcoded (lição registrada em conventions.md). Sem a env,
      // o botão Google do /login se esconde sozinho (LoginGoogleButton
      // documenta o que falta pra ligar).
      googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || '',
      // Sign in with Apple (o Services ID da Apple, público como o do Google).
      // O backend confere a assinatura do id_token pela JWKS da Apple e o aud
      // contra APPLE_CLIENT_IDS. O redirect precisa estar cadastrado no
      // Services ID (Apple Developer → Identifiers); sem a env, o botão some.
      appleClientId: process.env.NUXT_PUBLIC_APPLE_CLIENT_ID || '',
      appleRedirectUri: process.env.NUXT_PUBLIC_APPLE_REDIRECT_URI || '',
      // Observabilidade (migrada do Frontend antigo no cutover). Plugins
      // client carregam lazy (requestIdleCallback) pra não competir com o
      // LCP. Pra desligar num env, basta setar a env correspondente vazia.
      gaId: process.env.NUXT_PUBLIC_GA_ID || 'G-F2QGZNWJTM', // Google Analytics 4
      clarityProjectId: process.env.NUXT_PUBLIC_CLARITY_PROJECT_ID || 'wmh9pyc3io', // Microsoft Clarity
      gtmId: process.env.NUXT_PUBLIC_GTM_ID || 'GTM-M9KBJN7Q', // Google Tag Manager
      // LinkedIn Insight Tag. Só carrega depois do consentimento
      // (plugins/linkedin-insight.client.ts). NUXT_PUBLIC_LINKEDIN_PARTNER_ID=
      // vazio desliga. Sem este valor, o plugin não injeta script.
      linkedinPartnerId: process.env.NUXT_PUBLIC_LINKEDIN_PARTNER_ID || '11192545',
      // O formulário da newsletter de sexta na preço teto (useNewsletter). A
      // inscrição e o envio são do Backend (tópico `newsletter` e
      // newsletter:enviar). NUXT_PUBLIC_NEWSLETTER_LIGADA=false esconde.
      newsletterLigada: true,
      // Pré-lançamento (13/11/2026; docs/aportou/virada-de-dominio.md, seção 4.1): a Aportou no ar em aportou.com.br
      // antes da troca, com o redentia.com.br como está. Ligado (NUXT_PUBLIC_PRE_LANCAMENTO=true na Vercel):
      //  - o site sai do índice (X-Robots-Tag noindex em toda resposta e o robots sem o sitemap): os dois domínios
      //    não competem no Google com o mesmo conteúdo;
      //  - o quiz da assinatura não oferece o aceite do WhatsApp: o backend de produção ainda carimba a versão antiga
      //    do texto, e o "sim" ficaria registrado com o texto errado (assinatura.ts, TEXTO_ACEITE_WHATSAPP).
      // Na troca (passo 4), desligar.
      preLancamento: false,
      testeAportou: '', // NUXT_PUBLIC_TESTE_APORTOU: titulo, botao ou carteira
    },
  },

  routeRules: {
    // Cabeçalhos de segurança em toda resposta (auditoria de produção, 12/11/2026). SÓ
    // segurança: cache-control aqui vazaria para todas as rotas (a lição do PR #50).
    // A CSP fica para depois (o GTM e o Clarity pedem uma lista própria).
    '/**': {
      headers: {
        'x-frame-options': 'SAMEORIGIN',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(), microphone=(), geolocation=()',
        'strict-transport-security': 'max-age=31536000',
      },
    },
    // Proxies server-to-server (prod/Vercel).
    // O proxyRequest do h3 descarta o Accept do cliente. Estes headers vão
    // nas opções do proxy (vencem o mapa filtrado) e fazem o Laravel responder
    // JSON: 422 na validação, 401 sem login. X-Forwarded-For e a chave do
    // backend continuam no plugin backend-front-key.
    '/api/backend/**': {
      proxy: {
        to: `${process.env.NUXT_BACKEND_URL ?? 'https://redentia-api.saraivada.com/api'}/**`,
        headers: { ...CABECALHOS_JSON_DO_PROXY },
      },
    },
    '/api/chat/**': {
      proxy: `${process.env.NUXT_CHAT_SERVICE_URL ?? 'https://redentia-api.saraivada.com/chat'}/**`,
    },
    // Cache por rota. Regra dura (lição do Frontend): rota com variante
    // logada/deslogada = private/no-store — CDN não varia por cookie.
    // Aqui ficam SÓ as rotas que são private/no-store pra todo mundo. As
    // públicas (`public, s-maxage=…`) saíram daqui no hotfix de 29/09/2026: o
    // valor delas depende do cookie de sessão (anônimo → público; logado →
    // private, no-store) e é decidido por request em
    // server/middleware/cache-sessao.ts. Não devolva cache-control público pro
    // routeRules: o preset vercel o transforma em rota estática da borda, que
    // não olha cookie e pode vencer o header da função.
    // Fontes com nome versionado (figtree-latin.v1.woff2 …; auditoria #57): o
    // arquivo de um nome nunca muda, então fica um ano no navegador sem
    // revalidar. Trocar a fonte = nome novo (.v2) em fontes.css e no preload.
    '/fonts/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    // Home do visitante na borda (auditoria #54): desligada por padrão; com
    // APORTOU_HOME_NA_BORDA=1 no build, ISR de 10 min para o anônimo e as rotas
    // `has: cookie` (nitro.vercel.config) para quem tem sessão. server/utils/home-na-borda.ts.
    '/': regraDaHome(HOME_NA_BORDA),
    '/busca': { headers: { 'cache-control': 'private, no-store' } },
    // a Conversa em tela cheia é de quem entrou (sessões do chat, ?sessao=<id>)
    '/conversa': { headers: { 'cache-control': 'private, no-store' } },
    // /login redireciona SSR-side quem já tem cookie de sessão e lê
    // ?redirect/?email — cachear seria servir o redirect de um user pro outro.
    '/login': { headers: { 'cache-control': 'private, no-store' } },
    // Cron do IndexNow (vercel.json). Sem no-store a borda pode guardar o JSON
    // e a função não roda no dia seguinte.
    '/api/cron/indexnow': { headers: { 'cache-control': 'private, no-store' } },
    // Barra no fim: /caminho/ cai no middleware sem-barra
    // (server/utils/sem-barra.ts), que manda para o MESMO destino da regra
    // daqui, num salto. Regra nova tem de entrar lá — tests/sem-barra.test.ts cobra.
    // Home única (dono, 2026-07-13): a home é `/` pros dois casos (anônimo e
    // logado — só variam SEÇÕES), e a carteira segue página separada e
    // privada — NÃO redireciona. O /mercado ia para a raiz, que não mostra o
    // texto do dia; desde 23/12/2026 vai para a página que mostra (regra EXATA).
    '/mercado': { redirect: { to: '/hoje', statusCode: 301 } },
    // Raio-X aposentado no Nu (existia no Frontend antigo): 301 pra home,
    // preserva o link equity e evita 404 das URLs indexadas. Regra exata +
    // curinga pra qualquer sub-path/variante que o Google tenha pego.
    '/raio-x': { redirect: { to: '/', statusCode: 301 } },
    '/raio-x/**': { redirect: { to: '/', statusCode: 301 } },
    '/carteira': { headers: { 'cache-control': 'private, no-store' } },
    // /assinar (plano único, 31/10/2026): o SSR lê a assinatura de quem está
    // logado (assinante vai para a /carteira) → varia por cookie.
    '/assinar': { headers: { 'cache-control': 'private, no-store' } },
    // /simulacao: pessoal e atrás de login (guard inline na página). O
    // resultado é da carteira de quem pediu — não pode encostar em cache
    // compartilhado de CDN.
    '/simulacao': { headers: { 'cache-control': 'private, no-store' } },
    // Configurações: pessoal e atrás de login → private/no-store (a página já é
    // noindex). Página única com seções ancoradas (sem sub-rotas).
    '/conta': { headers: { 'cache-control': 'private, no-store' } },
    // A tela que confirma a exclusão da conta: o servidor olha a sessão para decidir se ela vale.
    '/conta-excluida': { headers: { 'cache-control': 'private, no-store' } },
    // Os avisos (a tela do "Escolher avisos" do WhatsApp): pessoal, noindex,
    // e o link assinado vem no fragmento, que nunca chega ao servidor.
    '/verificar-whatsapp': { headers: { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } },
    '/checkout-whatsapp': { headers: { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } },
    '/avisos': { headers: { 'cache-control': 'private, no-store' } },
    // O link de conexão do WhatsApp (08/12/2026): o token está no endereço. Fora de cache e sem Referer
    // (nenhum link que a pessoa abrir daqui leva o token junto). A página lê o link só no cliente.
    '/conectar/**': { headers: { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer' } },
    // /noticias, /asset/**, /tesouro(/**), /dividendos/**, /guias(/**),
    // /glossario(/**), /tese/**, /teses, /calculadoras e /mcp: cache público
    // por request em server/middleware/cache-sessao.ts.
    // O produto de escritório (a landing, o painel, os convites, as páginas do
    // cliente final e a de campanha) saiu deste front em 12/11/2026. Os endereços
    // antigos levam a redentia.com.br pelo middleware b2b-para-redentia, com o
    // mapa em server/utils/destino-b2b.ts: nenhuma regra deles fica aqui (o
    // routeRules roda antes do middleware e faria dois saltos).
    // PR10: hub mudou de /calculadora pro /calculadoras (301 preserva o link
    // equity do hub antigo); as calculadoras individuais MANTÊM o path antigo
    // /calculadora/<slug> — conteúdo estático + interação client-side, cache longo.
    '/calculadora': { redirect: { to: '/calculadoras', statusCode: 301 } },
    // '/calculadora/**': cache público por request (server/middleware/cache-sessao.ts).
    // Rankings (kit PLANO-RANKINGS.md): hub novo /rankings + detalhe nos
    // slugs ANTIGOS /ranking/<slug> (equity de SEO). O 301 do hub antigo é
    // EXATO ('/ranking' não casa '/ranking/**' no Nitro — mesma lição do
    // '/calculadora' acima). Backend cacheia 15 min → s-maxage=900 na borda.
    '/ranking': { redirect: { to: '/rankings', statusCode: 301 } },
    // '/ranking/**' e '/rankings': cache público por request (server/middleware/cache-sessao.ts).
    // Rotas antigas por classe morrem (stub [classe].vue deletado): as 3 de
    // equity viram filtro do hub; renda-fixa vira o detalhe do tesouro.
    '/rankings/acoes': { redirect: { to: '/rankings?classe=acoes', statusCode: 301 } },
    // /rankings/fiis é a página dos rankings só de FIIs (200). O filtro
    // /rankings?classe=fiis continua no hub, com canonical /rankings.
    '/rankings/bdrs': { redirect: { to: '/rankings?classe=bdrs', statusCode: 301 } },
    '/rankings/renda-fixa': { redirect: { to: '/ranking/tesouro-direto', statusCode: 301 } },
    // Setores (SEO programático /setor): hub /setor + detalhe /setor/{ptSlug}.
    // Audit: os slugs ingleses do /setor antigo não tinham tráfego relevante →
    // sem 301. Backend (GET /sectors) cacheia igual aos rankings → s-maxage=900.
    // '/setor', '/setor/**', '/institucional/**' e '/metodologia': cache
    // público por request (server/middleware/cache-sessao.ts).

    // ——— Migração redentia.com.br → Nu (PR-A do PLANO-REFINO-POS-ATLAS) ———
    // 301s dos paths da Redentia antiga; cobrem 100% do top-30 orgânico real.
    // Só produzem efeito pleno quando o domínio apontar pro Nu, mas ficam
    // prontos desde já (e valem pra quem chegar por link antigo no vercel.app).
    // /asset/{ticker} voltou a ser a URL canônica (equity de SEO da antiga).
    // /acao/{ticker} e /crypto/{moeda} 301am para /asset/{MAIÚSCULO} num salto
    // só (server/middleware/atalho-canonico.ts). No routeRules o curinga
    // preservava a caixa e a página de ativo fazia um segundo 301.
    '/help': { redirect: { to: '/busca', statusCode: 301 } },
    '/search': { redirect: { to: '/busca', statusCode: 301 } },
    '/auth/**': { redirect: { to: '/login', statusCode: 301 } },
    // Da conferência da virada (14/11/2026): o hub /preco-teto dava 404.
    // O destino é a calculadora, já num salto só. O primeiro salto de
    // www.redentia.com.br é o app do B2B, fora deste repo.
    '/preco-teto': { redirect: { to: '/calculadora/preco-teto', statusCode: 301 } },
    // /dividendos/{ticker}: página própria em construção (frente paralela) —
    // o wildcard de redirect saiu; ficam só os EXATOS: o hub /dividendos e o
    // /dividendos/calendario (calendário ainda não existe) vão pro ranking
    // de DY, destino topicamente honesto.
    '/dividendos/calendario': { redirect: { to: '/ranking/maiores-dividend-yield', statusCode: 301 } },
    '/dividendos': { redirect: { to: '/ranking/maiores-dividend-yield', statusCode: 301 } },
    // Guia antigo com slug diferente → guia real Nu (301 preserva o equity).
    // /guias/calculadora-de-dividendos e /guias/acoes-fiis-dividendos-todo-mes
    // deixaram de ser 301 provisórios: viraram páginas reais de guia (KIT).
    '/guias/open-finance-carteira-espalhada': { redirect: { to: '/guias/open-finance', statusCode: 301 } },
    // Hubs de categoria da antiga → filtros do hub de rankings.
    '/acoes': { redirect: { to: '/rankings?classe=acoes', statusCode: 301 } },
    // /fiis é o hub educativo (200), canonical dele mesmo. /rankings?classe=fiis
    // continua o filtro do hub de rankings, sem 301, para não formar loop com a barra.
    '/etfs': { redirect: { to: '/rankings', statusCode: 301 } },
    '/small-caps': { redirect: { to: '/rankings/small-caps', statusCode: 301 } },
    // As duas grafias da busca. A canônica é a com hífen, para não duplicar.
    '/acoes-que-pagam-dividendos/mensais': { redirect: { to: '/acoes-que-pagam-dividendos-mensais', statusCode: 301 } },
    // A tabela deste estudo fica na página: o endereço antigo do arquivo leva a ela.
    '/estudos/imposto-sobre-dividendos-2026.csv': { redirect: { to: '/estudos/imposto-sobre-dividendos-2026', statusCode: 301 } },
    // /tesouro e /tesouro/[slug]: páginas reais em construção (frente
    // paralela) — os redirects provisórios pro ranking saíram; as regras de
    // cache vivem no bloco de cache acima.
    //
    // Slugs FANTASMAS do StatusInvest, apagados do tesouro_direto_si em
    // 18/09/2026 quando o snapshot passou pro CSV do Tesouro Transparente, e
    // desde então 404 com URL já indexada (~140 impressões em 90 dias). Os 8
    // Renda+ são os MESMOS títulos do CSV com o ano +3 (o SI rotulava errado;
    // maturity_date idêntica, 2049-12-15…2084-12-15). O NTN-B 2028 nunca foi
    // ofertado no Tesouro Direto: vai pro degrau mais próximo da escada (2030).
    // O tesouro-reserva-2036 NÃO entra aqui: é título real (lançado em
    // 11/05/2026) e voltou pelo CSV de vendas no fundamentals-scraper.
    '/tesouro/tesouro-renda-aposentadoria-extra-2033': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2030', statusCode: 301 } },
    '/tesouro/tesouro-renda-aposentadoria-extra-2038': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2035', statusCode: 301 } },
    '/tesouro/tesouro-renda-aposentadoria-extra-2043': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2040', statusCode: 301 } },
    '/tesouro/tesouro-renda-aposentadoria-extra-2048': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2045', statusCode: 301 } },
    '/tesouro/tesouro-renda-aposentadoria-extra-2053': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2050', statusCode: 301 } },
    '/tesouro/tesouro-renda-aposentadoria-extra-2058': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2055', statusCode: 301 } },
    '/tesouro/tesouro-renda-aposentadoria-extra-2063': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2060', statusCode: 301 } },
    '/tesouro/tesouro-renda-aposentadoria-extra-2068': { redirect: { to: '/tesouro/tesouro-renda-aposentadoria-extra-2065', statusCode: 301 } },
    '/tesouro/tesouro-ipca-com-juros-semestrais-2028': { redirect: { to: '/tesouro/tesouro-ipca-com-juros-semestrais-2030', statusCode: 301 } },
    // direto pra página do dia, sem passar pelo /mercado (evita corrente de 301)
    '/mercado-completo': { redirect: { to: '/hoje', statusCode: 301 } },
    // /legal/* → /institucional/* (mesmos 3 slugs; a antiga tinha ~471
    // 404s de /legal/* reportados no Search Console — não herdar isso).
    '/legal/terms': { redirect: { to: '/institucional/terms', statusCode: 301 } },
    '/legal/privacy': { redirect: { to: '/institucional/privacy', statusCode: 301 } },
    '/legal/cookies': { redirect: { to: '/institucional/cookies', statusCode: 301 } },
    // Atalhos que o Google e os links antigos pedem na raiz. As páginas
    // moram em /institucional/*. O texto jurídico não muda: só o 301.
    '/privacidade': { redirect: { to: '/institucional/privacy', statusCode: 301 } },
    '/termos': { redirect: { to: '/institucional/terms', statusCode: 301 } },
    '/sobre': { redirect: { to: '/institucional/about', statusCode: 301 } },

    // ——— Cutover Redentia antiga → Nu, 2ª leva (Search Console 03/08/2026) ———
    // O levantamento do PR-A cobriu o top-30 orgânico da ANTIGA e passou batido
    // pelos guias. Estes 9 paths estavam 404 ao vivo somando 11.314 impressões
    // no trimestre. Não é alavanca (renderam 39 cliques), é higiene: 404 herdado
    // é sinal de site abandonado, e o Search Console contava 751 deles.
    '/guias/melhores-fiis-para-investir-em-2026': { redirect: { to: '/guias/melhores-fiis-2026', statusCode: 301 } },
    '/guias/petr4-vs-vale3-vs-itub4': { redirect: { to: '/guias/como-analisar-uma-acao', statusCode: 301 } },
    '/guias/redent-score-0-100-explicado': { redirect: { to: '/metodologia', statusCode: 301 } },
    // Análise de UM papel → a página desse papel. Em 03/08 o destino foi o guia
    // de método porque /asset era página de cotação; hoje /asset/PETR4 tem tese,
    // riscos, pares, histórico e FAQ. As consultas da URL velha são todas de
    // PETR4 ("petr4 análise fundamentalista 2026", "petr4 vale a pena"), e o guia
    // de método não herdou o sinal: a URL fazia 120 a 330 impressões por semana,
    // caiu a 3 na semana de 24/08, e o guia ganhou 51 em sete semanas. Soft 404.
    '/guias/analise-petr4-vale-a-pena-investir': { redirect: { to: '/asset/PETR4', statusCode: 301 } },
    // Proteção da carteira na crise (estrutura, correlação, liquidez) é assunto do
    // guia de carteira. A home não é destino: 301 pra raiz o Google lê como soft 404.
    '/guias/raio-x-da-carteira-em-crise': { redirect: { to: '/guias/como-montar-carteira-de-investimentos', statusCode: 301 } },
    // /api-portal tinha o 2º melhor CTR do site (7,83%) e é docs de integração:
    // vai pro /mcp, que é a superfície equivalente no Nu E é indexável.
    // /whitelabel e /pricing iam para a landing do produto de escritório; desde
    // 12/11/2026 vão direto para redentia.com.br (301), pelo middleware
    // b2b-para-redentia, sem passar por ela.
    '/api-portal': { redirect: { to: '/mcp', statusCode: 301 } },
    '/api-portal/**': { redirect: { to: '/mcp', statusCode: 301 } },
    '/download': { redirect: { to: '/', statusCode: 301 } },
    // Achado do cruzamento de Páginas.csv: 3 URLs de /embed/ ainda rankeiam em
    // posição 3,8 a 4,1 (77 impressões) e todas dão 404. O Nu não tem embed.
    '/embed/**': { redirect: { to: '/calculadoras', statusCode: 301 } },

    // ——— Cutover Redentia antiga → Nu, 3ª leva (Search Console 23/09/2026) ———
    // Guias da antiga que o Google ainda exibia e que respondiam 404 com noindex.
    // Critério: só vira 301 a URL cujo destino responde à MESMA pergunta, e a
    // home nunca é destino. Sem equivalente no Nu, seguem 404 de propósito:
    // widgets-financeiros-para-site (o Nu não tem embed), seus-agentes (não há
    // agente autônomo), alertas-watchlist (não há página de watchlist nem de
    // alerta), hora-certa-de-vender-acoes (nenhum guia trata de venda) e
    // como-baixar-cei (nenhum guia trata do CEI).
    '/guias/como-investir-em-acoes-para-iniciantes': { redirect: { to: '/guias/como-investir-em-acoes', statusCode: 301 } },
    '/guias/como-declarar-acoes-imposto-renda': { redirect: { to: '/guias/como-declarar-investimentos-no-ir', statusCode: 301 } },
    // Poupança x IPCA+ e a tese de ganho com marcação a mercado no IPCA+ longo:
    // o guia do Tesouro explica o IPCA+, a marcação e a comparação com a poupança.
    '/guias/poupanca-vs-tesouro-ipca-mais-2026': { redirect: { to: '/guias/tesouro-direto-para-iniciantes', statusCode: 301 } },
    '/guias/como-ganhar-40-60-renda-fixa-2026': { redirect: { to: '/guias/tesouro-direto-para-iniciantes', statusCode: 301 } },
    // Páginas de recurso da antiga → o recurso equivalente no Nu.
    '/guias/calculadoras': { redirect: { to: '/calculadoras', statusCode: 301 } },
    '/guias/tesouro-redentia': { redirect: { to: '/tesouro', statusCode: 301 } },
    // Comparar ativos, no Nu, é o simulador: vários papéis na mesma simulação,
    // com rentabilidade por ativo.
    '/guias/comparador-ativos': { redirect: { to: '/calculadora/acoes', statusCode: 301 } },
    // O assistente de IA da antiga (Redent.IA) é a Redentia AI, que mora na
    // /busca (mesmo destino do /help). A /busca é noindex: o 301 atende quem
    // chega pelo link, não carrega ranking.
    '/guias/pergunte-redentia': { redirect: { to: '/busca', statusCode: 301 } },
    // Calendário de proventos (data com e pagamento) → o guia das datas do
    // provento. Não '/dividendos': ele mesmo é 301, e o destino viraria corrente.
    '/guias/dividendos': { redirect: { to: '/guias/data-com-e-data-ex', statusCode: 301 } },
    // Os riscos que o Raio-X apontava (concentração, correlação, país) estão na
    // seção "Diversificação de verdade" do guia de carteira.
    '/guias/raio-x-carteira': { redirect: { to: '/guias/como-montar-carteira-de-investimentos', statusCode: 301 } },
    // Sitemaps: a primeira leitura depois que o cache da borda vence não pode
    // esperar getSiteSections() — a fila de ~900 históricos passa de um minuto
    // e os outros arquivos esperam a mesma fila. ISR serve a última resposta
    // e regenera fora da requisição. O handler (sitemap-resposta.ts) devolve
    // a mesma cópia na hora, com teto se não houver nenhuma. Índice e todos
    // os urlsets.
    '/sitemap.xml': { isr: 3600 },
    '/sitemaps/paginas.xml': { isr: 3600 },
    '/sitemaps/calculadoras.xml': { isr: 3600 },
    '/sitemaps/rankings.xml': { isr: 3600 },
    '/sitemaps/setores.xml': { isr: 3600 },
    '/sitemaps/glossario.xml': { isr: 3600 },
    '/sitemaps/teses.xml': { isr: 3600 },
    '/sitemaps/tesouro.xml': { isr: 3600 },
    '/sitemaps/dividendos.xml': { isr: 3600 },
    '/sitemaps/imposto-de-renda.xml': { isr: 3600 },
    '/sitemaps/quanto-rende.xml': { isr: 3600 },
    '/sitemaps/preco-teto.xml': { isr: 3600 },
    '/sitemaps/ativos.xml': { isr: 3600 },
  },

  nitro: {
    // #54 e #62: o servidor lê do build, nunca do ambiente da função (server/utils/variaveis-do-build.ts)
    replace: {
      __APORTOU_HOME_NA_BORDA__: JSON.stringify(HOME_NA_BORDA),
      __APORTOU_LOGOS_PELO_DOMINIO__: JSON.stringify(process.env.APORTOU_LOGOS_PELO_DOMINIO === '1'),
    },
    ...(CACHE_COMPARTILHADO ? { storage: { cache: { driver: fileURLToPath(new URL('./server/cache/compartilhado.ts', import.meta.url)) } } } : {}),
    typescript: { tsConfig: importsDoNode },
    // Auditoria 17/12 (#N2): escopos [data-v-…] dos componentes cujo CSS vive no
    // entry.css. O módulo virtual '#escopos-do-entry' é registrado no módulo
    // inline abaixo (modules), lendo o buildDir real do build (revisão R-M1).
    // useEvent() fora de handler: o server/plugins/backend-front-key.ts lê o
    // request em curso de dentro do $fetch do SSR pra carimbar o IP do visitante.
    experimental: { asyncContext: true },
    // A Plus Jakarta Sans do PNG entra na função. O CSS do site continua
    // servindo o mesmo arquivo em /fonts; aqui ele também vai no bundle,
    // porque a função da Vercel não enxerga public/.
    serverAssets: [{
      baseName: 'fonts',
      dir: fileURLToPath(new URL('./public/fonts', import.meta.url)),
    }],
    externals: {
      // O .wasm não pode ser empacotado pelo rollup. O trace coloca o
      // pacote dentro da função, e a rota lê index_bg.wasm pelo resolve.
      external: ['@resvg/resvg-wasm'],
      traceInclude: [
        require.resolve('@resvg/resvg-wasm'),
        require.resolve('@resvg/resvg-wasm/index_bg.wasm'),
      ],
      // O dev do Nitro reescreve o import de scripts/indexnow.mjs para um
      // caminho acima da raiz do disco. Inline mantém o cron no bundle.
      inline: [fileURLToPath(new URL('./scripts/indexnow.mjs', import.meta.url))],
    },
    // A renovação em segundo plano do sitemap de quanto rende ainda lê o
    // histórico de cada pagador, espaçado para ficar abaixo do limite do
    // backend (~600/min). ~900 leituras a 7 por segundo cabem em 180s. A
    // requisição em si não espera essa fila: devolve a última cópia boa.
    vercel: {
      functions: { maxDuration: 180 },
      ...(HOME_NA_BORDA ? { config: { routes: ROTAS_DA_HOME_FORA_DO_ISR } } : {}),
    },
    // Dev: browser fetches de /api/* vão pro VPS por default (dev funciona sem
    // backend local). Override: NUXT_BACKEND_URL / NUXT_CHAT_SERVICE_URL.
    devProxy: {
      '/api/backend': {
        target: process.env.NUXT_BACKEND_URL ?? 'https://redentia-api.saraivada.com/api',
        changeOrigin: true,
        headers: { ...CABECALHOS_JSON_DO_PROXY },
      },
      '/api/chat': {
        target: process.env.NUXT_CHAT_SERVICE_URL ?? 'https://redentia-api.saraivada.com/chat',
        changeOrigin: true,
        ws: true,
      },
    },
  },

  components: [{ path: '~/components', pathPrefix: false }],
  imports: { dirs: ['services'] },

  // As páginas de pages/dev/ (o /dev/losango) só existem no `nuxi dev`: fora
  // dele a rota sai da lista antes de virar o routes.mjs, então nem a página
  // nem o chunk dela entram no build. O middleware de 404 de cada página fica
  // como segunda trava.
  modules: [
    // Revisão da leva 1 (R-M1): os escopos protegidos da poda do CSS embutido
    // saem do entry.css do build que está rodando (nuxt.options.buildDir, que no
    // Nuxt 4 pode ser node_modules/.cache/nuxt/.nuxt), com qualquer preset
    // (node-server ou vercel). Exatamente um entry.css, sem unir pastas. No dev,
    // null: a poda fica desligada. Depois do build, um resumo para a conferência.
    (_opcoes, nuxt) => {
      const clienteDir = () => join(nuxt.options.buildDir, 'dist/client/_nuxt')
      nuxt.hook('nitro:config', (cfg) => {
        cfg.virtual ||= {}
        cfg.virtual['#escopos-do-entry'] = () => nuxt.options.dev
          ? 'export default null'
          : `export default ${JSON.stringify(escoposDoEntry(lerEntryCss(clienteDir())))}`
        // Revisão R-M3: escopo → arquivos .css, para a hidratação esperar só as folhas podadas.
        cfg.virtual['#css-por-escopo'] = () => {
          if (nuxt.options.dev) return 'export default null'
          const dir = clienteDir()
          const arquivos = Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.css')).map(f => [f, readFileSync(join(dir, f), 'utf8')]))
          return `export default ${JSON.stringify(cssPorEscopoDosArquivos(arquivos))}`
        }
      })
      if (nuxt.options.dev) return
      nuxt.hook('nitro:init', (nitro) => {
        nitro.hooks.hook('compiled', () => {
          const resumo = {
            buildDir: nuxt.options.buildDir,
            publicDir: nitro.options.output.publicDir,
            serverDir: nitro.options.output.serverDir,
            preset: nitro.options.preset,
            escopos: escoposDoEntry(lerEntryCss(clienteDir())),
          }
          mkdirSync(join(nuxt.options.rootDir, 'node_modules/.cache'), { recursive: true })
          writeFileSync(join(nuxt.options.rootDir, 'node_modules/.cache/aportou-build.json'), JSON.stringify(resumo, null, 1))
        })
      })
    },
    (_opcoes, nuxt) => {
      if (nuxt.options.dev) return
      nuxt.hook('pages:extend', (paginas) => {
        for (let i = paginas.length - 1; i >= 0; i--) {
          if (paginaDeDev(paginas[i]!)) paginas.splice(i, 1)
        }
      })
    },
  ],
})
