#!/usr/bin/env node
/**
 * gsc-preco-teto — o painel de segunda-feira da calculadora de preço teto
 * depois da troca de domínio (redentia.com.br → aportou.com.br, 14/11/2026).
 *
 * POR QUE EXISTE. A /calculadora/preco-teto é a porta de cerca de metade dos
 * cadastros. Nos 28 dias antes da troca ela teve 1.277 cliques do Google; nos
 * 28 depois, 213. O Google trocou a URL indexada entre 20 e 22/11 e o domínio
 * novo herdou perto de um oitavo das exibições. Nada está quebrado (301 de um
 * salto, página indexada, canônico certo): é autoridade do domínio novo. Este
 * script mede a volta, sempre com os mesmos quatro números.
 *
 * SOMA OS DOIS DOMÍNIOS. O clique que ainda cai em redentia.com.br chega à
 * Aportou pelo 301; ler só uma propriedade conta a troca de URL como queda
 * (ou como alta). As duas são propriedades de domínio.
 *
 * OS QUATRO NÚMEROS, por semana fechada (segunda a domingo, fim ≤ hoje − 3):
 *   1. cliques no grupo /calculadora/preco-teto* (principal + tickers e métodos)
 *   2. exibições por dia da página principal
 *   3. painel FIXO de buscas na página principal: posição ponderada e
 *      ALCANCE (quanto das exibições da referência a página ainda recebe).
 *      Posição sozinha mente: fora da primeira página a exibição quase não é
 *      registrada, e a média só enxerga quem apareceu. Em dezembro a posição
 *      "boa" (4 a 7) convivia com um oitavo das exibições.
 *   4. cadastros que entraram pela preço teto (metrics.cadastros_origem_dia,
 *      por ssh na VPS; existe desde 02/11/2026). Sem acesso, a coluna sai "-".
 *
 * REFERÊNCIA: 31/08 a 18/10/2026, sete semanas em redentia.com.br, antes do
 * pico do fim de outubro e antes da troca. Os pesos do painel são as exibições
 * de cada busca nessa janela.
 *
 * META (escrita em 14/12/2026): 150 exibições por dia na principal e 200
 * cliques por semana no grupo. REVISÃO em 18/01/2027, oito semanas depois da
 * virada no Google. Abaixo de 80 exibições por dia nessa data, voltar as
 * calculadoras para redentia.com.br entra na conversa com o dono.
 *
 * USO
 *   node scripts/gsc-preco-teto.mjs               # últimas 8 semanas fechadas
 *   node scripts/gsc-preco-teto.mjs --semanas 12
 *   node scripts/gsc-preco-teto.mjs --sem-cadastros   # não tenta a VPS
 *   node scripts/gsc-preco-teto.mjs --json
 */
import { execFileSync } from 'node:child_process'
import { conectar } from './gsc-api.mjs'

const PROPRIEDADES = ['sc-domain:redentia.com.br', 'sc-domain:aportou.com.br']
const PRINCIPAL = '/calculadora/preco-teto'
const REF = { startDate: '2026-08-31', endDate: '2026-10-18', semanas: 7 }
const META = { exibicoesDia: 150, cliquesSemana: 200, pisoExibicoesDia: 80, revisao: '2027-01-18' }
const DIAS_PARCIAIS = 3
// signup_events (a origem do cadastro) só existe desde esta segunda-feira
const CADASTROS_DESDE = '2026-11-02'

// Lista FIXA, escolhida em 14/12/2026: as 15 buscas com mais cliques na página
// principal nos 28 dias antes da troca. Não acrescente busca que "voltou":
// painel que muda com o resultado vira número de sobrevivente.
const PAINEL = [
  'calculadora preço teto bazin', 'calculadora de preço teto', 'calculadora de preço teto de ações',
  'preço teto', 'preço teto ações', 'calculadora preço teto ação', 'calculadora preço teto barsi',
  'calculadora preço teto', 'preco teto', 'como calcular o preço teto de uma ação',
  'como calcular preço teto de uma ação', 'calcular preço teto de uma ação', 'preço teto bazin',
  'como calcular preco teto de acao', 'preco teto acoes',
]
const EM_DESTAQUE = PAINEL.slice(0, 5)

const args = process.argv.slice(2)
const flag = (n) => args.includes(`--${n}`)
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] ? args[i + 1] : d }
const N = Math.max(1, Number(val('semanas', 8)) || 8)

