/**
 * A home nova do visitante (14/12/2026): a promessa dos 2.000 cenários com o
 * produto na primeira dobra, pronta no HTML do servidor e sem busca de dado.
 * Lê os arquivos como texto e os dados gerados; não depende do Nuxt.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { LEQUE_EQUILIBRADA } from '../app/content/home/leques.ts'
import { ABAIXO_EQUILIBRADA, RESUMO_EQUILIBRADA } from '../app/content/home/resumo.ts'
import { CONVERSAS } from '../app/content/home/conversas.ts'
import { LEQUE_ACOES, LEQUE_RENDA_FIXA } from '../app/content/home/leques-outros.ts'
import { CONTAS_EXEMPLO, DESTINO_CONECTAR, PATRIMONIO_EXEMPLO } from '../app/content/home/exemplo.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const semComentarios = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const PECAS = readdirSync(new URL('../app/components/home/', import.meta.url)).filter(f => f.startsWith('HomeNova'))
const fonte = (f: string) => ler(`app/components/home/${f}`)

test('o visitante vê a home nova; quem entrou segue na home de antes', () => {
  const home = ler('app/components/home/HomeContent.vue')
  assert.match(home, /<HomeNova v-if="!isAuthenticated" \/>/)
  // O Início logado é preguiçoso (Lazy*): o visitante não baixa os blocos de quem entrou.
  assert.match(home, /<template v-else>\s*<LazyHomeAgoraFrase/)
  // o Início inteiro fica sem a faixa do mercado embaixo do topo
  assert.match(ler('app/layouts/default.vue'), /semFaixa = computed\(\(\) => route\.path === '\/carteira' \|\| route\.path === '\/'\)/)
})

test('a ordem da página e o título que o dono escreveu', () => {
  const tpl = fonte('HomeNova.vue')
  const ordem = ['<HomeNovaAbertura', '<HomeNovaCenarios', '<HomeNovaGrade', '<HomeNovaFim'].map(x => tpl.indexOf(x))
  assert.ok(ordem.every((v, i) => v > -1 && (i === 0 || v > ordem[i - 1]!)), String(ordem))
  const ab = fonte('HomeNovaAbertura.vue')
  assert.match(ab, /<h1[^>]*>[\s\S]*Sua carteira é boa\?.*Testamos em 2\.000 cenários[\s\S]*?<\/h1>/)
  assert.equal((ab.match(/<h1/g) ?? []).length, 1)
})

test('a palavra é "cenários", nunca "futuros", e a entrada não fala de pagamento', () => {
  for (const f of PECAS) {
    const src = semComentarios(fonte(f))
    assert.doesNotMatch(src, /futuros/i, f)
    if (f !== 'HomeNovaFim.vue') assert.doesNotMatch(src, /cart[ãa]o|cobran|gr[áa]tis|19,99|\/m[êe]s|\bteste gr/i, f)
  }
})

test('todo "Conectar minha carteira" leva ao quiz pela mesma origem, por <NuxtLink>', () => {
  assert.equal(DESTINO_CONECTAR, '/assinar?quiz=1&de=home')
  let botoes = 0
  for (const f of PECAS) {
    const src = fonte(f)
    for (const m of src.matchAll(/<(NuxtLink|a)\b[^>]*:to="DESTINO_CONECTAR"[^>]*>/g)) {
      botoes++
      assert.equal(m[1], 'NuxtLink', f)
      assert.match(m[0], /:to="DESTINO_CONECTAR"/, f)
    }
  }
  assert.equal(botoes, 4)
})

test('a home nova não busca dado: nenhuma peça chama a API nem um composable de dados', () => {
  for (const f of PECAS)
    assert.doesNotMatch(semComentarios(fonte(f)), /\$fetch|useAsyncData|useFetch|publicFetch|authFetch|useMercado\(|useMarketTicker|useBolsa/, f)
})

test('cor só por token, e todo bind de medida em SVG leva .attr', () => {
  for (const f of PECAS) {
    const src = semComentarios(fonte(f))
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/, `${f}: cor escrita à mão`)
    assert.doesNotMatch(src.replace(/var\(--[^)]*\)/g, ''), /rgba?\(/, `${f}: cor escrita à mão`)
    assert.doesNotMatch(src, /\s:(viewBox|x1|x2|y1|y2|x|y|cx|cy|r|width|height)="/, `${f}: bind de SVG sem .attr`)
  }
})

test('os leques: cinco feixes, três linhas fortes, números coerentes e leves', () => {
  for (const [nome, l] of Object.entries({ eq: LEQUE_EQUILIBRADA, rf: LEQUE_RENDA_FIXA, ac: LEQUE_ACOES })) {
    assert.equal(l.finos.length, 5, nome)
    assert.equal(l.q.length, 3, nome)
    assert.equal(l.valores.length, 3, nome)
    assert.equal(l.anos.length, 6, nome)
    for (const d of [...l.finos, ...l.q]) assert.match(d, /^M[\dML -]+$/, nome)
    const [alta, meio, baixa] = l.valores.map(v => Number(v.replace(/\D/g, '')))
    assert.ok(alta! > meio! && meio! > baixa!, nome)
    assert.equal(l.abaixo + Number(l.acima.replace('.', '')), 2000, nome)
    assert.match(l.acima, /^\d\.\d{3}$/, nome)
    assert.ok(Number(l.acima.replace('.', '')) <= 2000, nome)
  }
  // mais renda fixa: mais cenários acima de hoje e pontas mais juntas; mais ações: o contrário
  const n = (l: typeof LEQUE_ACOES) => Number(l.acima.replace('.', ''))
  assert.ok(n(LEQUE_RENDA_FIXA) > n(LEQUE_EQUILIBRADA) && n(LEQUE_EQUILIBRADA) > n(LEQUE_ACOES))
  const abertura = (l: typeof LEQUE_ACOES) => parseInt(l.valores[0]!.slice(3)) - parseInt(l.valores[2]!.slice(3))
  assert.ok(abertura(LEQUE_RENDA_FIXA) < abertura(LEQUE_EQUILIBRADA) && abertura(LEQUE_EQUILIBRADA) < abertura(LEQUE_ACOES))
  // o que sai no HTML do servidor fica abaixo de 48 KB; o resto só baixa no clique
  assert.ok(statSync(new URL('../app/content/home/leques.ts', import.meta.url)).size < 48_000)
  const cen = fonte('HomeNovaCenarios.vue')
  assert.match(cen, /import\('~\/content\/home\/leques-outros'\)/)
  assert.doesNotMatch(cen, /^import .*leques-outros/m)
})

test('a carteira de exemplo soma o total que a página mostra', () => {
  const reais = (s: string) => Number(s.replace('R$ ', '').replaceAll('.', '').replace(',', '.'))
  const soma = CONTAS_EXEMPLO.reduce((a, c) => a + reais(c.valor), 0)
  assert.equal(soma.toFixed(2), reais(PATRIMONIO_EXEMPLO).toFixed(2))
  assert.ok(Math.abs(CONTAS_EXEMPLO.reduce((a, c) => a + c.parte, 0) - 100) < 0.01)
})

test('as perguntas são as do site (o FAQPage não muda) e a serifa é leve', () => {
  const fim = fonte('HomeNovaFim.vue')
  assert.match(fim, /<NuFaqAccordion :items="MERCADO_FAQS"/)
  assert.ok(statSync(new URL('../public/fonts/newsreader-latin.v1.woff2', import.meta.url)).size < 30_000)
  assert.match(fonte('HomeNova.vue'), /rel: 'preload', href: '\/fonts\/newsreader-latin\.v1\.woff2'/)
})


test('a conversa vem antes do cadastro, com exemplo para cada assunto e sem envio automático', () => {
  const abertura = fonte('HomeNovaAbertura.vue')
  assert.match(abertura, /<ConversaAportou/)
  assert.doesNotMatch(abertura, /hn-atrito|3 perguntas ·|Conexão só para leitura/)
  assert.ok(CONVERSAS.queda.detalhe.length < 65)
  assert.match(abertura, /usePreviaWhatsApp\(assunto\)/)
  assert.match(ler('app/composables/usePreviaWhatsApp.ts'), /linkDoWhatsapp\(undefined, mensagem\)/)
  assert.match(abertura, /:href="whatsapp"/)
  assert.doesNotMatch(fonte('HomeNova.vue'), /<ChatBarra/)
  assert.deepEqual(Object.keys(CONVERSAS).sort(), ['indo', 'proventos', 'queda', 'risco', 'somado'])
  const quiz = ler('app/components/assinatura/AssinaturaQuiz.vue')
  assert.match(quiz, /<ConversaAportou v-if="passo.pergunta.id === 'chamar'"[^>]*:assunto="retrato"/)
  assert.ok(quiz.indexOf('class="aqz__plano"') > quiz.indexOf('id="aqz-email"'))
  assert.match(quiz, /Primeira assinatura com cartão/)
  assert.match(fonte('HomeNovaFim.vue'), /Ative a assinatura/)
})

test('o resumo do quiz equivale ao gráfico da home e os valores ficam fora do SVG', () => {
  assert.equal(ABAIXO_EQUILIBRADA, LEQUE_EQUILIBRADA.abaixo)
  assert.deepEqual(RESUMO_EQUILIBRADA, LEQUE_EQUILIBRADA.valores)
  const cen = fonte('HomeNovaCenarios.vue')
  assert.match(cen, /<dd>.*dados.valores/)
  assert.doesNotMatch(cen + fonte('HomeNovaLeque.vue'), /min-width: 880px|overflow-x: auto/)
})

test('o fechamento usa uma marca só e o chat libera o formulário', () => {
  assert.doesNotMatch(fonte('HomeNovaFim.vue'), /hfi__logo/)
  const barra = ler('app/components/chat/ChatBarra.vue')
  assert.match(barra, /\.cba \{\s*position: fixed/)
  assert.match(barra, /dialog\[open\]/)
  assert.match(barra, /:focus:not\(\.cba \*\)/)
  assert.equal(ler('app/layouts/default.vue').match(/<ChatBarra \/>/g)?.length, 1)
  assert.equal(ler('app/components/nu/NuFooterAportou.vue').match(/<MarcaAportou/g)?.length, 1)
})

test('o filme só baixa no gesto e a conversa continua acessível sem dar play', () => {
  const filme = fonte('HomeNovaFilme.vue')
  assert.match(filme, /controls playsinline preload="none"/)
  assert.doesNotMatch(filme, /autoplay|<video[^>]* src=/)
  assert.match(filme, /@click="assistir"/)
  assert.match(fonte('HomeNovaAbertura.vue'), /<HomeNovaFilme \/>\s*<ConversaAportou/)
  assert.ok(statSync(new URL('../public/videos/whatsapp.mp4', import.meta.url)).size < 6_000_000)
})

test('home e quiz mostram os mesmos meses e valores de proventos', () => {
  for (const tela of [fonte('HomeNovaGrade.vue'), ler('app/components/assinatura/AssinaturaQuizRetrato.vue')]) {
    assert.match(tela, /PROVENTOS_EXEMPLO.total/)
    assert.match(tela, /PROVENTOS_EXEMPLO/)
  }
})
