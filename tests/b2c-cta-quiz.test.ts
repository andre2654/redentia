/**
 * O "Criar conta grátis" e o quiz da assinatura (C1Folha, 07/12/2026).
 *
 * Só o TOPO (a pílula e o botão do header, e o menu) e a calculadora de PREÇO
 * TETO, que o dono pediu para não mexer, continuam abrindo o quiz
 * (/assinar?quiz=1&de=...). Nas páginas de ferramenta (calculadoras, rankings,
 * setores, Tesouro, proventos, quanto rende, a tese) o "Criar conta grátis"
 * abre a FOLHA DE CONTA com o gesto do assunto para o visitante; o quiz só
 * sobra como destino de quem já tem conta (`comConta`). Entrar, Seguir e Criar
 * alerta ficam no /login.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

function semComentarios(src: string): string {
  // A linha // sai antes do bloco: um `calc/*` no comentário de linha não pode
  // engolir o template até o próximo `*/`.
  const semLinha = src.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n')
  return semLinha
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
}

function arquivosVueTs(dir: string): string[] {
  const out: string[] = []
  for (const nome of readdirSync(dir)) {
    const abs = join(dir, nome)
    let st
    try { st = statSync(abs) }
    catch { continue } // arquivo temporário de outro processo, que sumiu no meio da leitura
    if (st.isDirectory()) out.push(...arquivosVueTs(abs))
    else if (/\.(vue|ts)$/.test(nome)) out.push(abs)
  }
  return out
}

/** Destinos de LINK de um CTA cujo rótulo visível é "Criar conta grátis" (o visitante vai direto para lá). */
function linksCriarConta(src: string): string[] {
  const plano = semComentarios(src).replace(/\s+/g, ' ')
  const found: string[] = []
  const res = [
    /label:\s*'Criar conta grátis'\s*,\s*to:\s*'([^']+)'/g,
    /to:\s*'([^']+)'\s*,\s*label:\s*'Criar conta grátis'/g,
    /<(?:NuxtLink|NuBotaoSeta|a)\b[^>]*\b:?to="([^"]+)"[^>]*>\s*Criar conta grátis\s*</g,
  ]
  for (const re of res) {
    for (const m of plano.matchAll(re)) found.push(m[1]!)
  }
  return found
}

/** "Criar conta grátis" que abrem a folha: `{ label, gesto, comConta }` ou o botão com @click. */
function gestosCriarConta(src: string): Array<{ gesto: string; comConta: string | null }> {
  const plano = semComentarios(src).replace(/\s+/g, ' ')
  const found: Array<{ gesto: string; comConta: string | null }> = []
  for (const m of plano.matchAll(/label:\s*'Criar conta grátis'\s*,\s*gesto:\s*'([a-z]+)'(?:\s*,\s*comConta:\s*'([^']+)')?/g)) {
    found.push({ gesto: m[1]!, comConta: m[2] ?? null })
  }
  for (const m of plano.matchAll(/<NuBotaoSeta\b(?:(?!\bto=)[^>])*@click="([^"]+)"[^>]*>\s*Criar conta grátis\s*</g)) {
    found.push({ gesto: m[1]!, comConta: /'(\/assinar\?quiz=1&de=[^']+)'/.exec(m[1]!)?.[1] ?? null })
  }
  return found
}

const QUIZ = /^\/assinar\?quiz=1&de=([a-z0-9-]{1,24})$/

/** Texto visível que não é um link de página pública. */
const SEM_LINK = new Set([
  'app/pages/login.vue',
  'app/components/tese/TeseFecho.vue',
])

/**
 * Quem AINDA leva o visitante ao quiz pelo "Criar conta grátis": o topo e a
 * preço teto (regra do dono) e o modal do resumo da home (não é ferramenta).
 */
const QUIZ_PERMITIDO = new Map([
  // a moldura nova (07/12/2026): o "Criar conta grátis" do topo mora na lateral
  // (MolduraConvite) e no topo azul do Início (HomeAzul), com o mesmo de=topo.
  // O NuHeader ficou no repositório, fora do layout.
  // o Início novo (07/12/2026): no celular o convite "Veja sua carteira" desce para a página
  // (HomeConviteCel, o convite do topo sem a lateral); o fim do filme da faixa abre o quiz com de=filme.
  // as outras calculadoras (CalcPaginaAzul, 07/12/2026): o topo azul leva o mesmo par do topo.
  // a página de ativo (A1Ativo): o topo azul leva o mesmo par Entrar / Criar conta grátis do topo
  // a preço teto (ZPrecoTeto), as páginas por papel e por método e o hub das calculadoras: idem
  ['topo', ['app/components/ativo/topo/TopoAzul.vue', 'app/components/calc/CalcPaginaAzul.vue', 'app/components/calc/CalcPrecoTetoMetodo.vue', 'app/components/calc/CalcPrecoTetoTicker.vue', 'app/components/dividendos/AgendaAzul.vue', 'app/components/dividendos/DividendosTopo.vue', 'app/components/home/HomeAzul.vue', 'app/components/home/HomeConviteCel.vue', 'app/components/moldura/MolduraConvite.vue', 'app/components/nu/NuHeader.vue', 'app/components/ranking/RankAzul.vue', 'app/pages/calculadora/preco-teto/index.vue', 'app/pages/calculadoras.vue']],
  ['filme', ['app/components/home/HomeFilmeCartao.vue']],
  ['topo-mobile', ['app/components/nu/NuHeader.vue']],
  ['menu', ['app/components/nu/topo/NuTopoMenu.vue']],
  ['preco-teto', ['app/pages/calculadora/preco-teto/index.vue']],
  ['briefing', ['app/components/nu/NuBriefingModal.vue']],
])

/** As páginas e peças de ferramenta: nenhum "Criar conta grátis" delas é link para o quiz. */
const FERRAMENTAS = [
  'app/pages/calculadora/acoes.vue',
  'app/pages/calculadora/aposentadoria/index.vue',
  'app/pages/calculadora/aposentadoria/[scenario].vue',
  'app/pages/calculadora/dividend-yield.vue',
  'app/pages/calculadora/imposto-renda.vue',
  'app/pages/calculadora/juros-compostos/index.vue',
  'app/pages/calculadora/juros-compostos/[scenario].vue',
  'app/pages/calculadora/planejamento.vue',
  'app/pages/calculadora/quanto-investir/index.vue',
  'app/pages/calculadora/quanto-investir/[scenario].vue',
  // o hub das calculadoras saiu em 07/12/2026: o "Criar conta grátis" do topo azul
  // é o do topo (de=topo, na lista acima); o do fim segue a folha (veja abaixo)
  // os rankings saíram em 07/12/2026: no desenho novo (R1Rankings) o
  // "Criar conta grátis" é o do topo azul (RankAzul, de=topo, na lista acima)
  'app/pages/setor/index.vue',
  'app/pages/setor/[slug].vue',
  'app/pages/tesouro/index.vue',
  'app/pages/tesouro/[slug].vue',
  'app/components/tese/TeseAtivos.vue',
]

test('a pílula do celular abre o quiz sem crescer o header de 52px', () => {
  const header = ler('app/components/nu/NuHeader.vue')
  const tpl = header.slice(header.indexOf('<template>'), header.lastIndexOf('</template>'))
  assert.match(tpl, /<NuxtLink to="\/login" class="nuh__entrar">Entrar<\/NuxtLink>/)
  assert.match(tpl, /to="\/assinar\?quiz=1&de=topo" variante="carvao" tamanho="p" class="nuh__chamada">Criar conta grátis<\/NuBotaoSeta>/)
  assert.match(tpl, /<NuxtLink to="\/assinar\?quiz=1&de=topo-mobile" class="nuh__pill">Criar conta grátis<\/NuxtLink>/)
  assert.ok(tpl.indexOf('nuh__pill') > tpl.indexOf('nuh__chamada'))
  assert.ok(tpl.indexOf('nuh__pill') < tpl.indexOf('nuh__burger'))
  assert.match(header, /\.nuh__pill \{ display: none; \}/)
  assert.match(header, /\.nuh__pill \{[^}]*height: 32px[^}]*white-space: nowrap[^}]*\}/)
  assert.match(header, /\.nuh__pill \{[^}]*flex: none/)

  const blocos = [...header.matchAll(/@container topo \(max-width: 640px\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]!)
  assert.equal(blocos.length, 2)
  assert.match(blocos[0]!, /\.nuh \{ height: 52px;/)
  assert.match(blocos[0]!, /\.nuh-wrap--shrunk \.nuh \{ height: 46px; \}/)
  assert.match(blocos[0]!, /\.nuh__entrar \{ display: none; \}/)
  assert.match(blocos[1]!, /\.nuh__chamada \{ display: none; \}/)
  assert.match(blocos[1]!, /\.nuh__pill \{ display: inline-flex; \}/)
  assert.doesNotMatch(blocos.join('\n'), /position:\s*(?:fixed|sticky)/)
  assert.equal('topo-mobile'.length <= 24, true)
})

test('nenhum "Criar conta grátis" de ferramenta leva o visitante ao quiz; só o topo e a preço teto', () => {
  const vistos = new Map<string, string[]>()
  for (const abs of arquivosVueTs(join(RAIZ, 'app'))) {
    const rel = relative(RAIZ, abs).replaceAll('\\', '/')
    let src: string
    try { src = readFileSync(abs, 'utf8') }
    catch { continue }
    if (!semComentarios(src).includes('Criar conta grátis')) continue
    const links = linksCriarConta(src)
    const gestos = gestosCriarConta(src)
    if (SEM_LINK.has(rel)) {
      assert.deepEqual(links, [], rel)
      continue
    }
    assert.ok(links.length + gestos.length > 0, rel)
    for (const destino of links) {
      const m = QUIZ.exec(destino)
      assert.ok(m, `${rel}: ${destino}`)
      const lista = vistos.get(m[1]!) ?? []
      lista.push(rel)
      vistos.set(m[1]!, lista)
    }
    // quem abre a folha guarda o quiz só para quem já tem conta, com de= curto
    for (const g of gestos) {
      if (!g.comConta) continue
      const m = QUIZ.exec(g.comConta)
      assert.ok(m, `${rel}: ${g.comConta}`)
    }
  }
  assert.deepEqual([...vistos.keys()].sort(), [...QUIZ_PERMITIDO.keys()].sort())
  for (const [de, arquivos] of QUIZ_PERMITIDO) assert.deepEqual(vistos.get(de), arquivos, de)
})

test('as ferramentas abrem a folha de conta com o gesto do assunto', () => {
  const GESTO: Record<string, string> = {
    'app/pages/setor/index.vue': 'resumo',
    'app/pages/setor/[slug].vue': 'resumo',
    'app/pages/tesouro/index.vue': 'resumo',
    'app/pages/tesouro/[slug].vue': 'resumo',
  }
  for (const rel of FERRAMENTAS) {
    const src = ler(rel)
    assert.deepEqual(linksCriarConta(src), [], rel)
    assert.doesNotMatch(semComentarios(src), /\bto(?::\s*'|=")\/assinar\?quiz=1/, rel)
    const gestos = gestosCriarConta(src)
    assert.ok(gestos.length > 0, rel)
    if (rel.startsWith('app/pages/calculadora/')) {
      for (const g of gestos) assert.equal(g.gesto, 'guardar', rel)
    }
    if (GESTO[rel]) for (const g of gestos) assert.equal(g.gesto, GESTO[rel], rel)
  }
  // as duas faixas da calculadora: a compacta e a do fim guardam a conta da tela
  assert.equal(gestosCriarConta(ler('app/pages/calculadora/imposto-renda.vue')).length, 2)
  assert.equal(gestosCriarConta(ler('app/pages/calculadora/dividend-yield.vue')).length, 2)
  assert.equal(gestosCriarConta(ler('app/pages/calculadora/quanto-investir/[scenario].vue')).length, 1)
  assert.match(ler('app/pages/calculadoras.vue'), /gestos\.pedir\('geral', '\/assinar\?quiz=1&de=calculadoras'\)/)
  // o muro da tese abre a folha com o gesto da tese
  const tese = ler('app/components/tese/TeseAtivos.vue')
  assert.match(tese, /folha\.abrir\(\{ gesto: 'tese', ativos: total\.value \}/)
  assert.match(tese, /@click="abrirTese">Criar conta grátis</)
  // os botões principais aceitam { label; gesto } além de { label; to }
  for (const p of ['app/components/calc/CalcFaixaCta.vue', 'app/components/ranking/MercadoFecho.vue']) {
    const src = ler(p)
    assert.match(src, /\{ label: string; to: string \} \| \{ label: string; gesto: GestoDaPagina; comConta\?: string \}/, p)
    assert.match(src, /if \('gesto' in c\) void gestos\.pedir\(c\.gesto, c\.comConta\)/, p)
  }
  // quem já tem conta segue para o destino de antes; o visitante, a folha
  const folha = ler('app/composables/useCadastroFolha.ts')
  assert.match(folha, /if \(isAuthenticated\.value\) \{\n\s+if \(comConta\) await navigateTo\(comConta\)/)
  // o "Conectar carteira" continua no quiz em toda página: a carteira é de quem assina (veto de
  // 07/12), então a folha de conta grátis não pode prometê-la. O gesto é opt-in e ninguém o passa.
  for (const p of ['app/pages/dividendos/[ticker].vue', 'app/pages/tesouro/tesouro-reserva.vue', 'app/components/quanto-rende/QuantoRendeValor.vue', 'app/components/calc/CalcPrecoTetoTicker.vue', 'app/pages/calculadora/preco-teto/fii.vue']) {
    assert.doesNotMatch(ler(p), /gesto=/, p)
  }
})

test('Entrar, Seguir e Criar alerta continuam no /login, e o topo e a preço teto seguem no quiz', () => {
  const header = ler('app/components/nu/NuHeader.vue')
  const menu = ler('app/components/nu/topo/NuTopoMenu.vue')
  assert.match(header, /<NuxtLink to="\/login" class="nuh__entrar">Entrar<\/NuxtLink>/)
  assert.match(menu, /to="\/login" class="ntn__cta"[^>]*>Entrar<\/NuxtLink>/)
  assert.match(ler('app/components/home/HomeChamada.vue'), /to="\/assinar\?quiz=1&de=home"/)
  assert.match(ler('app/components/nu/topo/NuTopoMenu.vue'), /\/assinar\?quiz=1&de=menu/)
  assert.match(ler('app/pages/calculadora/preco-teto/index.vue'), /to="\/assinar\?quiz=1&de=preco-teto"[^>]*>Criar conta grátis</)
  assert.match(ler('app/components/tese/TeseAtivos.vue'), /:to="loginTo"[^>]*>Já tenho conta/)
  assert.match(ler('app/components/nu/NuBriefingModal.vue'), /:to="loginTo"[^>]*>Já tenho conta/)
  const fecho = ler('app/components/tese/TeseFecho.vue')
  assert.match(fecho, /@click="emit\('acompanhar'\)"/)
  assert.match(fecho, /visitante \? 'Criar conta grátis'/)
  assert.doesNotMatch(semComentarios(fecho), /\/assinar\?quiz=1/)
  const seguir = ler('app/composables/useWatchlist.ts')
  assert.match(seguir, /seguir=1/)
  assert.match(seguir, /alerta: valor\.toFixed\(2\)/)
  assert.match(ler('app/composables/useThesisFollow.ts'), /\/login\?redirect=\$\{encodeURIComponent\(`\/tese\/\$\{s\}`\)\}/)
})
