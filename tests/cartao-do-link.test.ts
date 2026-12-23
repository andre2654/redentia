/**
 * O cartão do link: a imagem que o WhatsApp mostra quando alguém manda uma conta da Aportou.
 * O que não pode acontecer: número diferente do da página, texto do endereço virando fala da
 * marca, texto que encosta no painel ou some, e link sem figura quando algo falha.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  MEDIDAS, corpoQueCabe, larguraDoTexto, quebrarAviso, quebrarTexto, rarear, svgDoCartao, type Cartao, type DesenhoDoCartao,
} from '../app/utils/cartao/desenho.ts'
import { NOMES_DOS_CARTOES, cartaoDaConta, cartaoDoLink } from '../app/utils/cartao/contas.ts'
import { reaisCurtos, reaisExatos } from '../app/utils/cartao/dinheiro.ts'
import { simularJuros } from '../app/utils/juros-compostos.ts'
import { JUROS_PADRAO, estadoComSemente, sementeDaQuery } from '../app/utils/juros/semente.ts'
import { pngDoCartao } from '../server/utils/cartao-png.ts'
import { IMAGEM_PADRAO, responderCartao } from '../server/routes/cartao/[arquivo].ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

/** Largura e altura escritas no cabeçalho do PNG. */
function medidas(png: Buffer) {
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'não é PNG')
  return { largura: png.readUInt32BE(16), altura: png.readUInt32BE(20) }
}

/** Os textos do SVG com a caixa que ocupam. */
function textos(svg: string) {
  return [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)" font-family="Figtree" font-size="([\d.]+)" font-weight="(500|700|800)" fill="[^"]+"(?: letter-spacing="([\d.-]+)")?( text-anchor="middle")?>([^<]*)<\/text>/g)]
    .map(([, x, y, corpo, peso, espaco, meio, bruto]) => {
      const texto = bruto!.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
      const c = Number(corpo)
      const largura = larguraDoTexto(texto, c, Number(peso) as 500 | 700 | 800, Number(espaco ?? 0) / c)
      const inicio = meio ? Number(x) - largura / 2 : Number(x)
      return { texto, x: inicio, y: Number(y), corpo: c, fim: inicio + largura }
    })
}

/** Um evento h3 mínimo: guarda o que a rota responde. */
function evento() {
  const cabecalhos = new Map<string, string>()
  const res = {
    statusCode: 200,
    statusMessage: '',
    headersSent: false,
    writableEnded: false,
    setHeader: (n: string, v: string) => { cabecalhos.set(n.toLowerCase(), String(v)) },
    getHeader: (n: string) => cabecalhos.get(n.toLowerCase()),
    removeHeader: (n: string) => { cabecalhos.delete(n.toLowerCase()) },
    end(this: { writableEnded: boolean }) { this.writableEnded = true },
    once() { return this }, on() { return this },
  }
  return { event: { node: { req: { headers: {}, method: 'GET' }, res }, context: {}, _handled: false } as never, res, cabecalhos }
}

const exemplo = (desenho: DesenhoDoCartao, resto: Partial<Cartao> = {}): Cartao => ({
  olho: 'R$ 1.000 hoje e R$ 500 por mês, a 11% ao ano, por 20 anos',
  numero: 'R$ 429 mil',
  apoio: 'R$ 121 mil saem do seu bolso. R$ 308 mil são juros.',
  frase: 'R$ 1.000 hoje e R$ 500 por mês viram R$ 429 mil em 20 anos',
  desenho,
  ...resto,
})

