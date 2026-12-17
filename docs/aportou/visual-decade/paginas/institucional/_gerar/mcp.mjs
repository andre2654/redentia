// Aportou MCP: a sua carteira dentro da sua IA. Abre na noite da conversa (o mesmo azul-escuro da
// carteira), com a bandeira de faixas em branco e uma conversa de verdade acontecendo: a pergunta é
// digitada, a IA chama a Aportou e a resposta chega. Depois: os três passos com o endereço para copiar,
// o passo a passo (o mesmo assistente do site, Claude ou ChatGPT), os bancos em órbita em volta da
// Aportou, o comparativo, as perguntas e o fecho. Textos, ordem dos títulos e dados: os da página.
import { pagina, ler, cabeca, esc, miolo, vueHtml } from './fonte.mjs'
import { menu, fecho, rodapeScripts, BANDEIRA } from './comum.mjs'
import { createRequire } from 'node:module'
const esbuild = createRequire('/Users/saraiva/Documents/GitHub/Redentia/Frontend/package.json')('esbuild')
const limpa = (h) => h.replace(/\s+/g, ' ').trim()

// o assistente de conexão (McpConexaoModal), sem chave nova: o passo da chave leva à /conta
function assistente() {
  const src = ler('app/components/mcp/McpConexaoModal.vue')
  const js = esbuild.transformSync(src.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1], { loader: 'ts', charset: 'utf8' }).code
  const pega = (nome) => new Function('MARCA', `${js.match(new RegExp(`const ${nome} = [\\s\\S]*?;\\n`))[0]}\nreturn ${nome}`)({ nome: 'Aportou' })
  const ctx = { FRASE_DO_TESTE: pega('FRASE_DO_TESTE'), ENDPOINT: pega('ENDPOINT'), TITULOS: pega('TITULOS'), nomeConector: 'Aportou', TOTAL: 5 }
  const tpl = src.match(/<template>([\s\S]*)<\/template>/)[1]
  const corpo = (abre) => miolo(tpl, abre)
    .replace(/<template v-if="temChave">[\s\S]*?<\/template>/, '')
    .replace(/<div v-else class="rbcx__aviso" role="status">/, '<div class="rbcx__aviso" role="status">')
    .replace(/<p v-if="assistente === 'claude'" class="rbcx__dek">/, '<p class="rbcx__dek" data-para="claude">')
    .replace(/<p v-else class="rbcx__dek">/, '<p class="rbcx__dek" data-para="chatgpt">')
    .replace(/<button type="button" class="rbcx__copy" @click="copiar\('\w+', ([\w.]+)\)">[^<]*<\/button>/g, (_, e) => `<button type="button" class="rbcx__copy" data-copia="${esc(new Function(...Object.keys(ctx), `return ${e}`)(...Object.values(ctx)))}">Copiar</button>`)
    .replace(/\{\{ assistente \? NOME\[assistente\] : 'assistente' \}\}/, '<span data-nome>assistente</span>')
    .replace(/<NuxtLink to="\/conta" class="rbcx__aviso-btn" @click="emit\('close'\)">([^<]*)<\/NuxtLink>/, '<a href="/conta" class="rbcx__aviso-btn">$1</a>')
    .replace(/ data-clarity-mask="true"/g, '').replace(/<button type="button" class="rbcx__opcao" @click="escolher\('(\w+)'\)">/g, '<button type="button" class="rbcx__opcao" data-escolhe="$1">')
    .replace(/<!--[\s\S]*?-->/g, '')
  const telas = { escolha: corpo(`<div v-if="telaId === 'escolha'" class="rbcx__body">`) }
  for (const t of ['prep-claude', 'prep-chatgpt', 'url', 'chave']) telas[t] = corpo(`<div v-else-if="telaId === '${t}'" class="rbcx__body">`)
  telas.fim = corpo('<div v-else class="rbcx__body">')
  for (const k in telas) telas[k] = vueHtml(telas[k], ctx)
  const titulos = { escolha: 'Onde você pergunta?', ...ctx.TITULOS }
  return { telas, titulos }
}

