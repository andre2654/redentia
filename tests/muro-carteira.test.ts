/**
 * O muro da /carteira (C1Muro, 07/12/2026) e o Início de quem tem conta e não
 * assina. VETO DO DONO (07/12/2026): quem não assina NÃO vê nem usa a carteira,
 * nem de exemplo. O muro é a oferta pura (sem leque, sem amostra, sem
 * ilustração de carteira) e sem preço: o preço só aparece no fim do quiz.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
const MURO = 'app/components/assinatura/AssinaturaMuro.vue'

/** o template sem os comentários HTML */
function tela(sfc: string): string {
  return sfc.slice(sfc.indexOf('<template>'), sfc.lastIndexOf('</template>')).replace(/<!--[\s\S]*?-->/g, '')
}

test('o muro não importa carteira nem exemplo de carteira', () => {
  const src = ler(MURO)
  const t = tela(src)
  for (const peca of ['AssinaturaVitrine', 'AssinaturaExemplo', 'HomeLeque', 'CarteiraContent', 'CarteiraLequeCaminhos', 'CarteiraFuturo', 'AtivoGrafico'])
    assert.doesNotMatch(t, new RegExp(`<${peca}\\b`), peca)
  // nem por import explícito, nem pelos dados da carteira
  assert.doesNotMatch(src, /from ['"]~\/components\/(carteira|home)\//)
  assert.doesNotMatch(src, /useCarteira\(|useCarteiraResumo\(|useFuturo\(/)
  // nenhum gráfico desenhado à mão no muro: só os ícones de 24 px
  assert.doesNotMatch(t, /<(polyline|canvas)\b/)
})

test('o muro não mostra preço: ele vem no fim do quiz', () => {
  const src = ler(MURO)
  assert.doesNotMatch(src, /19,99/)
  assert.doesNotMatch(src, /R\$/)
  assert.doesNotMatch(tela(src), /por m[êe]s|cobran[çc]a de hoje/i)
})

test('o botão do muro abre o quiz com a origem muro; pendente vai ao portal', () => {
  const src = ler(MURO)
  assert.match(src, /abrir\(origem\('muro'\)\)/)
  assert.match(tela(src), />Conectar minha carteira</)
  // a frase sob o botão saiu e o selo dos bancos usa as logos de verdade (10/12/2026)
  assert.doesNotMatch(tela(src), /A carteira abre depois de conectar/)
  assert.doesNotMatch(tela(src), /Só para quem assina/)
  assert.match(src, /<ClienteInstLogo :inst="b"/)
  assert.match(src, /gerenciar\(\)/)
  // a ajuda do WhatsApp sai da fonte única
  assert.match(src, /import \{ linkDoWhatsapp \} from '~\/utils\/converse'/)
  assert.doesNotMatch(src, /wa\.me\//)
})

test('a /carteira mostra o muro no lugar do paywall, e o paywall saiu do site', () => {
  const pagina = ler('app/pages/carteira.vue')
  assert.match(pagina, /<AssinaturaMuro v-else-if="!assinatura\.assinante\.value" :pendente="assinatura\.situacao\.value === 'pendente'" \/>/)
  assert.doesNotMatch(pagina, /<AssinaturaPaywall\b/)
  // A falha na consulta de um assinante permite nova tentativa, sem expor saldo nem vender o plano outra vez.
  assert.match(pagina, /const mostraCarteira = computed\(\(\) =>\s*assinatura\.assinante\.value && !!payload\.value && !payload\.value\.semAssinatura && !payload\.value\.unauthenticated\)/)
  const conteudo = tela(pagina)
  assert.match(conteudo, /v-if="assinatura\.assinante\.value && \(falhou \|\| !payload\)"/)
  assert.match(conteudo, /@click="carteira\.refresh\(\)">Tentar de novo/)
  assert.match(conteudo, /<CarteiraContent\s+v-else-if="mostraCarteira && payload"\s+:payload="payload"/)
  assert.equal(conteudo.match(/<CarteiraContent\b/g)?.length, 1)
  assert.match(pagina, /<AssinaturaBoasVindas\b/)
  assert.equal(existsSync(new URL('../app/components/assinatura/AssinaturaPaywall.vue', import.meta.url)), false)
})

test('o Início de quem não assina: sem o leque "Daqui a 5 anos", e a chamada abre o quiz para quem tem conta', () => {
  const frase = ler('app/components/home/HomeAgoraFrase.vue')
  const t = tela(frase)
  const passo = t.match(/<section [^>]*class="inicio-conectar"[\s\S]*?<\/section>/)?.[0] ?? ''
  assert.doesNotMatch(t, /<HomeLeque\b/)
  assert.doesNotMatch(t, /Daqui a 5 anos/)
  assert.doesNotMatch(passo, /\/assinar\?quiz=1/)
  assert.match(passo, /<HomeChamada v-else-if="naoAssina"/)
  assert.match(passo, /<NuBotaoSeta v-if="podeVerNumeros" to="\/carteira"/)

  const chamada = ler('app/components/home/HomeChamada.vue')
  // quem tem conta e não assina: o quiz ali mesmo
  assert.match(chamada, /const temConta = computed\(\(\) => perfil\.value === 'conta'\)/)
  assert.match(chamada, /quiz\.abrir\(origem\('home'\)\)/)
  assert.match(chamada, /<NuBotaoSeta v-if="temConta"[^>]*@click="abrirQuiz"/)
  // o visitante segue no link do /assinar
  assert.match(chamada, /<NuBotaoSeta v-else to="\/assinar\?quiz=1&de=home"/)
})
