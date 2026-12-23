/**
 * O horizonte da carteira (12/11/2026): o gráfico da rentabilidade do topo da
 * /carteira ligado ao leque do motor, com o zoom que afasta o fim da janela
 * quando o ponteiro (ou o dedo) vai para a direita. Os casos travam a conta
 * (um eixo de tempo só, a mesma escala para o passado e o futuro, o domínio do
 * que está à vista, a leitura do mês sob o ponteiro) e o que as peças prometem:
 * o gráfico de antes sem o futuro, um pedido só do motor por página, o R$
 * escondido com o olho fechado, o teclado e o movimento reduzido.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createSSRApp, h, ref } from 'vue'
import { renderToString, type SSRContext } from 'vue/server-renderer'
import { globais, urlDe } from './montar-sfc.ts'
import {
  DESENHAR_EM_MS, LEQUE_CABE_EM, MES_EM_MS, NASCER_EM_MS, PASSADO_EM_REPOUSO, TETO_DE_SEGMENTOS, alfaDosCaminhos, caixaNoDominio, daquiAQuanto, desenhadoEm,
  dominioDoHorizonte, extremosDoLeque, futuroAVista, lequeDoConvite, mesSobOPonteiro, mesesDoPassado, nasceEm, nascidosEm, ondeFicaHoje, ondeFicaOMes,
  quantisNoMes, quantosCaminhosCabem, zoomDoPonteiro,
} from '../app/utils/horizonteDaCarteira.ts'
import { lequeDeExemplo } from '../app/utils/futuro.ts'

const ler = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const perto = (a: number, b: number, folga = 1e-9) => assert.ok(Math.abs(a - b) <= folga, `${a} ≈ ${b}`)
const HORIZONTE = 60
const leque = lequeDeExemplo(5) // parte de 100 e vai a 60 meses

test('o passado: os meses entre o primeiro e o último ponto da linha', () => {
  perto(mesesDoPassado([{ t: '2025-11-06' }, { t: '2026-05-06' }, { t: '2026-11-06' }]), 365 / 30.4375, 1e-6)
  assert.equal(MES_EM_MS, 30.4375 * 86_400_000)
  assert.equal(mesesDoPassado([{ t: '2026-11-06' }]), 0)
  assert.equal(mesesDoPassado([]), 0)
  assert.equal(mesesDoPassado([{ t: 'x' }, { t: 'y' }]), 0)
})

test('em repouso o passado ocupa 70% e o futuro aparece na mesma escala; no fim do arrasto, a janela vai ao horizonte', () => {
  assert.equal(PASSADO_EM_REPOUSO, 0.7)
  for (const p of [1, 6, 12, 18.2]) {
    // repouso: hoje a 70% da largura, e o futuro à vista é o que cabe nos 30% na escala do passado
    perto(ondeFicaHoje(0, p, HORIZONTE), 0.7)
    perto(futuroAVista(0, p, HORIZONTE), (p * 0.3) / 0.7)
    // fim do arrasto: o horizonte inteiro, e o passado no tamanho que ele tem nessa escala
    perto(futuroAVista(1, p, HORIZONTE), HORIZONTE)
    perto(ondeFicaHoje(1, p, HORIZONTE), p / (p + HORIZONTE))
    // no meio, progressão geométrica: cada meio arrasto multiplica o futuro pelo mesmo tanto
    const [f0, fm, f1] = [0, 0.5, 1].map((z) => futuroAVista(z, p, HORIZONTE))
    perto(fm! / f0!, f1! / fm!, 1e-9)
    // e o zoom nunca volta: mais arrasto, mais futuro e hoje mais à esquerda
    let antes = -1
    for (let z = 0; z <= 1.0001; z += 0.05) { const f = futuroAVista(z, p, HORIZONTE); assert.ok(f > antes); antes = f }
  }
  // um passado tão comprido que o repouso já mostraria mais que o horizonte: o futuro à vista para no horizonte
  perto(futuroAVista(0, 200, HORIZONTE), HORIZONTE)
  // sem passado ou sem horizonte não há o que abrir
  assert.equal(futuroAVista(0.5, 0, HORIZONTE), 0)
  assert.equal(futuroAVista(0.5, 12, 0), 0)
  assert.equal(ondeFicaHoje(0.5, 0, HORIZONTE), 1)
  // o zoom fora de 0 a 1 é cortado
  perto(futuroAVista(-1, 12, HORIZONTE), futuroAVista(0, 12, HORIZONTE))
  perto(futuroAVista(3, 12, HORIZONTE), HORIZONTE)
})

test('o ponteiro: sobre o passado nada muda; do hoje de repouso à beira, o zoom vai de 0 a 1 e o mês só cresce', () => {
  assert.deepEqual([0, 0.35, 0.7].map((u) => zoomDoPonteiro(u)), [0, 0, 0])
  perto(zoomDoPonteiro(0.85), 0.5)
  assert.deepEqual([1, 1.4].map((u) => zoomDoPonteiro(u)), [1, 1])
  // sobre o passado não há mês do futuro
  assert.equal(mesSobOPonteiro(0.4, 0, 12, HORIZONTE), null)
  assert.equal(mesSobOPonteiro(0.7, 0, 12, HORIZONTE), null)
  // do hoje à beira direita: o mês cresce sempre e chega ao horizonte na beira
  let antes = 0
  for (let i = 1; i <= 60; i++) {
    const u = 0.7 + (0.3 * i) / 60
    const m = mesSobOPonteiro(u, zoomDoPonteiro(u), 12, HORIZONTE)!
    assert.ok(m > antes, `u ${u}: ${m} > ${antes}`)
    assert.ok(m <= HORIZONTE + 1e-9)
    antes = m
  }
  perto(mesSobOPonteiro(1, 1, 12, HORIZONTE)!, HORIZONTE)
  // a leitura fica onde o ponteiro está: o mês lido cai de volta no mesmo lugar da largura
  for (const [u, z] of [[0.75, 0.1], [0.9, 0.66], [0.5, 0.8], [0.99, 1]] as const) {
    const m = mesSobOPonteiro(u, z, 12, HORIZONTE)!
    perto(ondeFicaOMes(m, z, 12, HORIZONTE), u, 1e-9)
  }
  // o fim do horizonte fica fora da janela em repouso e na beira com o horizonte aberto
  assert.ok(ondeFicaOMes(HORIZONTE, 0, 12, HORIZONTE) > 1)
  perto(ondeFicaOMes(HORIZONTE, 1, 12, HORIZONTE), 1)
  perto(ondeFicaOMes(0, 0.4, 12, HORIZONTE), ondeFicaHoje(0.4, 12, HORIZONTE))
})

test('os quantis do motor num mês fracionário e os extremos do leque até ele', () => {
  const s = leque.series
  assert.deepEqual(quantisNoMes(s, 0), { p10: 100, p25: 100, p50: 100, p75: 100, p90: 100 })
  const meio = quantisNoMes(s, 17.5)!
  for (const q of ['p10', 'p25', 'p50', 'p75', 'p90'] as const) perto(meio[q], (s[17]![q] + s[18]![q]) / 2, 1e-9)
  // fora da série, a ponta
  assert.deepEqual(quantisNoMes(s, 999), quantisNoMes(s, 60))
  assert.deepEqual(quantisNoMes(s, -3), quantisNoMes(s, 0))
  assert.equal(quantisNoMes([], 3), null)
  // os extremos até o mês 24: o maior p90, o maior p50 e o menor p10 do caminho todo até ali (o p10 afunda antes de subir)
  const ex = extremosDoLeque(s, 24)!
  assert.equal(ex.p90, Math.max(...s.slice(0, 25).map((p) => p.p90)))
  assert.equal(ex.p50, Math.max(...s.slice(0, 25).map((p) => p.p50)))
  assert.equal(ex.p10, Math.min(...s.slice(0, 25).map((p) => p.p10)))
  assert.ok(ex.p10 < 100 && ex.p90 > ex.p50 && ex.p50 > 100)
})

test('o domínio à vista: em repouso é o do passado (com o mais provável cabendo); no arrasto, o leque inteiro do trecho', () => {
  const passado = { lo: 98, hi: 120 }
  const hoje = 117
  const base = leque.series[0]!.p50
  const emIndice = (v: number) => (hoje * v) / base
  // repouso (12 meses de passado, uns 5 de futuro): o chão é o do passado; o teto sobe só o bastante para o mais provável
  const f0 = futuroAVista(0, 12, HORIZONTE)
  const repouso = dominioDoHorizonte(passado, leque.series, hoje, base, f0, 0)
  assert.equal(repouso.lo, 98)
  assert.ok(repouso.hi >= emIndice(quantisNoMes(leque.series, f0)!.p50))
  assert.ok(repouso.hi < emIndice(quantisNoMes(leque.series, f0)!.p90), 'em repouso a faixa de cima ainda passa do teto: é o convite')
  // um passado alto o bastante não muda nada em repouso
  assert.deepEqual(dominioDoHorizonte({ lo: 98, hi: 200 }, leque.series, hoje, base, f0, 0), { lo: 98, hi: 200 })
  // do começo do arrasto em diante o leque do trecho à vista cabe inteiro, com folga
  for (const z of [LEQUE_CABE_EM, 0.5, 1]) {
    const f = futuroAVista(z, 12, HORIZONTE)
    const d = dominioDoHorizonte(passado, leque.series, hoje, base, f, z)
    const ex = extremosDoLeque(leque.series, f)!
    assert.ok(d.hi > emIndice(ex.p90) && d.lo < emIndice(ex.p10) && d.lo <= passado.lo, `z ${z}`)
  }
  // e o domínio só abre: mais zoom, teto mais alto
  let teto = 0
  for (let z = 0; z <= 1.0001; z += 0.02) {
    const d = dominioDoHorizonte(passado, leque.series, hoje, base, futuroAVista(z, 12, HORIZONTE), z)
    assert.ok(d.hi >= teto - 1e-9, `z ${z}`)
    teto = d.hi
  }
  // sem leque, ou com a base ou o índice de hoje sem sentido, fica o do passado
  assert.equal(dominioDoHorizonte(passado, [], hoje, base, 5, 0.5), passado)
  assert.equal(dominioDoHorizonte(passado, leque.series, hoje, 0, 5, 0.5), passado)
  assert.equal(dominioDoHorizonte(passado, leque.series, 0, base, 5, 0.5), passado)
})

test('a faixa da leitura: com o leque à vista, o maior p90 do trecho fica dela para baixo; em repouso nada muda', () => {
  const passado = { lo: 98, hi: 120 }
  const hoje = 117
  const base = leque.series[0]!.p50
  const emIndice = (v: number) => (hoje * v) / base
  /** onde um valor cai na altura, de 0 (em cima) a 1 */
  const alturaDe = (d: { lo: number; hi: number }, v: number) => (d.hi - emIndice(v)) / (d.hi - d.lo)
  for (const z of [LEQUE_CABE_EM, 0.5, 1]) {
    const f = futuroAVista(z, 12, HORIZONTE)
    const ex = extremosDoLeque(leque.series, f)!
    const sem = dominioDoHorizonte(passado, leque.series, hoje, base, f, z)
    // 48px num desenho de 592 (o computador) e num de 321 (o celular)
    for (const faixa of [48 / 592, 48 / 321]) {
      const d = dominioDoHorizonte(passado, leque.series, hoje, base, f, z, faixa)
      assert.ok(alturaDe(d, ex.p90) >= faixa - 1e-9, `z ${z}, faixa ${faixa}: o p90 fica abaixo da faixa`)
      assert.equal(d.lo, sem.lo, 'o chão não muda')
      assert.ok(d.hi >= sem.hi - 1e-9, 'o teto só sobe')
    }
    // a faixa que a folga do leque já dá não muda nada
    assert.deepEqual(dominioDoHorizonte(passado, leque.series, hoje, base, f, z, 0.01), sem)
    assert.deepEqual(dominioDoHorizonte(passado, leque.series, hoje, base, f, z, 0), sem)
  }
  // em repouso o domínio é o do passado, com ou sem a faixa (ela entra junto com o leque)
  const f0 = futuroAVista(0, 12, HORIZONTE)
  assert.deepEqual(dominioDoHorizonte(passado, leque.series, hoje, base, f0, 0, 48 / 321), dominioDoHorizonte(passado, leque.series, hoje, base, f0, 0))
  // um passado mais alto que o leque já deixa o p90 longe do teto: a faixa não mexe
  const alto = { lo: 98, hi: 1000 }
  const f1 = futuroAVista(1, 12, HORIZONTE)
  assert.deepEqual(dominioDoHorizonte(alto, leque.series, hoje, base, f1, 1, 48 / 592), dominioDoHorizonte(alto, leque.series, hoje, base, f1, 1))
  // um desenho baixo demais não vira só faixa: ela para em 30% da altura
  const baixo = dominioDoHorizonte(passado, leque.series, hoje, base, f1, 1, 0.9)
  const ex1 = extremosDoLeque(leque.series, f1)!
  assert.ok(Math.abs(alturaDe(baixo, ex1.p90) - 0.3) < 1e-9)
})

