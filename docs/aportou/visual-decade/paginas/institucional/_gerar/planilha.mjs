// Planilha de preço-teto: o resultado da página é o arquivo. Abre com o papel virando planilha (a grade
// de células até as bordas), o título, os dois downloads e a própria folha do arquivo no meio (as linhas saem do CSV publicado, com o
// exemplo hipotético calculado pelas fórmulas dele). Embaixo, a biblioteca: baixar, as três contas em
// sanfona com o cartão da fórmula, as perguntas, o "veja também" e a data. Texto de busca: o do site.
import { pagina, modulo, ler, cabeca, esc, vueHtml, JSONLD, MARCA } from './fonte.mjs'
import { menu, fecho, rodapeScripts } from './comum.mjs'
import { readFileSync } from 'node:fs'
const limpa = (h) => h.replace(/\s+/g, ' ').trim()
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

const CSS = `
/* ——— 1. a folha: o papel vira a própria planilha (a grade de células corre até as bordas) e a folha
   do arquivo fica no meio, com os três tetos do exemplo já calculados ——— */
.ad-pt { position: relative; overflow: hidden; }
.ad-pt-grade { position: absolute; inset: 0; pointer-events: none; background-image: linear-gradient(rgba(14,13,11,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(14,13,11,.07) 1px, transparent 1px); background-size: 132px 44px; background-position: center -1px; -webkit-mask: radial-gradient(120% 80% at 50% 30%, #000 30%, transparent 78%); mask: radial-gradient(120% 80% at 50% 30%, #000 30%, transparent 78%); }
.ad-pt-cols { position: absolute; left: 0; right: 0; top: 0; height: 44px; display: flex; justify-content: center; pointer-events: none; -webkit-mask: linear-gradient(90deg, transparent, #000 25%, #000 75%, transparent); mask: linear-gradient(90deg, transparent, #000 25%, #000 75%, transparent); }
.ad-pt-cols span { flex: none; width: 132px; display: grid; place-items: center; color: var(--claro); }
.ad-pt-in { position: relative; min-height: max(700px, 100svh); display: flex; flex-direction: column; align-items: center; padding: clamp(96px, 14vh, 132px) clamp(16px, 2.4vw, 36px) clamp(28px, 5vh, 56px); text-align: center; }
.ad-pt-txt { position: relative; z-index: 1; display: grid; justify-items: center; }
.ad-pt .ad-trilha { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 2px 10px; color: var(--cinza); }
.ad-pt .ad-trilha a { display: inline-flex; align-items: center; min-height: 32px; transition: color .25s; }
@media (hover: hover) and (pointer: fine) { .ad-pt .ad-trilha a:hover { color: var(--tinta); } }
.ad .ad-pt h1 { margin-top: 12px; max-width: 18ch; font-size: clamp(34px, min(4.6vw, 7vh), 68px); line-height: 1; text-wrap: balance; }
.ad .ad-pt-apoio { margin-top: 14px; max-width: 52ch; font-size: clamp(15px, 1.1vw, 17px); line-height: 1.5; color: var(--texto); }
.ad-pt-bts { display: flex; flex-wrap: wrap; gap: 6px; }
.ad .ad-pt-bts .ad-bt { height: 40px; padding: 0 14px; }
.ad-pt-bts svg { flex: none; }

/* a folha do arquivo: branca, com cabeçalho de colunas e a coluna para preencher */
.ad-folha { position: relative; z-index: 1; margin-top: clamp(28px, 6vh, 64px); width: min(780px, 100%); border-radius: 10px; background: #fff; box-shadow: 0 0 0 1px rgba(14,13,11,.08), 0 50px 90px -50px rgba(14,13,11,.35); color: var(--tinta); text-align: left; overflow: hidden; }
.ad-folha-aba { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 12px; padding: 10px 10px 10px 16px; border-bottom: 1px solid var(--fio); background: #fbfaf8; color: var(--cinza); }
.ad-folha-aba b { display: inline-flex; align-items: center; gap: 8px; font-weight: 400; color: var(--tinta); }
.ad-folha-aba b .ad-rio { width: 14px; }
.ad-folha-aba small { display: block; margin-top: 2px; font-size: 11px; color: var(--cinza); }
.ad-folha table { width: 100%; border-collapse: collapse; font-size: 14.5px; }
.ad-folha th, .ad-folha td { height: 52px; padding: 6px 16px; border-top: 1px solid var(--fio); text-align: left; font-weight: 400; vertical-align: middle; }
.ad-folha thead th { height: 36px; border-top: 0; color: var(--cinza); }
.ad-folha tbody th { font-weight: 500; }
.ad-folha td + td, .ad-folha th + th { border-left: 1px solid var(--fio); }
.ad-folha .ad-conta { display: block; margin-top: 2px; font-family: var(--mono); font-size: 11.5px; color: var(--cinza); }
.ad-folha .ad-res { font-family: var(--serifa); font-weight: 300; font-size: clamp(22px, 2vw, 28px); letter-spacing: -0.02em; white-space: nowrap; }
.ad-folha .ad-vazia { width: 26%; background: rgba(37,99,235,.03); }
.ad-folha tbody tr:first-child .ad-vazia { box-shadow: inset 0 0 0 2px rgba(37,99,235,.55); }
.ad-folha tbody tr:first-child .ad-vazia::after { content: ''; display: inline-block; width: 2px; height: 18px; vertical-align: middle; background: var(--azul); animation: ad-pisca 1s steps(2) infinite; }
@keyframes ad-pisca { 50% { opacity: 0; } }
.ad-folha tbody tr { transition: background-color .25s; }
@media (hover: hover) and (pointer: fine) { .ad-folha tbody tr:hover { background: rgba(37,99,235,.04); } }
.ad-folha-pe { display: flex; flex-wrap: wrap; align-items: center; gap: 0 18px; padding: 6px 16px; border-top: 1px solid var(--fio); background: #fbfaf8; }
.ad-folha-pe a { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; font-size: 13.5px; color: var(--texto); transition: color .25s; }
.ad-folha-pe a i { font-style: normal; transition: transform .3s var(--curva); }
@media (hover: hover) and (pointer: fine) { .ad-folha-pe a:hover { color: var(--azul); } .ad-folha-pe a:hover i { transform: translateX(3px); } }

/* ——— 2. a biblioteca ——— */
.ad-arquivos { list-style: none; margin-top: 26px; border-top: 1px solid var(--fio); }
.ad-arquivo { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; gap: 4px 18px; align-items: center; padding: 18px 0; border-bottom: 1px solid var(--fio); transition: padding .35s var(--curva); }
.ad-arquivo-ic { grid-row: 1 / 3; display: grid; place-items: center; width: 48px; height: 56px; border-radius: 6px 14px 6px 6px; background: #fff; box-shadow: inset 0 0 0 1px var(--fio); font-family: var(--mono); font-size: 10px; letter-spacing: .06em; text-transform: uppercase; color: var(--cinza); transition: background-color .3s, color .3s; }
.ad-arquivo-nome { font-weight: 500; font-size: 17px; }
.ad-arquivo-nota { grid-column: 2; color: var(--cinza); font-size: 15px; line-height: 1.45; }
.ad-arquivo .ad-bt { grid-row: 1 / 3; grid-column: 3; pointer-events: none; }
@media (hover: hover) and (pointer: fine) { .ad-arquivo:hover { padding-left: 8px; } .ad-arquivo:hover .ad-arquivo-ic { background: var(--tinta); color: #fff; } .ad-arquivo:hover .ad-bt { background: var(--tinta); color: #fff; box-shadow: none; } }
.ad .ad-biblio .ad-prosa { margin-top: 24px; }
.ad .ad-biblio .ad-prosa p { font-size: 16.5px; }

/* o cartão da fórmula */
.ad-formula { margin: 4px 0 20px; padding: 20px 22px 8px; border-radius: 8px; background: #fff; box-shadow: 0 0 0 1px var(--fio); }
.ad .ad-formula-f { padding-bottom: 14px; font-family: var(--serifa); font-weight: 300; font-size: clamp(21px, 2vw, 28px); line-height: 1.2; letter-spacing: -0.01em; }
.ad-formula-t { display: grid; grid-template-columns: auto auto minmax(0, 1fr); gap: 10px; align-items: baseline; padding: 11px 0; border-top: 1px solid var(--fio); font-size: 14.5px; line-height: 1.5; color: var(--texto); }
.ad-formula-t b { font-weight: 500; color: var(--tinta); white-space: nowrap; }
.ad-formula-t i { font-style: normal; color: var(--cinza); }
.ad .ad-san > summary h2 { font-size: clamp(24px, 2.2vw, 32px); }
.ad .ad-san-corpo .ad-prosa p { font-size: 16px; }

/* o fim da biblioteca: veja também e a data */
.ad-veja { margin-top: clamp(48px, 8vh, 80px); }
.ad-veja .ad-mono { color: var(--cinza); margin-bottom: 12px; }
.ad .ad-data { margin-top: 28px; color: var(--cinza); font-size: 14px; }

@media (max-width: 760px) {
  .ad-folha .ad-vazia, .ad-folha .ad-col-vazia { display: none; }
  .ad-pt-bts { width: 100%; } .ad .ad-pt-bts .ad-bt { flex: 1 1 130px; }
  .ad-pt .ad-trilha a { min-height: 40px; }
  .ad-folha-pe a { min-height: 40px; }
  .ad-arquivo { grid-template-columns: 40px minmax(0, 1fr); }
  .ad-arquivo-ic { width: 40px; height: 48px; }
  .ad-arquivo .ad-bt { grid-row: auto; grid-column: 2; justify-self: start; margin-top: 8px; }
}
@media (max-height: 760px) and (min-width: 761px) { .ad-folha th, .ad-folha td { height: 44px; padding-block: 4px; } .ad-folha thead th { height: 30px; } .ad-folha { margin-top: 24px; } }
`