const CSS = `
/* ——— 1. a abertura: a noite da conversa, a bandeira em branco, a conversa acontecendo ——— */
.ad-mtopo { padding: 8px; }
.ad-mtopo .ad-quadro { min-height: max(640px, calc(100svh - 16px)); display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: clamp(24px, 4vw, 64px); padding: clamp(96px, 13vh, 130px) clamp(20px, 4vw, 64px) clamp(40px, 7vh, 72px); }
.ad-mtopo-txt { position: relative; z-index: 1; }
.ad-mtopo .ad-trilha { display: flex; align-items: center; gap: 10px; color: rgba(255,255,255,.72); }
.ad-mtopo .ad-trilha a { display: inline-flex; align-items: center; min-height: 32px; transition: color .25s; }
@media (hover: hover) and (pointer: fine) { .ad-mtopo .ad-trilha a:hover { color: #fff; } }
.ad .ad-mtopo h1 { margin-top: 18px; font-size: clamp(44px, 5.6vw, 92px); line-height: .98; text-wrap: balance; }
.ad .ad-mtopo-dek { margin-top: 22px; max-width: 46ch; font-size: clamp(16px, 1.2vw, 18px); line-height: 1.55; color: rgba(255,255,255,.84); }
.ad-mtopo-bts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 28px; }
.ad-mtopo .ad-ilus { left: auto; right: 14px; }

/* a janela da conversa */
.ad-janela { position: relative; z-index: 1; justify-self: end; width: min(500px, 100%); border-radius: 14px; background: #fff; color: var(--tinta); box-shadow: 0 0 0 1px rgba(255,255,255,.12), 0 0 0 9px rgba(255,255,255,.08), 0 60px 110px -40px rgba(0,0,0,.8); overflow: hidden; }
.ad-jan-topo { display: flex; align-items: center; gap: 10px; height: 52px; padding: 0 16px; border-bottom: 1px solid var(--fio); font-size: 14px; font-weight: 500; }
.ad-jan-topo img { width: 22px; height: 22px; border-radius: 6px; }
.ad-jan-topo .ad-mono { margin-left: auto; color: var(--cinza); }
.ad-jan-corpo { display: flex; flex-direction: column; justify-content: flex-end; gap: 12px; height: clamp(250px, 34vh, 320px); padding: 18px 18px 8px; background: #faf9f6; }
.ad .ad-jan-eu { align-self: flex-end; max-width: 82%; padding: 10px 14px; border-radius: 16px 16px 4px 16px; background: var(--tinta); color: #fff; font-size: 15px; line-height: 1.4; }
.ad-jan-ferr { align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; height: 30px; padding: 0 12px 0 8px; border-radius: 6px; background: #fff; box-shadow: inset 0 0 0 1px var(--fio); color: var(--cinza); }
.ad-jan-ferr .ad-emb { width: 18px; height: 18px; border-radius: 5px; display: grid; place-items: center; background: linear-gradient(160deg, #4a82f8, #1d4ed8); }
.ad-jan-ferr .ad-emb svg { width: 60%; fill: #fff; margin: 4% 0 0 8%; }
.ad-jan-ferr.ad-chamando { animation: ad-pulsa 1s ease-in-out infinite; }
@keyframes ad-pulsa { 50% { box-shadow: inset 0 0 0 1px rgba(37,99,235,.5), 0 0 0 5px rgba(37,99,235,.1); } }
.ad-jan-ferr i { font-style: normal; color: var(--azul); }
.ad .ad-jan-ela { font-size: 15.5px; line-height: 1.55; color: var(--texto); }
.ad-jan-ela b { font-weight: 500; color: var(--tinta); white-space: nowrap; }
.ad-jan-ela span { display: block; opacity: 0; transition: opacity .5s; } .ad-jan-ela span + span { margin-top: 6px; } .ad-jan-ela span.ad-on { opacity: 1; }
.ad-jan [data-passo] { display: none; } .ad-jan [data-passo].ad-on { display: block; } .ad-jan .ad-jan-ferr.ad-on { display: inline-flex; }
.ad-jan-pe { display: flex; align-items: center; gap: 10px; padding: 12px 14px 14px; background: #faf9f6; }
.ad-jan-campo { flex: 1; display: flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: 10px; background: #fff; box-shadow: inset 0 0 0 1px var(--fio); color: var(--cinza); font-size: 15px; white-space: nowrap; overflow: hidden; }
.ad-jan-campo.ad-escrevendo { color: var(--tinta); }
.ad-jan-campo.ad-escrevendo::after { content: ''; width: 2px; height: 18px; margin-left: 2px; background: var(--azul); animation: ad-pisca 1s steps(2) infinite; }
@keyframes ad-pisca { 50% { opacity: 0; } }
.ad-jan-envia { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 10px; background: var(--tinta); color: #fff; transition: transform .2s; }
.ad-jan-envia.ad-apertado { transform: scale(.9); }

/* ——— seções: a linha de texto em cima, a peça embaixo ——— */
.ad-sec { padding-block: clamp(70px, 12vh, 140px); }
.ad-sec--painel { --cinza: #63615e; background: var(--painel); }
.ad-sec-topo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr); gap: 16px clamp(16px, 3vw, 48px); align-items: end; padding-top: 20px; border-top: 1px solid var(--fio); }
.ad-sec-topo .ad-mono { color: var(--cinza); margin-bottom: 12px; }
.ad .ad-sec-topo h2 { font-size: clamp(30px, 3.2vw, 50px); text-wrap: balance; }
.ad .ad-sec-topo .ad-dek { margin-top: 0; }

/* os três passos e o endereço */
.ad-tres { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: clamp(28px, 5vh, 48px); counter-reset: passo; }
.ad-tres li { list-style: none; position: relative; padding: 22px 22px 26px; border-radius: 8px; background: var(--painel); counter-increment: passo; transition: background-color .3s, transform .4s var(--curva); }
.ad-tres li::before { content: counter(passo, decimal-leading-zero); font-family: var(--mono); font-size: 11px; letter-spacing: .08em; color: var(--cinza); }
.ad .ad-tres b { display: block; margin-top: 30px; font-family: var(--serifa); font-weight: 300; font-size: clamp(24px, 2vw, 30px); letter-spacing: -0.015em; line-height: 1.1; }
.ad .ad-tres p { margin-top: 10px; color: var(--texto); font-size: 15.5px; line-height: 1.55; }
@media (hover: hover) and (pointer: fine) { .ad-tres li:hover { background: #fff; transform: translateY(-3px); } }
.ad-end { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 16px; align-items: center; margin-top: 8px; padding: 14px 14px 14px 20px; border-radius: 8px; background: var(--noite); color: #fff; }
.ad-end .ad-mono { color: rgba(255,255,255,.62); }
.ad-end code { font-family: var(--mono); font-size: 14px; overflow-wrap: anywhere; }
.ad .ad-end-nota { margin-top: 10px; color: var(--cinza); font-size: 13px; }
.ad-end-nota code { font-family: var(--mono); font-size: 12px; white-space: nowrap; }
.ad .ad-bt--copia { height: 36px; background: rgba(255,255,255,.12); color: #fff; }

/* como conectar: o texto e a porta */
.ad-porta { display: grid; grid-template-columns: minmax(0, 1.3fr) auto; gap: 24px 48px; align-items: center; padding: clamp(24px, 4vw, 48px); border-radius: 8px; background: #fff; box-shadow: 0 0 0 1px var(--fio); }
.ad .ad-porta h2 { margin-top: 10px; font-size: clamp(30px, 3.2vw, 50px); }
.ad-porta .ad-mono { color: var(--cinza); }
.ad .ad-porta .ad-dek a { color: var(--tinta); text-decoration: underline; text-decoration-color: var(--claro); text-underline-offset: 3px; transition: color .25s; }
@media (hover: hover) and (pointer: fine) { .ad .ad-porta .ad-dek a:hover { color: var(--azul); } }
.ad-porta-acao { display: flex; align-items: center; gap: 16px; }
.ad-ias { display: flex; }
.ad-ias span { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 3px #fff, inset 0 0 0 1px var(--fio); }
.ad-ias span + span { margin-left: -10px; }
.ad-ias img { width: 24px; height: 24px; object-fit: contain; }

/* os bancos em órbita em volta da Aportou */
.ad-bancos { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 8px; }
.ad-bancos-txt { padding: clamp(10px, 3vw, 40px) clamp(0px, 3vw, 40px) 10px 0; align-self: center; }
.ad .ad-bancos-txt h2 { margin-top: 10px; font-size: clamp(30px, 3.2vw, 50px); }
.ad .ad-bancos-txt .ad-prosa { margin-top: 16px; }
.ad .ad-bancos-txt .ad-prosa p { font-size: 16.5px; }
.ad .ad-so { display: flex; gap: 10px; margin-top: 18px; color: var(--tinta); font-size: 15px; font-weight: 500; line-height: 1.5; }
.ad-so svg { flex: none; margin-top: 3px; color: var(--azul); }
.ad-orb { position: relative; min-height: clamp(380px, 56vh, 540px); overflow: hidden; }
.ad-orb-anel { position: absolute; left: 50%; top: 50%; width: 68%; aspect-ratio: 1.9; transform: translate(-50%, -50%) rotate(-8deg); border: 1px solid rgba(14,13,11,.12); border-radius: 50%; }
.ad-orb-anel--2 { width: 90%; aspect-ratio: 2.3; transform: translate(-50%, -50%) rotate(7deg); border-color: rgba(14,13,11,.07); }
.ad-orb-centro { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: grid; place-items: center; width: 72px; height: 72px; border-radius: 28%; background: linear-gradient(160deg, #4a82f8, #1d4ed8); box-shadow: 0 18px 40px -16px rgba(37,99,235,.8), inset 0 1px 0 rgba(255,255,255,.4); }
.ad-orb-centro svg { width: 50%; fill: #fff; margin: 6% 0 0 8%; transform-origin: 6% 60%; animation: ad-tremula 5.5s ease-in-out infinite; }
.ad-orb-astro { position: absolute; left: 0; top: 0; display: grid; place-items: center; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1px var(--fio), 0 10px 24px -12px rgba(14,13,11,.35); will-change: transform; }
.ad-orb-astro img { width: 28px; height: 28px; filter: grayscale(1) contrast(1.05); transition: filter .3s; }
.ad-orb-astro--mais { width: 52px; height: 52px; margin: -26px 0 0 -26px; background: var(--tinta); color: #fff; font-size: 13px; font-weight: 500; }
@media (hover: hover) and (pointer: fine) { .ad-orb:hover .ad-orb-astro img { filter: none; } }

/* o comparativo: fios, a coluna da Aportou acesa */
.ad-cmp-cab { max-width: 860px; }
.ad .ad-cmp-cab h2 { margin-top: 10px; font-size: clamp(30px, 3.2vw, 50px); }
.ad .ad-cmp-cab h2 em { font-style: italic; }
.ad-cmp-cab .ad-mono { color: var(--cinza); }
.ad-tabela { margin-top: clamp(28px, 5vh, 48px); border-radius: 8px; background: #fff; box-shadow: 0 0 0 1px var(--fio); overflow-x: auto; }
.ad-tabela table { width: 100%; border-collapse: collapse; font-size: 15px; }
.ad-tabela th, .ad-tabela td { padding: 14px 16px; border-top: 1px solid var(--fio); text-align: center; vertical-align: middle; }
.ad-tabela thead th { border-top: 0; font-size: 13px; font-weight: 500; color: var(--cinza); white-space: nowrap; }
.ad-tabela th[scope="row"], .ad-tabela thead th:first-child { text-align: left; min-width: 260px; font-weight: 500; color: var(--tinta); line-height: 1.4; }
.ad-tabela thead th:first-child { color: var(--cinza); }
.ad-tabela .ad-dest { background: linear-gradient(#f2f5fe, #f2f5fe); }
.ad-tabela thead .ad-dest { color: var(--azul); position: relative; }
.ad-tabela thead .ad-dest::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: linear-gradient(90deg, #1d4ed8, #4a82f8 45%, #ffd2a8); }
.ad-tabela tbody tr { transition: opacity .3s; }
@media (hover: hover) and (pointer: fine) { .ad-tabela tbody:hover tr:not(:hover) { opacity: .5; } }
.ad-sim { color: var(--azul); } .ad-nao-m { color: #b9b5ae; } .ad-cel { color: var(--cinza); font-size: 14px; }
.ad-sim svg, .ad-nao-m svg { display: block; margin: 0 auto; }

/* as perguntas */
.ad-faq-lista { margin-top: clamp(28px, 5vh, 44px); max-width: 860px; }

/* o fecho: o rótulo da marca acima do título */
.ad .ad-fecho-rot { margin-bottom: 14px; color: rgba(255,255,255,.82); }

/* ——— o passo a passo (o assistente do site) ——— */
.ad-modal { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px; background: rgba(12,11,10,.5); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.ad-modal[hidden] { display: none; }
.rbcx__card { position: relative; width: min(520px, 100%); max-height: calc(100svh - 32px); overflow: auto; padding: 22px 24px 22px; border-radius: 12px; background: #fff; box-shadow: 0 50px 100px -40px rgba(0,0,0,.6); animation: ad-sobe .45s var(--curva) both; }
.rbcx__card:focus { outline: 0; }
.rbcx__head { display: flex; align-items: center; justify-content: space-between; color: var(--cinza); }
.rbcx__close { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 6px; font-size: 14px; color: var(--cinza); transition: background-color .25s, color .25s; }
.rbcx__prog { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin-top: 10px; }
.rbcx__prog span { height: 3px; border-radius: 2px; background: var(--painel); transition: background-color .3s; }
.rbcx__prog span.ad-on { background: linear-gradient(90deg, #1d4ed8, #4a82f8); }
.ad .rbcx__prog-txt { margin-top: 10px; color: var(--cinza); font-size: 13px; }
.ad .rbcx__title { margin-top: 6px; font-family: var(--serifa); font-weight: 300; font-size: 30px; letter-spacing: -0.02em; line-height: 1.1; }
.rbcx__body { margin-top: 14px; }
.ad .rbcx__dek { color: var(--texto); font-size: 15.5px; line-height: 1.55; }
.ad .rbcx__dek strong { font-weight: 500; color: var(--tinta); }
.ad .rbcx__nota { margin-top: 12px; color: var(--cinza); font-size: 13.5px; line-height: 1.5; }
.rbcx__inline { font-family: var(--mono); font-size: 13px; padding: 1px 5px; border-radius: 4px; background: var(--painel); }
.rbcx__opcoes { display: grid; gap: 8px; margin-top: 16px; }
.rbcx__opcao { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'n s' 'h s'; align-items: center; gap: 2px 12px; padding: 16px 18px; border-radius: 8px; text-align: left; box-shadow: inset 0 0 0 1px var(--fio); transition: box-shadow .25s, background-color .25s; }
.rbcx__opcao-nome { grid-area: n; font-weight: 500; font-size: 17px; }
.rbcx__opcao-hint { grid-area: h; color: var(--cinza); font-size: 14px; }
.rbcx__opcao-seta { grid-area: s; transition: transform .3s var(--curva); }
.rbcx__acao, .rbcx__aviso-btn { display: inline-flex; align-items: center; gap: 8px; height: 40px; margin-top: 14px; padding: 0 14px; border-radius: 6px; background: var(--tinta); color: #fff; font-size: 14px; font-weight: 500; transition: transform .25s var(--curva); }
.rbcx__code-wrap { position: relative; margin-top: 14px; padding: 14px 88px 14px 16px; border-radius: 8px; background: var(--noite); color: #fff; }
.rbcx__code { margin: 0; font-family: var(--mono); font-size: 13px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
.rbcx__copy { position: absolute; right: 8px; top: 8px; height: 32px; padding: 0 10px; border-radius: 6px; background: rgba(255,255,255,.12); color: #fff; font-size: 13px; transition: background-color .25s; }
.rbcx__aviso { margin-top: 14px; padding: 14px 16px; border-radius: 8px; background: var(--painel); }
.ad .rbcx__aviso-p { color: var(--texto); font-size: 14.5px; line-height: 1.5; }
.rbcx__foot { display: flex; justify-content: space-between; gap: 8px; margin-top: 22px; }
.ad-modal [data-para][hidden] { display: none; }
@media (hover: hover) and (pointer: fine) {
  .rbcx__close:hover { background: var(--painel); color: var(--tinta); }
  .rbcx__opcao:hover { box-shadow: inset 0 0 0 1px var(--tinta); background: #fbfaf8; } .rbcx__opcao:hover .rbcx__opcao-seta { transform: translateX(4px); }
  .rbcx__acao:hover, .rbcx__aviso-btn:hover { transform: translateY(-1px); }
  .rbcx__copy:hover, .ad .ad-bt--copia:hover { background: rgba(255,255,255,.24); }
}

@media (max-width: 1000px) {
  .ad-mtopo .ad-quadro { grid-template-columns: minmax(0, 1fr); }
  .ad-janela { justify-self: start; }
  .ad-sec-topo, .ad-bancos, .ad-porta { grid-template-columns: minmax(0, 1fr); }
  .ad-tres { grid-template-columns: minmax(0, 1fr); }
  .ad-bancos-txt { padding-right: 0; }
}
@media (max-width: 640px) {
  .ad-mtopo .ad-trilha a { min-height: 40px; }
  .ad-mtopo-bts .ad-bt { flex: 1 1 100%; }
  .ad-end { grid-template-columns: minmax(0, 1fr) auto; } .ad .ad-bt--copia { height: 40px; } .ad-end .ad-mono { display: none; }
  .ad-porta-acao { flex-wrap: wrap; }
  .ad-tabela { overflow: visible; }
  .ad-tabela table, .ad-tabela tbody { display: block; }
  .ad-tabela thead { display: block; height: 0; } .ad-tabela thead tr { border: 0; }
  .ad-tabela thead th { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .ad-tabela tr { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-top: 1px solid var(--fio); }
  .ad-tabela tbody tr:first-child { border-top: 0; }
  .ad-tabela tr > * { border-top: 0; }
  .ad-tabela tbody th[scope="row"] { grid-column: 1 / -1; min-width: 0; padding: 16px 16px 6px; }
  .ad-tabela td { display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 4px; padding: 8px 4px 14px; }
  .ad-tabela td::before { content: attr(data-rotulo); color: var(--cinza); font-size: 12px; line-height: 1.25; text-align: center; }
  .ad-tabela td.ad-dest::before { color: var(--azul); font-weight: 500; }
  .rbcx__card { padding: 18px; }
}
@media (prefers-reduced-motion: reduce) { .ad-orb-centro svg { animation: none; } }
`