test('a caixa de cada desenho dentro do domínio à vista, e o tempo em palavras', () => {
  assert.deepEqual(caixaNoDominio({ lo: 98, hi: 120 }, { lo: 98, hi: 120 }), { topo: 0, altura: 1 })
  // o passado no pé do desenho quando o leque abre: metade da altura, a metade de baixo
  assert.deepEqual(caixaNoDominio({ lo: 100, hi: 120 }, { lo: 100, hi: 140 }), { topo: 0.5, altura: 0.5 })
  // o leque maior que a janela: a caixa passa dos limites (a janela corta)
  const c = caixaNoDominio({ lo: 90, hi: 260 }, { lo: 100, hi: 140 })
  assert.ok(c.topo < 0 && c.altura > 1)
  assert.deepEqual(caixaNoDominio({ lo: 1, hi: 2 }, { lo: 5, hi: 5 }), { topo: 0, altura: 1 })
  assert.deepEqual([0.2, 5.1, 12, 18, 23.6, 45, 60].map(daquiAQuanto), ['em 1 mês', 'em 5 meses', 'em 1 ano', 'em 1 ano e 6 meses', 'em 2 anos', 'em 3 anos e 9 meses', 'em 5 anos'])
})

test('a abertura: os caminhos nascem um a um, devagar no começo e cada vez mais depressa, até os 2.000', () => {
  const N = 2000
  assert.equal(NASCER_EM_MS, 4200)
  // o primeiro nasce na hora; o segundo, 0,38 s depois; o décimo, a 1,3 s; o centésimo, a 2,5 s; o último, no fim
  assert.deepEqual([0, 1, 2, 9, 99, 999, 1999].map((k) => Math.round(nasceEm(k, N))), [0, 383, 607, 1272, 2545, 3817, 4200])
  // os intervalos só encolhem: cada caminho chega mais perto do anterior
  let intervalo = Infinity
  for (let k = 1; k < N; k++) {
    const d = nasceEm(k, N) - nasceEm(k - 1, N)
    assert.ok(d > 0 && d < intervalo, `caminho ${k}`)
    intervalo = d
  }
  // o total nascido: 1 no começo, o dobro a cada mesmo intervalo, todos no fim (e nunca mais que todos)
  assert.equal(nascidosEm(0, N), 1)
  assert.equal(nascidosEm(-50, N), 1)
  const passo = nasceEm(1, N)
  for (const k of [1, 2, 3, 6]) perto(nascidosEm(passo * k, N), 2 ** k, 1e-6)
  assert.equal(nascidosEm(NASCER_EM_MS, N), N)
  assert.equal(nascidosEm(NASCER_EM_MS * 3, N), N)
  assert.equal(nascidosEm(1000, 0), 0)
  assert.equal(nascidosEm(1000, 1), 1)
  // a conta bate com a agenda: no instante em que o caminho k nasce, k + 1 nasceram
  for (const k of [1, 7, 150, 1500]) perto(nascidosEm(nasceEm(k, N), N), k + 1, 1e-6)
  // os primeiros se desenham de hoje até a beira em 0,42 s; quando os nascimentos apertam, no intervalo até o seguinte
  assert.equal(DESENHAR_EM_MS, 420)
  assert.equal(desenhadoEm(0, 0, N), 0)
  perto(desenhadoEm(0, 210, N), 0.5)
  assert.equal(desenhadoEm(0, 420, N), 1)
  assert.equal(desenhadoEm(3, nasceEm(3, N) - 1, N), 0)
  assert.equal(desenhadoEm(500, nasceEm(500, N) + 16, N), 1) // no meio da enchente, um quadro basta
  // quantos caminhos o leque desenha: todos em repouso, uma amostra com o horizonte aberto (o teto de segmentos por quadro)
  assert.equal(TETO_DE_SEGMENTOS, 16_000)
  assert.deepEqual([5.1, 12, 30, 60].map((f) => quantosCaminhosCabem(N, f)), [2000, 1142, 500, 258])
  assert.equal(quantosCaminhosCabem(40, 60), 40)
  assert.equal(quantosCaminhosCabem(0, 60), 0)
  // e o peso de cada um: forte sozinho, leve entre 2.000; o produto (quantos × opacidade) só cresce, o leque nunca rareia
  assert.deepEqual([1, 10, 100, 2000].map((q) => Math.round(alfaDosCaminhos(q) * 1000) / 1000), [0.62, 0.62, 0.26, 0.058])
  let peso = 0
  for (let q = 1; q <= N; q += 7) { const w = q * alfaDosCaminhos(q); assert.ok(w >= peso); peso = w }
})