export function planilha() {
  const C = modulo('app/content/seo/planilha-preco-teto.ts')
  const MONTHS_PT = MESES
  const dataCurtaPt = (iso) => { const [y, m, d] = iso.split('-'); return `${Number(d)} ${MONTHS_PT[Number(m) - 1] ?? m} ${y}` }
  const ext = { ...C, YIELD_EXEMPLO_PERCENTUAL: 6, dataCurtaPt,
    precoTetoBazin: (r, y) => (r > 0 && y > 0 ? r / (y / 100) : null),
    precoTetoGraham: (l, v) => (l > 0 && v > 0 ? Math.sqrt(22.5 * l * v) : null),
    precoTetoProjetivo: (d, y) => (d > 0 && y > 0 ? d / (y / 100) : null) }
  const info = pagina('app/pages/planilha/preco-teto.vue', ext), D = info.dados, tpl = info.template
  info.ld.splice(info.ld.length - 2, 0, { '@context': 'https://schema.org', ...JSONLD.faqJsonLd(C.PLANILHA_PRECO_TETO_FAQ) })
  const ctx = { ...ext, ...D }
  const V = (h) => limpa(vueHtml(h, ctx)).replace(/R\$(?:\s|&nbsp;|\u00a0)?[\d.]+,\d{2}|\d+(?:,\d+)?% \(0,\d+\)|\d+(?:,\d+)?%/g, (m) => `<span style="white-space:nowrap">${m}</span>`)
  const apoio = limpa(tpl.match(/<template #apoio>([\s\S]*?)<\/template>/)[1])
  const atalhos = [...tpl.match(/<template #lado>([\s\S]*?)<\/template>/)[1].matchAll(/<NuLinkSeta to="([^"]+)"[^>]*>([^<]+)<\/NuLinkSeta>/g)].map((m) => ({ to: m[1], r: m[2].trim() }))
  const frase = tpl.match(/<template #frase>([\s\S]*?)<\/template>/)[1]
  const h2Baixar = limpa(frase.match(/<h2 class="ppt__h2">([^<]+)<\/h2>/)[1])
  const dek = limpa(frase.match(/<p class="ppt__dek">([\s\S]*?)<\/p>/)[1])
  const arquivos = [...frase.matchAll(/<a class="ppt__arquivo" :href="(\w+)" download>\s*<span class="ppt__arquivo-nome">([^<]+)<\/span>\s*<span class="ppt__arquivo-nota">([^<]+)<\/span>\s*<span[^>]*>([^<]+)<\/span>/g)].map((m) => ({ href: C[m[1]], nome: m[2], nota: m[3], bt: m[4] }))
  const prosaBaixar = V(frase.match(/<div class="ppt__prosa">([\s\S]*?)<\/div>/)[1])
  const bandas = [...tpl.matchAll(/<CalcBand sanfona title="([^"]+)">([\s\S]*?)<\/CalcBand>/g)].map((m) => {
    const card = m[2].match(/<CalcFormulaCard[\s\S]*?:terms="(\[[\s\S]*?\])"\s*>([\s\S]*?)<\/CalcFormulaCard>/)
    return { titulo: m[1], termos: new Function(`return ${card[1]}`)(), formula: limpa(card[2]), prosa: V(m[2].match(/<div class="ppt__prosa">([\s\S]*?)<\/div>/)[1]) }
  })
  const faqTit = limpa(tpl.match(/<CalcPerguntas[^>]*>\s*<template #titulo>([^<]+)<\/template>/)[1])
  const resposta = (f) => (f.link && f.a.includes(f.link.texto) ? `${esc(f.a.slice(0, f.a.indexOf(f.link.texto)))}<a href="${f.link.to}">${esc(f.link.texto)}</a>${esc(f.a.slice(f.a.indexOf(f.link.texto) + f.link.texto.length))}` : esc(f.a))
  const at = C.PLANILHA_PRECO_TETO_ATUALIZADO.split('-')

  // a planilha do topo: as linhas do CSV publicado, com o exemplo calculado pelas fórmulas dele
  const csv = readFileSync(new URL('../planilhas/preco-teto.csv', import.meta.url), 'utf8').replace(/^﻿/, '').split(/\r?\n/)
  const cab = csv.find((l) => l.startsWith('Método;')).split(';')
  const linhas = csv.filter((l) => /^(Bazin|Graham|Projetivo);/.test(l)).map((l) => l.split(';'))
  const num = (s) => +s.replace(',', '.')
  const metodo = (m) => linhas.filter((l) => l[0] === m)
  const brl = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const b = metodo('Bazin'), g = metodo('Graham'), p = metodo('Projetivo')
  const FOLHA = [
    ['Bazin', `${b[0][3]} ÷ ${b[1][3]}`, num(b[0][3]) / num(b[1][3])],
    ['Graham', `√(22,5 × ${g[0][3]} × ${g[1][3]})`, Math.sqrt(22.5 * num(g[0][3]) * num(g[1][3]))],
    ['Projetivo', `${p[0][3]} ÷ ${p[1][3]}`, num(p[0][3]) / num(p[1][3])],
  ]
  const DOWN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'
  const html = `${cabeca(info, CSS)}
<body class="ad">
${menu('')}
<main>
<section class="ad-pt" id="baixar">
  <div class="ad-pt-grade" aria-hidden="true"></div><div class="ad-pt-cols ad-mono" aria-hidden="true">${'ABCDEFGHIJKLMNOP'.split('').map((l) => `<span>${l}</span>`).join('')}</div>
  <div class="ad-pt-in">
    <div class="ad-pt-txt">
      <nav class="ad-trilha ad-mono" aria-label="Trilha">${D.trilha.map((t, i) => i < D.trilha.length - 1 ? `<a href="${t.path}">${esc(t.name)}</a><span aria-hidden="true">/</span>` : `<span aria-current="page">${esc(t.name)}</span>`).join('')}</nav>
      <h1 class="ad-serifa">${esc(C.PLANILHA_PRECO_TETO_H1)}</h1>
      <p class="ad-pt-apoio">${esc(apoio)}</p>
    </div>
    <div class="ad-folha" aria-label="A planilha, com o exemplo hipotético">
      <div class="ad-folha-aba"><div><b class="ad-mono"><span class="ad-rio" aria-hidden="true"></span>preco-teto.xlsx</b><small class="ad-mono">Exemplo hipotético do arquivo</small></div><div class="ad-pt-bts"><a class="ad-bt ad-bt--tinta" href="${C.PLANILHA_XLSX_PATH}" download>${DOWN}Baixar .xlsx</a><a class="ad-bt ad-bt--linha" href="${C.PLANILHA_CSV_PATH}" download>${DOWN}Baixar .csv</a></div></div>
      <table><thead><tr><th scope="col">${esc(cab[0])}</th><th scope="col" class="ad-col-vazia">${esc(cab[2])}</th><th scope="col">${esc(cab[3])}</th></tr></thead>
      <tbody>${FOLHA.map(([m, conta, v]) => `<tr><th scope="row">${m}</th><td class="ad-vazia"></td><td><span class="ad-res">R$ ${brl(v)}</span><span class="ad-conta">${esc(conta)}</span></td></tr>`).join('')}</tbody></table>
      <div class="ad-folha-pe">${atalhos.map((a) => `<a href="${a.to}">${esc(a.r)} <i aria-hidden="true">→</i></a>`).join('')}</div>
    </div>
  </div>
</section>

<section class="ad-cap ad-borda ad-biblio" id="arquivos">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">Planilha</p>
    <div class="ad-col">
      <h2 class="ad-serifa ad-h2">${esc(h2Baixar)}</h2>
      <p class="ad-dek">${esc(dek)}</p>
      <ul class="ad-arquivos">${arquivos.map((a) => `<li><a class="ad-arquivo" href="${a.href}" download><span class="ad-arquivo-ic">${a.nome.split('.').pop()}</span><span class="ad-arquivo-nome">${esc(a.nome)}</span><span class="ad-arquivo-nota">${esc(a.nota)}</span><span class="ad-bt ad-bt--linha" aria-hidden="true">${esc(a.bt)}</span></a></li>`).join('')}</ul>
      <div class="ad-prosa">${prosaBaixar}</div>
    </div>
  </div>
</section>

<section class="ad-cap ad-cap--painel ad-borda" id="contas">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">As três contas</p>
    <div class="ad-col">${bandas.map((bd, i) => `<details class="ad-san"${i === 0 ? ' open' : ''}><summary><h2 class="ad-serifa">${esc(bd.titulo)}</h2></summary><div class="ad-san-corpo">
      <div class="ad-formula"><p class="ad-formula-f">${esc(bd.formula)}</p>${bd.termos.map((t) => `<div class="ad-formula-t"><b>${esc(t.sym)}</b><i>=</i><span>${esc(t.desc)}</span></div>`).join('')}</div>
      <div class="ad-prosa">${bd.prosa}</div></div></details>`).join('\n')}</div>
  </div>
</section>

<section class="ad-cap ad-borda" id="perguntas">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">Tirar dúvidas</p>
    <div class="ad-col">
      <h2 class="ad-serifa ad-h2">${esc(faqTit)}</h2>
      <div style="margin-top:26px">${C.PLANILHA_PRECO_TETO_FAQ.map((f, i) => `<details class="ad-san" name="ad-faq"${i === 0 ? ' open' : ''}><summary><div>${esc(f.q)}</div></summary><div class="ad-san-corpo"><p>${resposta(f)}</p></div></details>`).join('')}</div>
      <nav class="ad-veja" aria-label="Veja também"><p class="ad-mono">Veja também</p><ul class="ad-fios">${D.vejaTambem.map((l) => `<li><a href="${l.href}"><b>${esc(l.label)}</b><span></span><i class="ad-seta" aria-hidden="true">→</i></a></li>`).join('')}</ul></nav>
      <p class="ad-data">Atualizado em ${at[2]}/${at[1]}/${at[0]}</p>
    </div>
  </div>
</section>
</main>
${fecho({ titulo: 'Durma sabendo como a sua carteira está', texto: 'Junte os seus bancos hoje. A Aportou acompanha a partir de amanhã cedo.', botao: { rotulo: 'Conectar minha carteira', href: '/assinar?quiz=1&amp;de=planilha-preco-teto' } })}
${rodapeScripts('')}`
  return { html, info, conta: { h1: 1, h2: 2 + bandas.length, h3: 0 } }
}