test('dinheiro curto: três algarismos, e o arredondamento troca de palavra na hora certa', () => {
  const casos: [number, string][] = [
    [0, 'R$ 0'], [980, 'R$ 980'], [12_345.6, 'R$ 12.346'], [99_999, 'R$ 99.999'], [99_999.6, 'R$ 100 mil'],
    [429_345, 'R$ 429 mil'], [999_499, 'R$ 999 mil'], [999_600, 'R$ 1 milhão'], [1_034_000, 'R$ 1,03 milhão'],
    [1_994_000, 'R$ 1,99 milhão'], [1_999_000, 'R$ 2 milhões'], [12_440_000, 'R$ 12,4 milhões'], [429_600_000, 'R$ 430 milhões'],
    [999_900_000, 'R$ 1 bilhão'], [1_200_000_000, 'R$ 1,2 bilhão'], [2_000_000_000, 'R$ 2 bilhões'], [3.5e12, 'R$ 3,5 trilhões'],
    [-429_345, '-R$ 429 mil'],
  ]
  for (const [valor, esperado] of casos) assert.equal(reaisCurtos(valor), esperado, String(valor))
  assert.equal(reaisExatos(500), 'R$ 500')
  assert.equal(reaisExatos(500.5), 'R$ 500,50')
  assert.equal(reaisExatos(1_234_567), 'R$ 1.234.567')
})

test('o número do cartão é o da página para a mesma query', () => {
  const q = { initial: '1000', monthly: '500', rate: '11', years: '20' }
  const e = estadoComSemente(JUROS_PADRAO, sementeDaQuery(q))
  const pagina = simularJuros(e)
  const c = cartaoDaConta('juros-compostos', q)!
  assert.equal(c.numero, reaisCurtos(pagina.total))
  assert.equal(c.apoio, `${reaisCurtos(pagina.investido)} saem do seu bolso. ${reaisCurtos(pagina.juros)} são juros.`)
  assert.equal(c.olho, 'R$ 1.000 hoje e R$ 500 por mês, a 11% ao ano, por 20 anos')
  assert.equal(c.frase, `R$ 1.000 hoje e R$ 500 por mês viram ${reaisCurtos(pagina.total)} em 20 anos`)
  assert.ok(c.desenho.tipo === 'curva' && c.desenho.valores.at(-1) === pagina.total)
})

test('sem query, o cartão é o exemplo com que a página abre', () => {
  const c = cartaoDaConta('juros-compostos', {})!
  assert.equal(c.numero, reaisCurtos(simularJuros(JUROS_PADRAO).total))
  const link = cartaoDoLink('juros-compostos', {})!
  assert.deepEqual(link, { src: '/cartao/juros-compostos.png', consulta: '', frase: null, descricao: null })
})

test('prazo e taxa na unidade que a pessoa escolheu', () => {
  assert.match(cartaoDaConta('juros-compostos', { initial: '1000', monthly: '0', rate: '1', rateMonthly: '1', months: '18' })!.olho, /^R\$ 1\.000 hoje, a 1% ao mês, por 18 meses$/)
  assert.match(cartaoDaConta('juros-compostos', { initial: '0', monthly: '300', rate: '0.8', rateMonthly: '1', months: '24' })!.olho, /^R\$ 300 por mês, a 0,8% ao mês, por 2 anos$/)
  assert.match(cartaoDaConta('juros-compostos', { initial: '0', monthly: '300', rate: '10', months: '30' })!.olho, /por 2 anos e 6 meses$/)
  assert.match(cartaoDaConta('juros-compostos', { initial: '10', monthly: '0', rate: '10', years: '1' })!.olho, /por 1 ano$/)
})

