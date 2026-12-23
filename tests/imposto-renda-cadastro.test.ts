/**
 * O cadastro fixo de /imposto-de-renda (CVM): os papéis da lista, CNPJ com
 * dígito que fecha ou nenhum, data da fonte, e quem manda o informe. O número
 * vai parar na declaração de quem copia, então o arquivo é conferido inteiro.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { ANO_DO_CADASTRO, CADASTRO_IR, FONTES_DO_CADASTRO } from '../app/content/imposto-de-renda/cadastro.ts'
import { pathsImpostoRenda } from '../app/utils/impostoRendaLiquidos.ts'

const PAPEIS = Object.entries(CADASTRO_IR)

/** Módulo 11, escrito à parte do script que gera o arquivo. Letra vale o código menos 48 (IN RFB 2.229/2024). */
function digitosFecham(cnpj: string): boolean {
  const c = cnpj.replace(/[./-]/g, '')
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || new Set(c).size === 1) return false
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const digito = (n: number) => {
    const soma = [...c.slice(0, n)].reduce((s, x, i) => s + (x.charCodeAt(0) - 48) * pesos[i + 13 - n]!, 0)
    return soma % 11 < 2 ? 0 : 11 - (soma % 11)
  }
  return digito(12) === Number(c[12]) && digito(13) === Number(c[13])
}

test('o cadastro tem os 262 papéis da lista, nem um a mais', () => {
  const daLista = pathsImpostoRenda().map((p) => p.split('/').pop()!)
  assert.equal(PAPEIS.length, 262)
  assert.deepEqual(PAPEIS.map(([t]) => t).sort(), daLista.sort())
})

test('o conferidor de dígito aceita o certo e recusa um número trocado', () => {
  assert.equal(digitosFecham('33.000.167/0001-01'), true)
  assert.equal(digitosFecham('12.ABC.345/01DE-35'), true, 'o exemplo com letras da Receita')
  assert.equal(digitosFecham('33.000.167/0001-10'), false)
  assert.equal(digitosFecham('33.000.176/0001-01'), false)
  assert.equal(digitosFecham('00.000.000/0000-00'), false)
})

test('todo CNPJ tem a máscara e os dígitos que fecham; sem confirmação, fica de fora', () => {
  for (const [ticker, p] of PAPEIS) {
    if (p.cnpj === null) {
      assert.equal(p.registro, null, `${ticker}: sem CNPJ não há nome da CVM para mostrar`)
      continue
    }
    assert.match(p.cnpj, /^[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}$/, ticker)
    assert.ok(digitosFecham(p.cnpj), `${ticker} ${p.cnpj}`)
    assert.ok(p.registro, `${ticker}: o CNPJ vem com o nome que a CVM registra`)
  }
})

test('a mesma empresa tem um CNPJ só, e um CNPJ não serve a duas empresas', () => {
  const cnpjDaRaiz = new Map<string, string | null>()
  const raizDoCnpj = new Map<string, string>()
  for (const [ticker, p] of PAPEIS) {
    const raiz = ticker.slice(0, 4)
    if (cnpjDaRaiz.has(raiz)) assert.equal(p.cnpj, cnpjDaRaiz.get(raiz), ticker)
    cnpjDaRaiz.set(raiz, p.cnpj)
    if (!p.cnpj) continue
    if (raizDoCnpj.has(p.cnpj)) assert.equal(raiz, raizDoCnpj.get(p.cnpj), `${ticker} repete ${p.cnpj}`)
    raizDoCnpj.set(p.cnpj, raiz)
  }
})

// Números conhecidos, escritos à mão. Pega uma linha trocada, que o dígito verificador não pega.
test('os CNPJs mais conhecidos estão no papel certo', () => {
  const certos: Record<string, string> = {
    PETR4: '33.000.167/0001-01',
    VALE3: '33.592.510/0001-54',
    BBAS3: '00.000.000/0001-91',
    ITUB4: '60.872.504/0001-23',
    ITSA4: '61.532.644/0001-15',
    RIAA3: '08.402.943/0001-52',
    HGLG11: '11.728.688/0001-47',
    KNRI11: '12.005.956/0001-65',
    MXRF11: '97.521.225/0001-25',
    XPML11: '28.757.546/0001-00',
  }
  for (const [ticker, cnpj] of Object.entries(certos)) assert.equal(CADASTRO_IR[ticker]?.cnpj, cnpj, ticker)
})

test('o tipo separa ação, unit, recibo, bônus e fundo', () => {
  for (const [ticker, p] of PAPEIS) {
    const final = ticker.slice(4)
    if (p.tipo === 'fii' || p.tipo === 'unit') assert.equal(final, '11', ticker)
    if (p.tipo === 'on') assert.equal(final, '3', ticker)
    if (p.tipo === 'pn') assert.equal(final, '4', ticker)
    assert.equal(p.tipo === 'fii', /FUNDO|\bFII\b/i.test(p.registro ?? ''), `${ticker} ${p.registro}`)
  }
  const tipo = (t: string) => CADASTRO_IR[t]?.tipo
  assert.deepEqual(['AURA33', 'PPLA11', 'PINE14'].map(tipo), ['bdr', 'bdr', 'bonus'])
  assert.deepEqual(['TAEE11', 'HGLG11', 'UNIP5', 'BRSR6', 'AXIA7'].map(tipo), ['unit', 'fii', 'pna', 'pnb', 'pnc'])
})

test('nome e quem manda o informe chegam prontos para a frase', () => {
  for (const [ticker, p] of PAPEIS) {
    for (const texto of [p.nome, p.registro, p.antes, p.informe, p.informeAntes]) {
      if (texto == null) continue
      assert.equal(texto, texto.trim().replace(/\s+/g, ' '), ticker)
      assert.doesNotMatch(texto, /[—–�]|undefined|null/, ticker)
    }
    assert.ok(p.nome.length >= 2, ticker)
    // a troca só é troca quando os dois nomes são diferentes
    if (p.informeAntes) assert.notEqual(p.informeAntes, p.informe, ticker)
    if (p.antes) assert.ok(!p.antes.includes(ticker), `${ticker}: o código de antes é outro`)
  }
  // todo fundo tem administrador na CVM; ação sem escriturador cai na frase geral
  assert.ok(PAPEIS.filter(([, p]) => p.tipo === 'fii').every(([, p]) => p.informe))
})

test('a fonte é a CVM, com o dia do arquivo, e o script que gera está no repositório', () => {
  for (const f of Object.values(FONTES_DO_CADASTRO)) {
    assert.match(f.url, /^https:\/\/dados\.cvm\.gov\.br\/dataset\//)
    assert.match(f.data, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(f.nome)
  }
  const fonte = readFileSync(new URL('../app/content/imposto-de-renda/cadastro.ts', import.meta.url), 'utf8')
  const script = /GERADO por (scripts\/[\w.-]+)/.exec(fonte)?.[1]
  assert.ok(script && existsSync(new URL(`../${script}`, import.meta.url)))
})

// a página lista os proventos deste ano: trocado em janeiro, ela some com os que
// a pessoa declara até maio; esquecido em junho, fica parada no ano já entregue
test('o ano do cadastro é o que se declara com esta fonte: até maio, o anterior', () => {
  const [ano, mes] = Object.values(FONTES_DO_CADASTRO).map((f) => f.data).sort().at(-1)!.split('-').map(Number)
  assert.equal(ANO_DO_CADASTRO, mes! <= 5 ? ano! - 1 : ano)
})
