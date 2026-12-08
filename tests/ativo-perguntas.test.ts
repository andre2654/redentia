/**
 * As perguntas do /asset no idioma do FAQ da /teses (03/11/2026). O desenho
 * mudou; o SEO não: os mesmos títulos no mesmo nível, todas as respostas no
 * HTML do servidor e o mesmo FAQPage. O botão abre o painel do chat com o ativo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('AtivoPerguntas: o título grande é o H2 de antes, as respostas em <details> e o FAQPage igual', () => {
  const src = ler('app/components/ativo/AtivoPerguntas.vue')
  const tpl = src.slice(src.indexOf('<template>'), src.indexOf('<style'))
  assert.match(tpl, /<h2 class="apg__h2">Perguntas frequentes sobre \{\{ ticker \}\}<\/h2>/)
  assert.match(tpl, /<h2 class="apg__h2">\{\{ resumo!\.faqTitulo \}\}<\/h2>/)
  assert.match(tpl, /<h3 class="apg__h3">\{\{ f\.q \}\}<\/h3>/)
  assert.equal((tpl.match(/<h2\b/g) ?? []).length, 2, 'nenhum H2 novo ("Ficou com alguma dúvida?")')
  // as respostas sempre no HTML: <details>, nunca v-if nelas
  assert.equal((tpl.match(/<details\b/g) ?? []).length, 2)
  assert.doesNotMatch(tpl, /<p[^>]*v-if[^>]*class="apg__a"|class="apg__a"[^>]*v-if/)
  assert.match(src, /if \(props\.editorial\?\.faq\.length\) useFaqSchema\(props\.editorial\.faq\)\nelse if \(props\.resumo\?\.faq\.length\) useFaqSchema\(props\.resumo\.faq\)/)
  // Aportou (11/11/2026): a IA não leva mais o nome antigo; o botão é a pílula com a seta
  assert.match(tpl, /@click="emit\('perguntar'\)">Perguntar à IA</)
})

test('AtivoNoite: a seção de perguntas abre o painel com o ativo e mantém o gancho e o "veja também"', () => {
  const src = ler('app/components/ativo/AtivoNoite.vue')
  assert.match(src, /<AtivoPerguntas [^>]*@perguntar="abrirCom\(\)"/)
  const sec = src.slice(src.indexOf('<section id="perguntas"'), src.indexOf('</section>', src.indexOf('<section id="perguntas"')))
  assert.match(sec, /<SeguirGancho /)
  assert.match(sec, /<AtivoVejaTambem /)
  // moldura nova (A1Ativo): o setor e o "veja também" na coluna da direita das perguntas
  assert.match(sec, /<aside class="an__lado">[\s\S]*<AtivoLado v-if="a\.pares"/)
})

test('AtivoNoite: o que o quadro não mostra fica em sanfonas fechadas, na ordem de antes e com os títulos de antes', () => {
  const src = ler('app/components/ativo/AtivoNoite.vue')
  const mais = src.slice(src.indexOf('<section class="an__sec an__mais"'), src.indexOf('</section>', src.indexOf('<section class="an__sec an__mais"')))
  const ordem = ['<AtivoResumo ', 'id="indicadores"', 'id="carteira"', 'id="dividendos"', 'id="analise"', 'id="editorial"', 'id="teses"', 'id="noticias"', 'id="cadeia"']
  const pos = ordem.map((x) => mais.indexOf(x))
  assert.ok(pos.every((p) => p >= 0), `falta: ${ordem.filter((_, i) => pos[i]! < 0).join(', ')}`)
  assert.deepEqual([...pos].sort((a, b) => a - b), pos, 'a ordem de antes')
  // fechadas: nenhum <details> das sanfonas abre sozinho
  assert.doesNotMatch(mais, /<details[^>]*\sopen\b/)
  // os títulos de antes continuam H2
  assert.match(mais, /<h2 class="an__h2">\{\{ a\.fundHeading\[0\] \}\} \{\{ a\.fundHeading\[1\] \}\}<\/h2>/)
  assert.match(mais, /<h2 class="an__h2">\{\{ a\.dividends\.heading\[0\] \}\} \{\{ a\.dividends\.heading\[1\] \}\}<\/h2>/)
  assert.match(mais, /<h2 class="an__h2">O que a Aportou vê\.<\/h2>/)
  assert.match(mais, /<h2 class="an__h2">\{\{ t \}\} no noticiário\.<\/h2>/)
  // a página põe a própria conversa e o topo azul
  assert.match(ler('app/pages/asset/[ticker].vue'), /definePageMeta\(\{\n  azul: true,/)
  // a conversa saiu da página (08/12/2026): o lançador do canto leva o papel e as perguntas prontas
  assert.doesNotMatch(src, /<NuConversa/)
  assert.match(src, /useChatDaPagina\(\(\) => \(\{\n  contexto: \{ rotulo: nome\.value, [^\n]*chat: contexto\.value \},\n  sugestoes: perguntas\.value\.slice\(0, 3\),/)
})