test('as peças: o gráfico de antes por dentro, um pedido só do motor, o olho, o teclado e o movimento reduzido', () => {
  const peca = ler('app/components/carteira/visao/CarteiraHorizonte.vue')
  // o passado é o AtivoGrafico de sempre, com as mesmas props do topo
  assert.match(peca, /<AtivoGrafico :ativo="linha" :ibov="comparada" ticker="Você" rotulo-hoje="Você no período" :atual="atual" unidade="%" comparacao="CDI" tom="luz" :rotulo="rotulo" \/>/)
  // sem o futuro, hoje fica na beira (o gráfico na largura toda) e o ponteiro não mexe em nada
  assert.match(peca, /const presenca = computed\(\(\) => \(temFuturo\.value \? 1 : 0\)\)/)
  assert.match(peca, /const hoje = computed\(\(\) => 1 \+ \(ondeFicaHoje\(z\.value, passado\.value, horizonte\.value\) - 1\) \* presenca\.value\)/)
  assert.match(peca, /if \(!temFuturo\.value \|\| chegando\.value \|\| medindo\) return/)
  // a medida do gráfico (o botão do mouse apertado sobre o passado) não abre o horizonte
  assert.match(peca, /medindo = !!\(e\.target as HTMLElement \| null\)\?\.closest\('\.cho__passado'\) && z\.value < 0\.002/)
  // o olho fechado: o R$ some da leitura e do convite; o % fica
  assert.match(peca, /texto: props\.mascarado \? pctAtivo\(pctSobreHoje\(v\)\) : brlDoLeque\(v\)/)
  assert.match(peca, /valor: props\.mascarado \? pctAtivo\(p\) : brlDoLeque\(q\.p50\),/)
  // a leitura do futuro: os três caminhos REAIS do mês (p90, p50, p10), acesos na tela, com o valor de cada um ao lado da mira
  assert.match(peca, /Array\.from\(\{ length: c\.pontos \}, \(_, t\) => caminhosDoMes\(c, serie\.value, t\)\)/)
  for (const nome of ['se for bem', 'o mais provável', 'se for mal']) assert.ok(peca.includes(`nome: '${nome}'`), nome)
  assert.match(peca, /const naDireita = esquerda < cabe && \(direita >= cabe \|\| direita > esquerda\)/)
  // sem lugar para o rótulo inteiro de nenhum dos lados, fica só o valor (em R$ ele passava da beira do cartão)
  assert.match(peca, /const curto = esquerda < cabe && direita < cabe\n/)
  assert.match(peca, /'cho__rotulo--curto': leitura\.curto \}\]"/)
  assert.match(peca, /\n\.cho__rotulo--curto span \{ display: none; \}/)
  // a faixa da leitura (12/11/2026): o alto do desenho é do mês e, com o horizonte aberto, do botão de voltar. O leque
  // fica dela para baixo, as etiquetas começam depois dela e os pontos não entram nela nem saem da caixa
  assert.match(peca, /const FAIXA_DA_LEITURA = 48\nconst TOPO_DAS_ETIQUETAS = 54\n/)
  assert.match(peca, /const faixa = alturaDoDesenho\.value > 0 \? FAIXA_DA_LEITURA \/ alturaDoDesenho\.value : 0\n\s+return temFuturo\.value \? dominioDoHorizonte\(p, serie\.value, hojeIndice\.value, base\.value, aVista\.value, z\.value, faixa\) : p/)
  assert.match(peca, /afastarRotulos\(tres\.map\(\(r\) => r\.y \* H\), 30, TOPO_DAS_ETIQUETAS, H - \(sobreHoje \? 34 : 16\)\)/)
  assert.match(peca, /top: `clamp\(\$\{FAIXA_DA_LEITURA\}px, \$\{\(r\.y \* 100\)\.toFixed\(3\)\}%, calc\(100% - 6px\)\)`/)
  // o mês anda preso à mira pela mesma fração da largura (sem pular e sem sair da caixa) e para antes do botão, que a peça mede
  assert.match(peca, /<span class="cho__faixa" :style="\{ right: `\$\{reservaDoBotao\}px`, '--cho-x': leitura\.naFaixa\.toFixed\(4\) \}"><span class="cho__dica">\{\{ leitura\.quando \}\}<\/span><\/span>/)
  assert.match(peca, /naFaixa: W > 0 \? Math\.min\(1, Math\.max\(0, \(x \* W\) \/ livre\)\) : x,/)
  assert.match(peca, /reservaDoBotao\.value = naFaixa \? b!\.offsetWidth \+ 8 : 0/)
  assert.match(peca, /watch\(aberto, medirBotao, \{ flush: 'post' \}\)/)
  assert.match(peca, /\.cho__faixa::before \{ flex-grow: var\(--cho-x, \.5\); \}\n\.cho__faixa::after \{ flex-grow: calc\(1 - var\(--cho-x, \.5\)\); \}/)
  // com o horizonte aberto o cartão do convite sai do lugar (o botão sobe para o canto, na faixa); no celular ele fica embaixo do eixo
  assert.match(peca, /\n\.cho--aberto \.cho__convite-t \{ display: none; \}/)
  assert.match(peca, /\n  \.cho--aberto \.cho__convite-t \{ display: flex; \}/)
  assert.doesNotMatch(peca, /function ancora|--cho-dica-x|\.cho--aberto \.cho__dica/)
  // quem redesenha no meio da abertura desenha só o que já nasceu (o leque inteiro aparecia antes de recomeçar)
  assert.match(peca, /const t = tempo \?\? \(contados\.value != null \? \(comecouEm \? performance\.now\(\) - comecouEm : 0\) : undefined\)/)
  // o botão abre e fecha; com o horizonte aberto as setas andam mês a mês e Esc volta
  assert.match(peca, /<button ref="botao" type="button" class="cho__botao" :aria-pressed="aberto" @click="alternar">/)
  for (const k of ['ArrowRight', 'ArrowLeft', 'Home', 'End', 'Escape']) assert.match(peca, new RegExp(`'${k}'`), k)
  assert.match(peca, /<span class="nu-sr" aria-live="polite">\{\{ leitura\?\.falada \?\? '' \}\}<\/span>/)
  assert.match(peca, /em dinheiro de hoje\./)
  // o aviso do motor fica à vista junto do número do futuro
  assert.match(peca, /<span class="cho__eixo-nota">\{\{ futuro\?\.disclaimer \}\}<\/span>/)
  // o aviso aparece inteiro (num cartão estreito quebra em duas linhas, sem reticências) e o leitor de tela o ouve: só as datas são do desenho
  assert.match(peca, /<p v-if="temFuturo" class="cho__eixo">\n\s+<span aria-hidden="true">\{\{ inicioDoEixo \}\}<\/span>/)
  assert.match(peca, /\n\.cho__eixo-nota \{ min-width: 0; white-space: normal; text-align: center; text-wrap: balance; \}/)
  assert.doesNotMatch(peca, /text-overflow: ellipsis/)
  // a rolagem vertical é da página; a página que toma o gesto recolhe o horizonte
  assert.match(peca, /touch-action: pan-y/)
  assert.match(peca, /@pointercancel="aoCancelar"/)
  // o zoom persegue o alvo pelo relógio (igual a 60 e a 120 quadros por segundo)
  assert.match(peca, /z\.value \+ dz \* \(1 - Math\.exp\(-dt \/ 72\)\)/)
  // a chegada do futuro muda o estado na hora; a transição é de CSS e dura o tempo da entrada
  assert.match(peca, /\.cho--chegando \.cho__passado \{ transition: width var\(--nu-dur-entrada\) var\(--nu-ease-saida\)/)
  // movimento reduzido: sem perseguir o alvo e sem a entrada
  assert.match(peca, /if \(calmo\(\)\) \{ z\.value = alvoDoZoom; return \}/)
  assert.match(peca, /chegando\.value = !calmo\(\)/)
  // o leque é uma tela redesenhada na janela de agora: todos os caminhos em repouso, os que cabem com o horizonte aberto
  assert.match(peca, /<canvas v-if="temFuturo" ref="tela" class="cho__tela" aria-hidden="true" \/>/)
  assert.match(peca, /const quantos = Math\.min\(nasceram, quantosCaminhosCabem\(c\.n, F\)\)/)
  assert.match(peca, /ctx\.strokeStyle = rgba\(corDosFios, alfaDosCaminhos\(quantos\) \* \(acesos \? 0\.5 : 1\)\)/)
  // a abertura: os caminhos nascem em ordem aleatória, com o contador no lugar do convite; o resultado só chega depois
  assert.match(peca, /if \(!ordem \|\| ordem\.length !== c\.n\) ordem = embaralhar\(c\.n\)/)
  assert.match(peca, /contados\.value = Math\.floor\(nascidosEm\(t, c\.n\)\)/)
  assert.match(peca, /<template v-if="contados != null"><span>cenários testados<\/span><b aria-hidden="true">\{\{ nfContador\.format\(contados\) \}\}<\/b>/)
  assert.match(peca, /if \(t >= NASCER_EM_MS\) \{ terminarAbertura\(true\); return \}/)
  // quem entra no futuro no meio da abertura não espera; sem quadros (a aba escondida), o relógio fecha a conta
  assert.match(peca, /if \(pede > 0 && contados\.value != null\) terminarAbertura\(\)/)
  assert.match(peca, /fimDaAbertura = setTimeout\(\(\) => terminarAbertura\(\), NASCER_EM_MS \+ 1500\)/)
  // movimento reduzido: o leque aparece pronto
  assert.match(peca, /if \(!c \|\| calmo\(\) \|\| typeof requestAnimationFrame === 'undefined'\) \{ terminarAbertura\(\); return \}/)
  // a peça avisa quem a hospeda até que ano a janela vai
  assert.match(peca, /const emit = defineEmits<\{ horizonte: \[ate: string \| null\] \}>\(\)/)
  assert.match(peca, /watch\(ateOAno, \(ano\) => emit\('horizonte', ano\)\)/)
  const css = peca.slice(peca.indexOf('<style')).replace(/\/\*[\s\S]*?\*\//g, '')
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, 'cor em hex')
  assert.doesNotMatch(css, /font-weight:\s*\d/, 'peso em número')
  assert.doesNotMatch(css, /font-size:\s*\d/, 'tamanho de letra fora da escala')
  assert.doesNotMatch(css, /cubic-bezier|\b\d+(\.\d+)?m?s\s+(ease|linear)/, 'curva ou tempo à mão')
  assert.match(css, /prefers-reduced-motion: reduce/)

  // o topo entrega a linha, o CDI e o futuro que a página proveu
  const topo = ler('app/components/carteira/visao/CarteiraHeroi.vue')
  assert.match(topo, /const futuroDaPagina = useCarteiraFuturoDaPagina\(\)/)
  assert.match(topo, /<CarteiraHorizonte :linha="linha" :comparada="linhaCdi" [^>]*:futuro="futuro" :caminhos="caminhosDoFuturo" :mascarado="!revelado" @horizonte="futuroAte = \$event" \/>/)
  // com o futuro à vista, o rótulo da faixa diz até onde o gráfico vai e a legenda do passado sai (o gráfico sobe a altura dela, medida)
  assert.match(topo, /futuroAte\.value \? `Você até \$\{futuroAte\.value\}` : /)
  assert.match(topo, /\.chv2__cartao--futuro \.chv2__legenda \{ opacity: 0; pointer-events: none; \}/)
  assert.match(topo, /\.chv2__cartao--futuro \.chv2__grafico \{ margin-top: calc\(-1 \* var\(--chv-legenda, 0px\)\); min-height: calc\(var\(--chv-grafico-min\) \+ var\(--chv-legenda, 0px\) \+ 14px\); \}/)
  assert.match(topo, /alturaDaLegenda\.value = legendaEl\.value\?\.offsetHeight \?\? 0/)
  // a altura do gráfico (o dono: "aumentar esse card da carteira, tá muito pequeno"): mais alto, e do tamanho que a
  // janela dá (o cartão inteiro cabe entre o topo grudado e a barra do chat); numa coluna só, a mesma proporção
  assert.match(topo, /\.chv2__grade \{\n  --chv-larga: 35vw; --chv-fora: 204px; --chv-moldura: 216px;\n  --chv-grafico-min: clamp\(320px, min\(var\(--chv-larga\), calc\(100vh - var\(--chv-fora\) - var\(--chv-moldura\)\)\), 520px\);\n  --chv-esqueleto: calc\(var\(--chv-grafico-min\) \+ var\(--chv-moldura\)\);/)
  assert.match(topo, /\n  \.chv2__grade \{ grid-template-columns: minmax\(0, 1fr\); --chv-larga: 60vw; --chv-moldura: 144px; \}/)
  assert.match(topo, /\n  \.chv2__grade \{ --chv-moldura: 274px; --chv-fora: 172px; \}/)
  assert.match(topo, /flex: 1 1 auto; min-height: var\(--chv-grafico-min\); margin-top: 14px;/)
  // o esqueleto do carregamento tem a altura do cartão que vem
  assert.match(topo, /<NuSkeleton v-else-if="carregando" tone="navy" height="var\(--chv-esqueleto\)" radius="card" class="chv2__palco" \/>/)
  assert.doesNotMatch(topo, /<AtivoGrafico /)
  // um pedido por página: a /carteira nova provê o futuro, e a seção dos 5 anos lê o mesmo
  const dado = ler('app/composables/useCarteiraFuturo.ts')
  assert.match(dado, /export function proverCarteiraFuturo\(\): FuturoDaCarteira \{\n  const f = criarCarteiraFuturo\(\)\n  provide\(CHAVE_DO_FUTURO, f\)/)
  assert.match(dado, /export function useCarteiraFuturo\(\): FuturoDaCarteira \{\n  return inject\(CHAVE_DO_FUTURO, null\) \?\? criarCarteiraFuturo\(\)/)
  assert.equal((dado.match(/onMounted\(carregar\)/g) ?? []).length, 1)
  const pagina = ler('app/components/carteira/visao/CarteiraVisao.vue')
  assert.match(pagina, /const futuro = mock\.value \? null : proverCarteiraFuturo\(\)/)
  assert.equal((pagina.match(/proverCarteiraFuturo\(\)/g) ?? []).length, 1)
  assert.match(pagina, /!\['vazio', 'bloqueado'\]\.includes\(futuro\.estado\.value\)/)
  assert.match(ler('app/components/carteira/CarteiraFuturo.vue'), /= useCarteiraFuturo\(\)/)
})

test('o leque esquemático e a separação entre o resumo do dia e o histórico da Carteira', () => {
  // a linha parou no meio: o leque abre 30 para cada lado, simétrico, e o raio do meio segue reto
  const meio = lequeDoConvite(50)
  assert.deepEqual([meio.y, meio.abertura, meio.raios.length], [50, 30, 6])
  assert.equal(meio.meio, 'M0,50 L100,50')
  assert.equal(meio.raios[0], 'M0,50 Q46,41.6 100,20')
  assert.equal(meio.raios[5], 'M0,50 Q46,58.4 100,80')
  // simétrico: cada raio de cima tem o espelho embaixo (o desenho não diz que a carteira sobe)
  const fins = meio.raios.map((d) => Number(d.split(',').pop()))
  for (let i = 0; i < 3; i++) perto(fins[i]! - 50, -(fins[5 - i]! - 50), 1e-9)
  assert.match(meio.area, /^M0,50 Q46,41\.6 100,20 L100,80 Q46,58\.4 0,50 Z$/)
  // a linha parou perto do alto ou do pé: o leque abre o que cabe, nunca menos que 10, e não sai do quadro
  assert.equal(lequeDoConvite(20).abertura, 14)
  assert.equal(lequeDoConvite(90).abertura, 10)
  for (const y of [0, 4, 38.2, 96, 100]) {
    const l = lequeDoConvite(y)
    for (const d of [...l.raios, l.area]) for (const n of d.match(/-?\d+(\.\d+)?/g)!.map(Number)) assert.ok(n >= 0 && n <= 100, `${y}: ${d}`)
  }
  assert.equal(lequeDoConvite(Number.NaN).y, 50)
  const home = ler('app/components/home/HomeAgoraFrase.vue')
  assert.match(home, /<HomeImpactos /)
  assert.match(home, /to="\/carteira" class="inicio__abrir"/)
  assert.doesNotMatch(home, /CarteiraMoldura|CarteiraAgora|CarteiraTrilho|useCarteiraRelatorio|lequeDoConvite/)
  const carteira = ler('app/components/carteira/visao/CarteiraVisao.vue')
  assert.match(carteira, /<CarteiraAgora/)
  assert.match(carteira, /<VisaoFuturo\b[^>]*:patrimonio="temPatrimonio"[^>]*:renda="rendaFutura"/)
  const futuro = ler('app/components/carteira/visao/VisaoFuturo.vue')
  assert.match(futuro, /useCarteiraFuturoDaPagina\(\)/)
  assert.match(futuro, /<CarteiraFuturo\b[^>]*\bintegrado\b/)
  assert.doesNotMatch(home, /<VisaoFuturo\b|<CarteiraFuturo\b|proverCarteiraFuturo/)
  const resumo = ler('app/composables/useCarteira.ts').split('async function loadCarteiraResumo(')[1]!
  assert.match(resumo, /abertura\(base, token, 'inicio'\)/)
  assert.doesNotMatch(resumo, /homeFetchEquityCurve|carteiraFetchTrades|acaoFetchScoreRanking|acaoFetchIbovPrices/)
  // a home não chama o motor
  assert.doesNotMatch(home, /useCarteiraFuturo|carteira\/futuro'/)
})

test('as contas ficam sob o gráfico e abrem pelo banco ou pela âncora #contas', () => {
  const pagina = ler('app/components/carteira/visao/CarteiraVisao.vue')
  const moldura = ler('app/components/carteira/CarteiraMoldura.vue')
  const origens = ler('app/components/carteira/CarteiraOrigens.vue')
  const contas = ler('app/components/carteira/CarteiraContas.vue')
  assert.equal(pagina.match(/<CarteiraContas\b/g)?.length, 1)
  assert.doesNotMatch(pagina, /\bid="contas"|\bid: 'contas'/)
  assert.match(pagina, /<template #contas>\s*<CarteiraContas\b/)
  assert.match(moldura, /<slot name="topo"[\s\S]*<slot name="contas"/)
  assert.match(origens, /@click="emit\('abrir', b\.name\)"/)
  assert.match(contas, /<CarteiraOrigens\b[^>]*@abrir="abrir"/)
  assert.match(contas, /if \(route\.hash === '#contas'\) abrir\(\)/)
  assert.match(contas, /onMounted\(pelaAncora\)/)
  assert.match(contas, /watch\(\(\) => route\.hash, pelaAncora\)/)
})

test('a abertura só mostra participações e o olho protege os dois tipos de saldo no diálogo', async () => {
  const visiveis = ref(false)
  globais({
    useValoresVisiveis: () => ({ visiveis }),
    useRoute: () => ({ hash: '' }),
    marcaInstituicao: () => null,
    usePluggyConnect: () => ({ opening: ref(false), registering: ref(false), error: ref(null) }),
  })
  const origens = (await import(urlDe('app/components/carteira/CarteiraOrigens.vue'))).default
  const contas = (await import(urlDe('app/components/carteira/CarteiraContas.vue'))).default
  const bancos = [
    { name: 'Alfa', val: 'R$ 67,00', pct: '67%', pctNum: 67 },
    { name: 'Beta', val: 'R$ 33,00', pct: '33%', pctNum: 33 },
  ]
  // Beta cai no grupo de investimentos sem uma conexão identificada.
  const conexoes = [{ id: 1, instituicao: 'Alfa', estado: 'ok', fontes: [] }]
  for (const mostrar of [false, true]) {
    visiveis.value = mostrar
    const app = createSSRApp({ render: () => h(contas, { bancos, conexoes, ativos: '2 ativos' }) })
    app.component('CarteiraOrigens', origens)
    for (const nome of ['HomeNovaSeta', 'CarteiraAjudaConexao', 'NuxtLink']) app.component(nome, () => null)
    const contexto: SSRContext = {}
    const abertura = await renderToString(app, contexto)
    const dialogo = contexto.teleports?.body ?? ''
    assert.equal(abertura.match(/id="contas"/g)?.length, 1)
    assert.doesNotMatch(abertura, /R\$|67,00|33,00/)
    assert.match(dialogo, /<dialog\b[^>]*aria-labelledby="cct-titulo"[^>]*data-clarity-mask="true"/)
    assert.match(dialogo, /Investimentos sem conexão identificada/)
    if (!mostrar) assert.doesNotMatch(dialogo, /R\$|67,00|33,00/)
    for (const banco of bancos) {
      assert.ok(abertura.includes(banco.name + ', ' + banco.pct + ' da carteira'))
      assert.ok(dialogo.includes('<b>' + (mostrar ? banco.val : banco.pct) + '</b>'), banco.name)
    }
  }
})

test('as seções acompanhadas seguem a ordem de leitura da Carteira', () => {
  const pagina = ler('app/components/carteira/visao/CarteiraVisao.vue')
  const secoes = pagina.match(/const secoes = computed\(\(\) => \[([\s\S]*?)\]\)\s*useSecaoDaCarteira\(secoes\)/)?.[1] ?? ''
  const ids = [...secoes.matchAll(/'([a-z]+)'/g)].map(m => m[1])
  assert.deepEqual(ids, ['onde', 'resultado', 'futuro', 'imposto'])
  const corpo = pagina.split('<template>')[1]!
  assert.deepEqual([...corpo.matchAll(/ id="([a-z]+)"/g)].map(m => m[1]), ['hoje', ...ids])
  assert.match(corpo, /<DocSecao v-if="temPatrimonio \|\| rendaFutura" id="futuro"/)
  assert.match(corpo, /<VisaoImposto v-if="visao\.imposto"[^>]*id="imposto"/)
  const leitura = ler('app/composables/useAssuntoCarteira.ts')
  assert.match(leitura, /for \(const id of secoes\.value\)/)
  assert.match(leitura, /secao\.value = atual/)
})

test('os links antigos levam aos detalhes de hoje, ativos e resultado', () => {
  const pagina = ler('app/components/carteira/visao/CarteiraVisao.vue')
  assert.match(pagina, /desempenho: 'hoje'/)
  assert.match(pagina, /relatorio: 'hoje'/)
  assert.match(pagina, /posicoes: 'ativos'/)
  assert.match(pagina, /movimentacoes: 'ativos'/)
  assert.match(pagina, /'renda-passiva': 'renda'/)
  assert.match(pagina, /if \(alvo === 'pnl' \|\| alvo === 'renda'\) return 'resultado'/)
  assert.match(pagina, /if \(hash === '#pnl'\) resumo\.value\?\.abrir\('meses'\)/)
  assert.match(pagina, /if \(hash === '#renda' \|\| hash === '#renda-passiva'\) resumo\.value\?\.abrir\('pagamentos'\)/)
  const ativos = ler('app/components/carteira/visao/VisaoAtivos.vue')
  assert.match(ativos, /<section id="ativos"[^>]*aria-labelledby="vat-titulo"/)
  assert.match(ativos, /if \(id === 'movimentacoes'\) abrir\(\)/)
  assert.match(ativos, /defineExpose\(\{ mostrar \}\)/)
  const desempenho = ler('app/components/carteira/visao/VisaoDesempenho.vue')
  assert.match(desempenho, /if \(hash !== '#desempenho' \|\| !refs\.length\) return/)
  assert.match(desempenho, /chave\.value = refs\[0\]!\.id/)
  const renda = ler('app/components/carteira/visao/VisaoRenda.vue')
  assert.match(renda, /<VisaoRelatorio v-if="aba === 'meses' && heatmap"[^>]*@pagamentos="abrir\('pagamentos', \$event\)"/)
  assert.match(renda, /v-else-if="aba === 'pagamentos' && r" id="pagamentos"/)
})