const iso = (d) => d.toISOString().slice(0, 10)
const dia = (s) => new Date(`${s}T12:00:00Z`)
const soma = (s, n) => { const d = dia(s); d.setUTCDate(d.getUTCDate() + n); return iso(d) }
const segunda = (s) => soma(s, -((dia(s).getUTCDay() + 6) % 7))
const caminho = (u) => u.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0] || '/'

/** Semanas fechadas, da mais antiga à mais nova. */
function semanasFechadas() {
  const ultimoDomingo = soma(segunda(soma(soma(iso(new Date()), -DIAS_PARCIAIS), 1)), -1)
  return Array.from({ length: N }, (_, k) => {
    const ini = soma(ultimoDomingo, -6 - 7 * (N - 1 - k))
    return { rotulo: ini.slice(8) + '/' + ini.slice(5, 7), startDate: ini, endDate: soma(ini, 6) }
  })
}

const conexoes = []
for (const p of PROPRIEDADES) conexoes.push(await conectar(p))
const filtro = [{ filters: [{ dimension: 'page', operator: 'contains', expression: PRINCIPAL }] }]

/** Uma janela, as duas propriedades somadas. */
async function medir({ startDate, endDate }, dias) {
  const out = { cliquesGrupo: 0, cliquesPrincipal: 0, exibicoesPrincipal: 0, buscas: {} }
  for (const c of conexoes) {
    const base = { startDate, endDate, dataState: 'final', rowLimit: 25000, dimensionFilterGroups: filtro }
    for (const r of await c.query({ ...base, dimensions: ['page'] })) {
      out.cliquesGrupo += r.clicks
      if (caminho(r.keys[0]) === PRINCIPAL) { out.cliquesPrincipal += r.clicks; out.exibicoesPrincipal += r.impressions }
    }
    for (const r of await c.query({ ...base, dimensions: ['query', 'page'] })) {
      const [busca, pagina] = r.keys
      if (caminho(pagina) !== PRINCIPAL || !PAINEL.includes(busca)) continue
      const b = (out.buscas[busca] ??= { exibicoes: 0, cliques: 0, somaPos: 0 })
      b.exibicoes += r.impressions; b.cliques += r.clicks; b.somaPos += r.position * r.impressions
    }
  }
  out.exibicoesDia = out.exibicoesPrincipal / dias
  for (const b of Object.values(out.buscas)) b.posicao = b.exibicoes ? b.somaPos / b.exibicoes : null
  return out
}

/**
 * Posição ponderada pelos pesos FIXOS e ALCANCE: quanto das exibições que cada
 * busca dava por semana na referência a página ainda recebe (com teto de 100%
 * por busca, para uma busca em alta não esconder as que sumiram). "Apareceu
 * pelo menos uma vez" não serve: em 30/11 isso dava 74% com 10% das exibições.
 */
function lerPainel(buscas, pesos, semanasDaJanela = 1) {
  let peso = 0, pesoVisto = 0, somaPos = 0, alcancado = 0, cliques = 0
  for (const q of PAINEL) {
    const w = pesos[q] || 0
    peso += w
    const b = buscas[q]
    if (!b || !b.exibicoes) continue
    pesoVisto += w; somaPos += w * b.posicao; cliques += b.cliques
    alcancado += Math.min(w, b.exibicoes / semanasDaJanela)
  }
  return { posicao: pesoVisto ? somaPos / pesoVisto : null, alcance: peso ? alcancado / peso : 0, cliques }
}