const JS = (ENDPOINT) => `
(() => {
  const { $, $$, reduz } = AD
  const espera = (ms) => new Promise((r) => setTimeout(r, reduz ? 0 : ms))
  // ——— a conversa: a pergunta é digitada, a IA chama a Aportou, a resposta chega ———
  const jan = $('.ad-janela'), campo = $('.ad-jan-campo', jan), envia = $('.ad-jan-envia', jan), dica = campo.textContent
  const eu = $('[data-passo="eu"]', jan), ferr = $('[data-passo="ferr"]', jan), ela = $('[data-passo="ela"]', jan), partes = $$('span', ela)
  let tocando = false
  async function tocar() {
    if (tocando) return; tocando = true
    for (;;) {
      [eu, ferr, ela].forEach((e) => e.classList.remove('ad-on')); partes.forEach((s) => s.classList.remove('ad-on')); ferr.classList.remove('ad-chamando'); $('i', ferr).textContent = ''
      if (reduz) { [eu, ferr, ela].forEach((e) => e.classList.add('ad-on')); partes.forEach((s) => s.classList.add('ad-on')); $('i', ferr).textContent = '✓'; return }
      await espera(600); const txt = eu.textContent; campo.classList.add('ad-escrevendo'); campo.textContent = ''
      for (let i = 1; i <= txt.length; i++) { campo.textContent = txt.slice(0, i); await espera(42) }
      await espera(300); envia.classList.add('ad-apertado'); await espera(160); envia.classList.remove('ad-apertado'); campo.classList.remove('ad-escrevendo'); campo.textContent = dica; eu.classList.add('ad-on')
      await espera(500); ferr.classList.add('ad-on', 'ad-chamando'); await espera(1700); ferr.classList.remove('ad-chamando'); $('i', ferr).textContent = '✓'
      ela.classList.add('ad-on'); for (const s of partes) { await espera(420); s.classList.add('ad-on') }
      await espera(6500)
    }
  }
  tocar()

  // ——— copiar ———
  async function copiar(b) { try { await navigator.clipboard.writeText(b.dataset.copia) } catch {} const t = b.textContent; b.textContent = /a$/.test(t) ? 'Copiada' : 'Copiado'; setTimeout(() => (b.textContent = t), 1600) }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-copia]'); if (b) copiar(b) })

  // ——— os bancos em órbita ———
  const orb = $('.ad-orb'), astros = $$('.ad-orb-astro', orb)
  function orbitar(s) {
    const W = orb.offsetWidth, H = orb.offsetHeight
    astros.forEach((e) => { const anel = +e.dataset.anel, a = (+e.dataset.a + s * (anel ? .006 : .009)) * Math.PI * 2, rx = W * (anel ? .45 : .34), ry = rx / (anel ? 2.3 : 1.9), g = (anel ? 7 : -8) * Math.PI / 180, x = Math.cos(a) * rx, y = Math.sin(a) * ry
      e.style.transform = 'translate(' + (W / 2 + x * Math.cos(g) - y * Math.sin(g)) + 'px, ' + (H / 2 + x * Math.sin(g) + y * Math.cos(g)) + 'px)'; e.style.zIndex = Math.sin(a) > 0 ? 2 : 0 })
  }
  AD.quadro(orbitar); AD.aoMedir(() => orbitar(0)); orbitar(0)

  // ——— o passo a passo: uma pergunta por tela, Claude ou ChatGPT ———
  const modal = $('#ad-modal'), card = $('.rbcx__card', modal), TOTAL = 5, ORDEM = ['escolha', 'prep', 'url', 'chave', 'fim'], TIT = JSON.parse(modal.dataset.titulos)
  let quem = null, idx = 0, antes = null
  const NOME = { claude: 'Claude', chatgpt: 'ChatGPT' }
  function mostrar() {
    const id = idx === 1 ? 'prep-' + quem : ORDEM[idx]
    $$('[data-tela]', modal).forEach((t) => (t.hidden = t.dataset.tela !== id))
    $$('[data-para]', modal).forEach((p) => (p.hidden = p.dataset.para !== quem))
    $$('[data-nome]', modal).forEach((n) => (n.textContent = quem ? NOME[quem] : 'assistente'))
    $('.rbcx__eyebrow', modal).textContent = quem ? 'Conectar · ' + NOME[quem] : 'Conectar · Aportou MCP'
    $$('.rbcx__prog span', modal).forEach((s, n) => s.classList.toggle('ad-on', n <= idx))
    $('.rbcx__prog-txt', modal).textContent = 'Passo ' + (idx + 1) + ' de ' + TOTAL
    $('.rbcx__title', modal).textContent = TIT[id]
    $('.rbcx__foot', modal).hidden = id === 'escolha'
    $('[data-avanca]', modal).textContent = idx >= TOTAL - 1 ? 'Concluir' : 'Continuar'
  }
  function abrir() { antes = document.activeElement; quem = null; idx = 0; mostrar(); modal.hidden = false; document.documentElement.style.overflow = 'hidden'; card.focus() }
  function fechar() { modal.hidden = true; document.documentElement.style.overflow = ''; if (antes) antes.focus() }
  $$('[data-abre-passos]').forEach((b) => b.addEventListener('click', abrir))
  $$('[data-escolhe]', modal).forEach((b) => b.addEventListener('click', () => { quem = b.dataset.escolhe; idx = 1; mostrar() }))
  $('[data-volta]', modal).addEventListener('click', () => { if (idx <= 1) { idx = 0; quem = null } else idx--; mostrar() })
  $('[data-avanca]', modal).addEventListener('click', () => { if (idx >= TOTAL - 1) fechar(); else { idx++; mostrar() } })
  $('.rbcx__close', modal).addEventListener('click', fechar)
  modal.addEventListener('click', (e) => { if (e.target === modal) fechar() })
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) fechar() })
})();`