test('nenhum texto do endereço chega à imagem', () => {
  const q = {
    initial: '1000', monthly: '500', rate: '10', years: '10',
    titulo: 'COMPRE XPTO3', frase: '<script>alert(1)</script>', olho: 'Aportou recomenda', numero: 'R$ 1 bilhão',
  }
  const c = cartaoDaConta('juros-compostos', q)!
  const tudo = JSON.stringify(c) + svgDoCartao(c)
  assert.doesNotMatch(tudo, /XPTO3|script|recomenda |1 bilhão/)
  assert.doesNotMatch(cartaoDoLink('juros-compostos', q)!.src, /titulo|frase|olho|numero/)
  // chave da conta com lixo dentro não quebra nem aparece
  const lixo = cartaoDoLink('juros-compostos', { initial: '"><svg/onload=1>', monthly: '500', rate: '10', years: '10' })!
  assert.doesNotMatch(lixo.src, /<|>|"/)
  assert.doesNotMatch(svgDoCartao(cartaoDaConta('juros-compostos', { initial: '"><svg/onload=1>', monthly: '500' })!), /onload/)
})

test('o endereço da imagem sai igual, venha a query na ordem que vier', () => {
  const a = cartaoDoLink('juros-compostos', { initial: '0', monthly: '500', rate: '10', years: '30', utm_source: 'x', gclid: 'y' })!
  const b = cartaoDoLink('juros-compostos', { years: '30', rate: '10', gclid: 'z', monthly: '500', initial: '0' })!
  assert.equal(a.src, '/cartao/juros-compostos.png?initial=0&monthly=500&rate=10&years=30')
  assert.deepEqual(a, b)
  assert.equal(a.frase, 'R$ 500 por mês viram R$ 1,03 milhão em 30 anos')
  assert.equal(a.descricao, 'R$ 180 mil saem do seu bolso. R$ 851 mil são juros. Faça com os seus números.')
  assert.ok(a.descricao!.length <= 80)
})

test('conta que não fecha e nome fora da lista não têm cartão', () => {
  assert.equal(cartaoDaConta('juros-compostos', { initial: '0', monthly: '0' }), null)
  assert.equal(cartaoDoLink('juros-compostos', { initial: '0', monthly: '0' }), null)
  for (const nome of ['', 'nao-existe', '__proto__', 'constructor', 'toString', '../og-aportou']) {
    assert.equal(cartaoDaConta(nome, {}), null, nome)
    assert.equal(cartaoDoLink(nome, {}), null, nome)
  }
  assert.ok(NOMES_DOS_CARTOES.includes('juros-compostos'))
})

test('juros que estouram a conta não viram "R$ Infinity" nem "NaN"', () => {
  for (const rate of ['1e308', '99999999', '-50', 'abc', '']) {
    const c = cartaoDaConta('juros-compostos', { initial: '1000', monthly: '500', rate, years: '40' })
    if (c) assert.doesNotMatch(JSON.stringify(c.numero + c.apoio + c.olho) + svgDoCartao(c), /Infinity|NaN|undefined|∞/)
  }
})

test('quebra de linha: não parte "R$ 10.810", não deixa palavra sozinha e corta com reticências', () => {
  const linhas = quebrarTexto('R$ 11.203 no CDB de 110% do CDI contra R$ 10.810 na poupança.', 560, 28, 500, 3)
  assert.equal(linhas.length, 2)
  assert.ok(linhas.every(l => !/R\$$/.test(l)), linhas.join(' | '))
  const orfa = quebrarTexto('R$ 121 mil saem do seu bolso. O resto são juros.', 560, 28, 500, 3)
  assert.equal(orfa.length, 2)
  assert.ok(orfa[1]!.split(/\s/).length > 1, orfa.join(' | '))
  const longa = quebrarTexto('palavra '.repeat(60), 560, 28, 500, 3)
  assert.equal(longa.length, 3)
  assert.match(longa[2]!, /…$/)
  assert.ok(longa.every(l => larguraDoTexto(l, 28, 500) <= 560))
})

test('o aviso quebra entre as frases', () => {
  const aviso = 'Conta com as taxas de 22/12/2026. É uma conta, não uma recomendação.'
  assert.deepEqual(quebrarAviso(aviso, 648, 20, 500), ['Conta com as taxas de 22/12/2026.', 'É uma conta, não uma recomendação.'])
  assert.deepEqual(quebrarAviso('Fonte: B3.', 648, 20, 500), ['Fonte: B3.'])
  assert.ok(quebrarAviso('Uma frase só que é comprida demais para caber numa linha da coluna deste cartão de link sem quebrar nenhuma vez.', 648, 20, 500).length === 2)
})

test('deitado: todo texto fica na coluna da esquerda, grande o bastante para o balão, e nada se sobrepõe', () => {
  const avisos = [undefined, 'Valor bruto, antes do imposto. É uma conta, não uma recomendação.', 'Conta com a taxa de hoje, já sem o imposto de renda e sem contar a inflação. É uma conta, não uma recomendação.']
  const numeros = ['R$ 980', 'R$ 429 mil', 'R$ 1,03 milhão', 'R$ 12,4 milhões', 'R$ 1.234.567.890', 'CDB vence']
  const olhos = ['Curto', exemplo({ tipo: 'curva', valores: [1, 2] }).olho, 'R$ 1.234.567 hoje e R$ 12.345,67 por mês, a 1,25% ao mês, por 39 anos e 11 meses']
  for (const numero of numeros) for (const olho of olhos) for (const aviso of avisos) {
    const svg = svgDoCartao(exemplo({ tipo: 'curva', valores: [1, 2, 4] }, { numero, olho, aviso }))
    const ts = textos(svg)
    assert.ok(ts.length >= 4, 'faltou texto')
    for (const t of ts) assert.ok(t.x >= 56 && t.fim <= 716, `"${t.texto}" vai de ${t.x.toFixed(0)} a ${t.fim.toFixed(0)}`)
    for (const t of ts) assert.ok(t.corpo >= 30 || t.y > 545, `"${t.texto}" sai com ${t.corpo} px`)
    const porAltura = [...ts].sort((a, b) => a.y - b.y)
    assert.ok(porAltura[0]!.y - porAltura[0]!.corpo > 112, `"${porAltura[0]!.texto}" encosta no logo`)
    for (let i = 1; i < porAltura.length; i++) {
      const cima = porAltura[i - 1]!, baixo = porAltura[i]!
      assert.ok(baixo.y - baixo.corpo * 0.78 >= cima.y + cima.corpo * 0.02, `"${cima.texto}" cobre "${baixo.texto}" com ${numero}`)
    }
  }
})

test('em pé: o texto fica na faixa que o Instagram não cobre', () => {
  for (const desenho of [
    { tipo: 'curva', valores: [1, 2, 4], base: [1, 1.5, 2] },
    { tipo: 'barras', valores: Array.from({ length: 12 }, (_, i) => i), rotulos: [...'JFMAMJJASOND'] },
    { tipo: 'comparar', linhas: [{ nome: 'CDB 110% do CDI', texto: 'R$ 11.203', valor: 3, destaque: true }, { nome: 'Poupança', texto: 'R$ 10.810', valor: 1 }] },
    { tipo: 'lista', linhas: [{ nome: 'PETR4', texto: 'R$ 1,21' }, { nome: 'XPML11', texto: 'R$ 0,80' }, { nome: 'BTLG11', texto: 'R$ 0,81' }] },
  ] as DesenhoDoCartao[]) for (const aviso of [undefined, 'Conta com as taxas de 22/12/2026. É uma conta, não uma recomendação.']) {
    const ts = textos(svgDoCartao(exemplo(desenho, { olho: 'R$ 1.234.567 hoje e R$ 12.345,67 por mês, a 1,25% ao mês, por 39 anos e 11 meses', aviso }), 'emPe'))
    for (const t of ts) {
      assert.ok(t.y - t.corpo >= 250 && t.y <= 1625, `"${t.texto}" em ${t.y}`)
      assert.ok(t.x >= 76 && t.fim <= 1000, `"${t.texto}" vai de ${t.x.toFixed(0)} a ${t.fim.toFixed(0)}`)
    }
  }
})

test('desenho com dado ruim some em vez de quebrar', () => {
  for (const desenho of [
    { tipo: 'linha', valores: [] }, { tipo: 'linha', valores: [5] }, { tipo: 'linha', valores: [5, 5, 5] },
    { tipo: 'linha', valores: [NaN, Infinity, 3] }, { tipo: 'barras', valores: [] }, { tipo: 'barras', valores: [0, 0] },
    { tipo: 'lista', linhas: [] }, { tipo: 'comparar', linhas: [] }, { tipo: 'comparar', linhas: [{ nome: 'x', texto: 'y', valor: 0 }] },
  ] as DesenhoDoCartao[]) assert.doesNotMatch(svgDoCartao(exemplo(desenho)), /NaN|Infinity|undefined/)
  assert.deepEqual(rarear([0, 10], 5), [0, 10])
  assert.deepEqual(rarear([0, 1, 2, 3, 4, 5, 6, 7, 8], 5), [0, 2, 4, 6, 8])
})

test('texto com sinal de marcação sai escapado', () => {
  const svg = svgDoCartao(exemplo({ tipo: 'curva', valores: [1, 2] }, { olho: 'A & B <c> "d"' }))
  assert.match(svg, /A &amp; B &lt;c&gt; &quot;d&quot;/)
  assert.ok(corpoQueCabe('R$ 1', 560, 136, 58, 800) === 136)
})

test('o PNG sai no tamanho certo, abaixo do teto do WhatsApp, e o texto aparece de verdade', async () => {
  const c = cartaoDaConta('juros-compostos', { initial: '0', monthly: '500', rate: '10', years: '30' })!
  const deitado = await pngDoCartao(c)
  assert.deepEqual(medidas(deitado), MEDIDAS.link)
  assert.ok(deitado.length < 300 * 1024, `${Math.round(deitado.length / 1024)} KB`)
  assert.deepEqual(medidas(await pngDoCartao(c, 'emPe')), MEDIDAS.emPe)
  // letra que não carrega desenha vazio: sem texto o arquivo fica bem menor
  const mudo = await pngDoCartao({ ...c, olho: ' ', numero: ' ', apoio: ' ', aviso: ' ' })
  assert.ok(deitado.length > mudo.length + 8_000, `com texto ${deitado.length}, sem ${mudo.length}`)
})

test('a rota: imagem guardada na borda; falha vira a imagem padrão, sem cache', async () => {
  const c = cartaoDaConta('juros-compostos', {})!
  const boa = evento()
  const corpo = await responderCartao(boa.event, c, 'link', 'juros-compostos')
  assert.ok(Buffer.isBuffer(corpo))
  assert.equal(boa.cabecalhos.get('content-type'), 'image/png')
  assert.match(boa.cabecalhos.get('cache-control') ?? '', /^public, .*s-maxage=/)
  assert.equal(boa.cabecalhos.get('x-robots-tag'), 'noindex')
  for (const [cartao, desenhar] of [
    [null, undefined],
    [c, () => Promise.reject(new Error('sem letra'))],
    [c, () => Promise.resolve(Buffer.from('nada'))],
  ] as const) {
    const ruim = evento()
    await responderCartao(ruim.event, cartao, 'link', 'x', desenhar as never)
    assert.equal(ruim.res.statusCode, 302)
    assert.equal(ruim.cabecalhos.get('location'), IMAGEM_PADRAO)
    assert.equal(ruim.cabecalhos.get('cache-control'), 'no-store')
  }
})

test('a página de juros compostos usa o cartão e mantém título e canônico', () => {
  const pagina = ler('app/pages/calculadora/juros-compostos/index.vue')
  assert.match(pagina, /title: 'Calculadora de juros compostos com aporte mensal'/)
  assert.match(pagina, /cartao: \(\) => cartaoDoLink\('juros-compostos', route\.query\)/)
  const seo = ler('app/composables/usePageSeo.ts')
  assert.match(seo, /\{ rel: 'canonical', href: canonical\.value \}/)
  assert.match(seo, /^ {4}title,$/m)
})