/** Cadastros por semana com entrada na preço teto. Falha vira null, não erro. */
function cadastros(desde) {
  if (flag('sem-cadastros')) return null
  const sql = `select date_trunc('week', dia)::date, coalesce(sum(cadastros) filter (where entry_path like '/calculadora/preco-teto%'),0), sum(cadastros) from cadastros_origem_dia where dia >= '${desde}' group by 1 order by 1`
  try {
    const txt = execFileSync('ssh', ['-o', 'ConnectTimeout=10', '-o', 'BatchMode=yes', 'redentia-vps',
      'docker exec -i pg-laravel psql -U claude_ro -d redentia -At -F,'], { input: sql, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'], timeout: 30000 })
    return Object.fromEntries(txt.trim().split('\n').filter(Boolean).map((l) => { const [s, pt, tot] = l.split(','); return [s, { precoTeto: Number(pt), total: Number(tot) }] }))
  } catch { return null }
}

const ref = await medir(REF, REF.semanas * 7)
// peso = exibições POR SEMANA de cada busca na referência
const pesos = Object.fromEntries(PAINEL.map((q) => [q, (ref.buscas[q]?.exibicoes || 0) / REF.semanas]))
const semanas = semanasFechadas()
const cad = cadastros(semanas[0].startDate)
const linhas = []
for (const s of semanas) {
  const m = await medir(s, 7)
  linhas.push({ ...s, ...m, painel: lerPainel(m.buscas, pesos), cadastros: cad && s.startDate >= CADASTROS_DESDE ? (cad[s.startDate] ?? { precoTeto: 0, total: 0 }) : null })
}
const refLinha = { cliquesSemana: ref.cliquesGrupo / REF.semanas, exibicoesDia: ref.exibicoesDia, painel: lerPainel(ref.buscas, pesos, REF.semanas) }

if (flag('json')) {
  console.log(JSON.stringify({ meta: META, referencia: { ...REF, ...refLinha }, pesos, semanas: linhas }, null, 2))
  process.exit(0)
}

const n0 = (x) => Math.round(x).toLocaleString('pt-BR')
const n1 = (x) => (x == null ? '-' : x.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))
const pct = (x) => `${Math.round(x * 100)}%`
const col = (s, w) => String(s).padStart(w)

console.log(`\nPREÇO TETO · redentia.com.br + aportou.com.br · semanas fechadas (seg a dom)\n`)
console.log(`  semana   cliques grupo  (principal)  exib./dia principal  painel: posição    alcance  cadastros pela preço teto`)
console.log(`  antes   ${col(n0(refLinha.cliquesSemana), 14)}  ${col(n0(ref.cliquesPrincipal / REF.semanas), 11)}  ${col(n0(refLinha.exibicoesDia), 19)}  ${col(n1(refLinha.painel.posicao), 15)}  ${col(pct(refLinha.painel.alcance), 9)}  ${col('-', 25)}`)
for (const l of linhas) {
  const c = l.cadastros ? `${l.cadastros.precoTeto} de ${l.cadastros.total}` : '-'
  console.log(`  ${l.rotulo}   ${col(n0(l.cliquesGrupo), 14)}  ${col(n0(l.cliquesPrincipal), 11)}  ${col(n0(l.exibicoesDia), 19)}  ${col(n1(l.painel.posicao), 15)}  ${col(pct(l.painel.alcance), 9)}  ${col(c, 25)}`)
}
console.log(`\n  "antes" = média semanal de ${REF.startDate} a ${REF.endDate}. Posição só conta quem apareceu: leia junto com o alcance.`)
if (!cad && !flag('sem-cadastros')) console.log(`  Cadastros: não li a VPS (ssh redentia-vps). O resto do painel não depende dela.`)

console.log(`\n  As cinco buscas principais na página principal (posição · exibições na semana)`)
console.log(`  ${''.padEnd(40)}${col('antes/sem', 14)}${linhas.slice(-4).map((l) => col(l.rotulo, 14)).join('')}`)
for (const q of EM_DESTAQUE) {
  const r = ref.buscas[q]
  const cel = (b, div = 1) => (b && b.exibicoes ? `${n1(b.posicao)} · ${n0(b.exibicoes / div)}` : '-')
  console.log(`  ${q.padEnd(40)}${col(cel(r, REF.semanas), 14)}${linhas.slice(-4).map((l) => col(cel(l.buscas[q]), 14)).join('')}`)
}

const ultima = linhas[linhas.length - 1]
const falta = Math.ceil((dia(META.revisao) - dia(iso(new Date()))) / 86400000)
console.log(`\n  META: ${META.exibicoesDia} exibições/dia e ${META.cliquesSemana} cliques/semana. Última semana: ${n0(ultima.exibicoesDia)} e ${n0(ultima.cliquesGrupo)}.`)
console.log(`  REVISÃO em ${META.revisao.split('-').reverse().join('/')}${falta > 0 ? ` (faltam ${falta} dias)` : ' (chegou)'}: abaixo de ${META.pisoExibicoesDia} exibições/dia, a volta das calculadoras para redentia.com.br entra na conversa.\n`)