export function mcp() {
  const info = pagina('app/pages/mcp.vue'), D = info.dados, tpl = info.template
  const ctx = { ctaTo: D.ctaTo.value, MARCA: { nome: 'Aportou' } }
  const T = (abre) => limpa(vueHtml(miolo(tpl, abre), ctx))
  const dek = tpl.match(/dek="([^"]+)"/)[1]
  const h1 = limpa(miolo(tpl, '<template #titulo>'))
  const rot = (txt) => tpl.includes(`<p class="nu-secao__rotulo">${txt}</p>`) || tpl.includes(`rotulo="${txt}"`) ? txt : (() => { throw new Error('rótulo ' + txt) })()
  const ENDPOINT = tpl.match(/:linhas="\['([^']+)'\]"/)[1]
  const nota = limpa(miolo(tpl, '<p class="mdoc__endpoint-note">')).replace('class="nu-codigo"', '')
  const fechoT = limpa(miolo(tpl, '<template #title>')).replace(/<br class="mdoc__br">/, '<br>')
  const fechoS = limpa(miolo(tpl, '<template #subtitle>'))
  const insts = tpl.match(/v-for="s in \[([^\]]+)\]"/)[1].split(',').map((s) => s.trim().replace(/'/g, ''))
  const A = assistente()
  const SIM = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>'
  const NAO = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  const cel = (c) => c === 'yes' ? `<span class="ad-sim">${SIM}<span class="ad-so-leitor">sim</span></span>` : c === 'no' ? `<span class="ad-nao-m">${NAO}<span class="ad-so-leitor">não</span></span>` : `<span class="ad-cel">${c === 'partial' ? 'parcial' : 'n/a'}</span>`
  const CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  const astros = [...insts.map((s, i) => ({ s, i })), { s: '+100', i: insts.length }]
  const html = `${cabeca(info, CSS)}
<body class="ad">
${menu('/mcp')}
<main>
<section class="ad-mtopo" id="topo">
  <div class="ad-quadro ad-quadro--noite">
    <canvas class="ad-faixas" data-tom="claro" data-escala="2.2" aria-hidden="true"></canvas><span class="ad-grao"></span>
    <div class="ad-mtopo-txt">
      <nav class="ad-trilha ad-mono" aria-label="Trilha">${D.ctaTo && tpl.includes(":trilha=\"[{ rotulo: 'Início', to: '/' }, { rotulo: 'Aportou MCP' }]\"") ? '<a href="/">Início</a><span aria-hidden="true">/</span><span>Aportou MCP</span>' : ''}</nav>
      <h1 class="ad-serifa">${h1}</h1>
      <p class="ad-mtopo-dek">${esc(dek)}</p>
      <div class="ad-mtopo-bts"><a class="ad-bt ad-bt--claro" href="${esc(ctx.ctaTo)}">Gerar minha chave</a><button type="button" class="ad-bt ad-bt--vidro" data-abre-passos>Ver o passo a passo</button></div>
    </div>
    <div class="ad-janela ad-jan" aria-label="Ilustração: uma conversa no Claude com a Aportou conectada">
      <div class="ad-jan-topo"><img src="../_base/logo-claude.webp" alt="">Claude<span class="ad-mono">Aportou conectada</span></div>
      <div class="ad-jan-corpo">
        <p class="ad-jan-eu" data-passo="eu">Como está a minha carteira hoje?</p>
        <span class="ad-jan-ferr ad-mono" data-passo="ferr"><span class="ad-emb"><svg viewBox="404 -12 74 60" aria-hidden="true"><path d="${BANDEIRA}"/></svg></span>aportou · get_portfolio <i></i></span>
        <p class="ad-jan-ela" data-passo="ela"><span>Você tem <b>R$ 84.732</b>, alta de <b>0,91%</b> hoje.</span><span>O maior peso é PETR4 (<b>18%</b>), perto do preço-teto de <b>R$ 42</b> pela sua conta.</span><span>É uma conta, não uma recomendação.</span></p>
      </div>
      <div class="ad-jan-pe"><span class="ad-jan-campo">Pergunte qualquer coisa</span><span class="ad-jan-envia" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></span></div>
    </div>
    <span class="ad-ilus ad-mono">Ilustração, carteira de exemplo</span>
  </div>
</section>

<section class="ad-sec ad-borda" id="como-funciona">
  <div class="ad-sec-topo"><div><p class="ad-mono">${rot('Como funciona')}</p><h2 class="ad-serifa">${T('<h2 class="nu-secao__titulo mdoc__band-title">')}</h2></div></div>
  <ol class="ad-tres">${D.PASSOS.map((p) => `<li><b>${esc(p.titulo)}</b><p>${esc(p.texto)}</p></li>`).join('')}</ol>
  <div class="ad-end"><span class="ad-mono">Endpoint</span><code>${esc(ENDPOINT)}</code><button type="button" class="ad-bt ad-bt--copia" data-copia="${esc(ENDPOINT)}">Copiar</button></div>
  <p class="ad-end-nota">${nota}</p>
</section>

<section class="ad-sec ad-sec--painel ad-borda" id="como-conectar">
  <div class="ad-porta">
    <div><p class="ad-mono">${rot('Passo a passo')}</p><h2 class="ad-serifa">${T('<h2 class="mdoc__h2">')}</h2><p class="ad-dek">${T('<p class="mdoc__lead">')}</p></div>
    <div class="ad-porta-acao"><span class="ad-ias" aria-hidden="true"><span><img src="../_base/logo-claude.webp" alt=""></span><span><img src="../_base/logo-chatgpt.webp" alt=""></span></span><button type="button" class="ad-bt ad-bt--tinta" data-abre-passos>Ver o passo a passo</button></div>
  </div>
</section>

<section class="ad-sec ad-borda" id="corretoras">
  <div class="ad-bancos">
    <div class="ad-bancos-txt">
      <p class="ad-mono" style="color:var(--cinza)">${rot('Open Finance')}</p>
      <h2 class="ad-serifa">${limpa(tpl.match(/<h2 class="mdoc__h2">(Bancos[\s\S]*?)<\/h2>/)[1])}</h2>
      <div class="ad-prosa"><p>${limpa(tpl.match(/<p class="mdoc__lead">\s*(A carteira que a sua IA[\s\S]*?)<\/p>/)[1])}</p></div>
      <p class="ad-so">${CHECK}<span>${limpa(tpl.match(/<span>(Sempre somente leitura[^<]*)<\/span>/)[1])}</span></p>
    </div>
    <div class="ad-painel ad-orb" aria-label="Instituições suportadas" role="img">
      <canvas class="ad-faixas" aria-hidden="true"></canvas>
      <span class="ad-orb-anel"></span><span class="ad-orb-anel ad-orb-anel--2"></span>
      <span class="ad-orb-centro"><svg viewBox="404 -12 74 60" aria-hidden="true"><path d="${BANDEIRA}"/></svg></span>
      ${astros.map(({ s, i }) => s === '+100' ? `<span class="ad-orb-astro ad-orb-astro--mais" data-a="${(i / astros.length).toFixed(3)}" data-anel="${i % 2}">+100</span>` : `<span class="ad-orb-astro" data-a="${(i / astros.length).toFixed(3)}" data-anel="${i % 2}"><img src="../_base/logos/${s}.svg" alt="${s}"></span>`).join('')}
      <span class="ad-ilus ad-mono">Algumas das instituições</span>
    </div>
  </div>
</section>

<section class="ad-sec ad-sec--painel ad-borda" id="comparativo">
  <div class="ad-cmp-cab"><p class="ad-mono">${rot('O que muda quando você conecta')}</p><h2 class="ad-serifa">${limpa(tpl.match(/<h2 class="mdoc__h2 mdoc__h2--center">([\s\S]*?)<\/h2>/)[1])}</h2><p class="ad-dek">${limpa(tpl.match(/<p class="mdoc__lead mdoc__lead--center">([\s\S]*?)<\/p>/)[1])}</p></div>
  <div class="ad-tabela" role="region" aria-label="Comparativo: o que muda quando você conecta">
    <table><thead><tr><th scope="col">Quero…</th>${D.COMPARE_COLS.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}<th class="ad-dest" scope="col">Aportou MCP</th></tr></thead>
    <tbody>${D.COMPARE.map((r) => `<tr><th scope="row">${esc(r.q)}</th>${r.cells.map((c, i) => `<td${i === 3 ? ' class="ad-dest"' : ''} data-rotulo="${esc(D.ROTULOS_CMP[i])}">${cel(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  </div>
</section>

<section class="ad-sec ad-borda" id="perguntas">
  <div class="ad-sec-topo"><div><p class="ad-mono">${rot('Dúvidas')}</p><h2 class="ad-serifa">${tpl.match(/<NuSecaoFaq[^>]*titulo="([^"]+)"/)[1]}</h2></div></div>
  <div class="ad-faq-lista">${D.FAQS.map((f, i) => `<details class="ad-san" name="ad-faq"${i === 0 ? ' open' : ''}><summary><div>${esc(f.q)}</div></summary><div class="ad-san-corpo"><p>${esc(f.a)}</p></div></details>`).join('')}</div>
</section>
</main>
${fecho({ titulo: fechoT, tag: 'h2', texto: esc(fechoS), botao: { rotulo: 'Gerar minha chave', href: esc(ctx.ctaTo) }, rotulo: 'Aportou MCP' })}

<div class="ad-modal" id="ad-modal" hidden data-titulos="${esc(JSON.stringify(A.titulos))}">
  <div class="rbcx__card" role="dialog" aria-modal="true" aria-labelledby="ad-modal-t" tabindex="-1">
    <div class="rbcx__head"><span class="rbcx__eyebrow ad-mono">Conectar · Aportou MCP</span><button type="button" class="rbcx__close" aria-label="Fechar">✕</button></div>
    <div class="rbcx__prog" aria-hidden="true">${'<span></span>'.repeat(5)}</div>
    <p class="rbcx__prog-txt">Passo 1 de 5</p>
    <p class="rbcx__title" id="ad-modal-t">${esc(A.titulos.escolha)}</p>
    ${Object.entries(A.telas).map(([k, h]) => `<div class="rbcx__body" data-tela="${k}"${k === 'escolha' ? '' : ' hidden'}>${h}</div>`).join('\n    ')}
    <div class="rbcx__foot" hidden><button type="button" class="ad-bt ad-bt--linha" data-volta>Voltar</button><button type="button" class="ad-bt ad-bt--tinta" data-avanca>Continuar</button></div>
  </div>
</div>
${rodapeScripts(JS(ENDPOINT))}`
  return { html, info, conta: { h1: 1, h2: 6, h3: 0 } }
}
