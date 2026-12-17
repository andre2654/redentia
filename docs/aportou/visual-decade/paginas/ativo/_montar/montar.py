#!/usr/bin/env python3
"""Monta as cinco páginas da família do ativo a partir de conteudo/*.json (o texto de busca copiado
por extrair.mjs das páginas do site) e das peças da identidade em ../_comum.

O texto de busca (title, description, canonical, og, JSON-LD, H1, H2, H3, parágrafos, perguntas e
links) entra como veio. Este script só decide onde cada bloco mora e com que forma. No fim ele
confere a ordem dos títulos contra a página de origem e para se algo mudou.

    python3 montar.py
"""
import html
import json
import re
from pathlib import Path

AQUI = Path(__file__).parent
RAIZ = AQUI.parent
TODAS = {}


def ler(nome):
    return json.loads((AQUI / 'conteudo' / f'{nome}.json').read_text())


def esc(s):
    return html.escape(s, quote=False)


def attr(s):
    return html.escape(s, quote=True)


# ——— o fluxo em seções: o que vem antes do primeiro H2 e cada H2 com os seus blocos ———
def secoes(fluxo):
    antes, lista = [], []
    for b in fluxo:
        if b['t'] == 'h' and b['n'] == 2:
            lista.append({'h': b['x'], 'b': []})
        elif lista:
            lista[-1]['b'].append(b)
        else:
            antes.append(b)
    return antes, lista


def acha(lista, titulo):
    for s in lista:
        if s['h'] == titulo:
            return s
    raise SystemExit(f'sem a seção {titulo!r}')


# ——— as formas de cada bloco ———
def eh_texto(v):
    limpo = re.sub(r'<[^>]+>', '', v)
    return not re.search(r'\d', limpo) and len(limpo.split()) > 2


def nums(pares, classe='av-nums'):
    longo = any(len(re.sub(r'<[^>]+>', '', d)) > 13 for _, dds in pares for d in dds[:1])
    if len(pares) >= 5 or (longo and len(pares) > 2):
        # muitos números, ou números que são frases: linhas de fio, o rótulo à esquerda e o valor à direita
        return '<dl class="av-lin av-lin--bib">' + ''.join(f'<div><dt>{dt}</dt><dd>{dds[0]}</dd></div>' for dt, dds in pares) + '</dl>'
    TX = ' class="av-texto-v"'
    cel = ''.join(
        f'<div><dt>{dt}</dt>' + ''.join(f'<dd{TX if eh_texto(d) else ""}>{d}</dd>' for d in dds) + '</div>'
        for dt, dds in pares)
    return f'<dl class="{classe}" style="--n: {min(len(pares), 5)}">{cel}</dl>'


def eh_num(c):
    limpo = re.sub(r'<[^>]+>', '', c)
    return bool(re.match(r'^[\s−+-]*(R\$|\d)[\d\s.,%R$/açãopor]*$', limpo)) and ('R$' in limpo or '%' in limpo)


def vem(c):
    return re.sub(r'\s*A receber', ' <span class="av-vem">A receber</span>', c)


def tabela(b, ident=None, rotulo=None, extra_th=None):
    NUM = ' class="av-num"'
    cab = ''.join(f'<th scope="col"{NUM if i == len(b["cab"]) - 1 and len(b["cab"]) > 1 else ""}>{esc(c)}</th>' for i, c in enumerate(b['cab']))
    linhas = []
    for r in b['linhas']:
        cel = []
        for i, c in enumerate(r):
            num = ' class="av-num"' if (i == len(r) - 1 and len(r) > 1) or eh_num(c) and i > 0 else ''
            cel.append(f'<th scope="row">{vem(c)}</th>' if i == 0 else f'<td{num}>{vem(c)}</td>')
        linhas.append('<tr>' + ''.join(cel) + '</tr>')
    pe = ''.join('<tr>' + ''.join((f'<th scope="row">{c}</th>' if i == 0 else f'<td class="av-num">{c}</td>') for i, c in enumerate(r)) + '</tr>' for r in b.get('pe') or [])
    idt = f' id="{ident}"' if ident else ''
    cap = f'<caption class="ad-so-leitor">{esc(rotulo)}</caption>' if rotulo else ''
    return (f'<div class="av-tab-caixa"><table class="av-tab"{idt}>{cap}<thead><tr>{cab}</tr></thead><tbody>{"".join(linhas)}</tbody>'
            + (f'<tfoot>{pe}</tfoot>' if pe else '') + '</table></div>')


def faq(b, ident, nome):
    itens = []
    for i, it in enumerate(b['itens']):
        itens.append(f'<details name="{nome}"{" open" if i == 0 else ""}><summary>{esc(it["q"])}</summary><div>{it["a"]}</div></details>')
    n = len(itens)
    ver = (f'<button type="button" class="ad-ver" data-lista="{ident}" data-mais="Ver as {n} perguntas" data-menos="Ver menos perguntas" hidden>Ver as {n} perguntas</button>'
           if n > 8 else '')
    return f'<div class="ad-faq-l ad-lista" id="{ident}">{"".join(itens)}</div>{ver}'


def barras(b, extra_leg=''):
    # "2021: R$ 5,65 por ação" → barra com o valor em cima e o ano embaixo
    itens = []
    for it in b['itens']:
        rot, val = it.split(':', 1)
        v = float(re.search(r'[\d.,]+', val.replace('.', '')).group().replace(',', '.'))
        itens.append((rot.replace('Últimos 12 meses', '12 meses'), val.replace(' por ação', '').strip(), v))
    maior = max(v for *_, v in itens)
    ULT = ' class="av-ultima"'
    li = ''.join(
        f'<li{ULT if k == len(itens) - 1 else ""} aria-label="{attr(b["itens"][k])}"><b>{esc(val)}</b><i style="--h: {v / maior * 86 + 2:.1f}"></i><span>{esc(rot)}</span></li>'
        for k, (rot, val, v) in enumerate(itens))
    return f'<ol class="av-barras" style="--n: {len(itens)}" aria-label="{attr(b["rotulo"])}">{li}</ol>'


def lista_links(itens, classe='ad-fios ad-fios--h3', ident=None):
    def tit(it):
        # o cartão da análise completa não tinha H3 na página de origem: fica sem título de seção
        return f'<h3>{esc(it["titulo"])}</h3>' if it.get('h3', True) else f'<b class="av-h3-como">{esc(it["titulo"])}</b>'
    li = ''.join(
        f'<li><a href="{attr(it["href"])}"><span class="av-t">{tit(it)}<p>{esc(it["texto"])}</p></span><i class="ad-seta" aria-hidden="true">→</i></a></li>'
        for it in itens)
    idt = f' id="{ident}"' if ident else ''
    return f'<ul class="{classe}"{idt}>{li}</ul>'


def veja(itens, mais=None, rotulo='Veja também'):
    lis = ''.join(f'<li>{x}</li>' for x in itens)
    extra = ''
    if mais:
        extra = f'<details><summary>{esc(mais[0])}</summary><ul>{"".join(f"<li>{x}</li>" for x in mais[1])}</ul></details>'
    return f'<nav class="ad-veja" aria-label="{attr(rotulo)}"><p>{esc(rotulo)}</p><ul>{lis}</ul>{extra}</nav>'


def prosa(blocos):
    """Blocos corridos (parágrafos, listas, números, tabelas) na coluna de leitura."""
    out, ps = [], []

    def fecha():
        if ps:
            out.append('<div class="ad-prosa">' + ''.join(ps) + '</div>')
            ps.clear()
    for b in blocos:
        t = b['t']
        if t == 'p':
            ps.append(f'<p>{b["x"]}</p>')
        elif t == 'ul':
            ps.append('<ul>' + ''.join(f'<li>{x}</li>' for x in b['itens']) + '</ul>')
        elif t == 'h' and b['n'] == 3:
            fecha(); out.append(f'<h3 class="ad-h3">{esc(b["x"])}</h3>')
        elif t == 'dl':
            fecha(); out.append(nums(b['pares']))
        elif t == 'table':
            fecha(); out.append(tabela(b))
        elif t == 'citacao':
            fecha(); out.append(f'<blockquote class="av-citacao">{b["x"]}</blockquote>')
        elif t == 'barras':
            fecha(); out.append(barras(b))
        elif t == 'a':
            ps.append(f'<p><a href="{attr(b["href"])}">{esc(b["x"])}</a></p>')
        elif t == 'txt':
            ps.append(f'<p>{b["x"]}</p>')
        elif t == 'botao':
            continue
        else:
            raise SystemExit(f'bloco sem forma: {b}')
    fecha()
    return ''.join(out)


# ——— as peças fixas ———
LOGO = ('<svg viewBox="-2 -40 681 178" role="img" aria-label="Aportou"><g fill="none" stroke="currentColor" stroke-width="25"><circle cx="50" cy="50" r="37.5"/><circle cx="173" cy="50" r="37.5"/><circle cx="280.5" cy="50" r="37.5"/><circle cx="520.5" cy="50" r="37.5"/><path d="M593.5 2 V54 A35.25 35.25 0 0 0 664 54"/></g><g fill="currentColor"><rect x="83" y="2" width="25" height="98"/><path d="M121 2 H146 V124 A12 12 0 0 1 134 136 H121 Z"/><path d="M340 100 V26 A26 26 0 0 1 366 0 H399 V23 H372 Q365 23 365 31 V100 Z"/><path d="M408 -25 Q408 -38 421 -38 H433 V62 Q433 77 448 77 H463 V101 H440 Q408 101 408 69 Z"/><rect x="651.5" y="2" width="25" height="98"/></g>'
        '<path {band} d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>')


def cabeca(dados, extra=''):
    head = '\n'.join(dados['head'])
    ld = '\n'.join(f'<script type="application/ld+json">{j}</script>' for j in dados['jsonld'])
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- texto de busca copiado por script da página do site ({esc(dados["fonte"])}) -->
{head}
{ld}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=JetBrains+Mono:wght@400&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;1,6..72,300&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../_comum/base.css">
<link rel="stylesheet" href="../_comum/aberturas.css">
{extra}
</head>
<body class="ad">
'''


AZUL = 'fill="#2563eb"'


def menu(links):
    nav = ''.join(f'<a href="{h}">{esc(t)}</a>' for h, t in links)
    return (f'<header class="ad-menu"><a class="ad-marca" href="/" aria-label="Aportou, início">{LOGO.format(band=AZUL)}</a>'
            f'<nav aria-label="Nesta página">{nav}</nav>'
            '<div class="ad-menu-acoes"><a class="ad-bt ad-bt--nada" href="/login">Entrar</a><a class="ad-bt ad-bt--tinta" href="/assinar?quiz=1&amp;de=topo">Criar conta</a></div></header>\n')


def trilha(itens):
    lis = ''.join(f'<li>{x}</li>' for x in itens)
    return f'<nav class="ad-so-leitor" aria-label="Você está em"><ol>{lis}</ol></nav>'


def topo(h1, numero, linha, pergunta, troca, ilus, extra_graf='', trilha_html='', rotulo_troca='Escolha', curta='Ilustração · contorno de exemplo · 11/12/2026'):
    botoes = ''.join(f'<button type="button" data-escolha="{attr(v)}" aria-pressed="{"true" if on else "false"}">{esc(t)}</button>' for v, t, on in troca)
    linha_html = ''.join(f'<span>{x}</span>' for x in linha)
    return f'''<section class="av-topo" id="topo">
  <div class="av-palco ad-quadro"><canvas class="ad-ceu" data-hora="0" aria-hidden="true"></canvas><span class="ad-grao"></span>
    <div class="av-graf" id="av-graf"><canvas aria-hidden="true"></canvas>{extra_graf}<span class="av-ilus ad-mono">{ilus}</span><span class="av-ilus-curta ad-mono" aria-hidden="true">{curta}</span></div>
    <div class="av-texto">
      {trilha_html}
      <h1 class="av-h1 ad-serifa">{esc(h1)}</h1>
      <p class="av-numero ad-serifa" id="av-numero" aria-live="polite">{numero}</p>
      <p class="av-linha" id="av-linha" aria-live="polite">{linha_html}</p>
    </div>
    <div class="av-vidro"><p class="av-pergunta ad-serifa">{pergunta}</p><div class="av-troca" role="group" aria-label="{attr(rotulo_troca)}">{botoes}</div></div>
  </div>
</section>
'''


def convite(rotulo, titulo, dek, botao, href, pe='2.000 cenários possíveis · ilustração do método'):
    return f'''<section class="ad-cen" aria-labelledby="cen-titulo">
  <div class="ad-cen-quadro ad-painel--noite">
    <canvas class="ad-cen-leque" aria-hidden="true"></canvas><span class="ad-grao"></span>
    <div class="ad-cen-texto">
      <p class="ad-mono ad-cen-rotulo">{esc(rotulo)}</p>
      <p class="ad-serifa ad-cen-t" id="cen-titulo">{esc(titulo)}</p>
      <p class="ad-cen-dek">{esc(dek)}</p>
      <a class="ad-bt ad-bt--claro" href="{attr(href)}">{esc(botao)}</a>
    </div>
    <p class="ad-mono ad-cen-topo" aria-hidden="true">Daqui a 5 anos</p>
    <p class="ad-mono ad-cen-pe">{esc(pe)}</p>
  </div>
</section>
'''


def convite_papel(titulo, frase, botao, href):
    return f'''<section class="av-convite" aria-label="{attr(titulo)}">
  <span class="ad-rio" aria-hidden="true"></span>
  <p class="ad-serifa av-convite-t">{esc(titulo)}</p>
  <p class="av-convite-p">{esc(frase)}</p>
  <a class="ad-bt ad-bt--tinta" href="{attr(href)}">{esc(botao)}</a>
</section>
'''


def fecho(titulo, frase, botao, href):
    return f'''<section class="ad-fecho">
  <div class="ad-quadro">
    <canvas class="ad-ceu" data-hora="1" aria-hidden="true"></canvas><span class="ad-grao"></span>
    <div class="ad-fecho-txt"><p class="ad-serifa ad-fecho-t">{esc(titulo)}</p><p>{esc(frase)}</p><a class="ad-bt ad-bt--claro" href="{attr(href)}">{esc(botao)}</a><a class="ad-fecho-link" href="/institucional/how-works">Como funciona</a></div>
    {LOGO.format(band='class="ad-fecho-band"').replace('<svg ', '<svg class="ad-fecho-logo" ', 1)}
  </div>
</section>
'''


def indice(itens):
    li = ''.join(f'<li><a href="#{a}"><b>{esc(t)}</b><span>{esc(s)}</span><i class="ad-seta" aria-hidden="true">→</i></a></li>' for a, t, s in itens)
    return f'''<section class="ad-bib ad-borda" aria-label="Nesta página">
  <div class="ad-cap-grade"><p class="ad-mono ad-cap-rotulo">Nesta página</p><ul class="ad-fios ad-indice">{li}</ul></div>
</section>
'''


def capitulo(ident, rotulo, corpo, painel=False):
    return f'''<section class="ad-cap{" ad-cap--painel" if painel else ""} ad-borda" id="{ident}">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">{esc(rotulo)}</p>
    <div class="ad-col">{corpo}</div>
  </div>
</section>
'''


def sanfona(titulo, corpo, aberta=False, ident=None):
    idt = f' id="{ident}"' if ident else ''
    return f'<details class="ad-san"{idt}{" open" if aberta else ""}><summary><h2 class="ad-serifa">{esc(titulo)}</h2></summary><div class="ad-san-corpo">{corpo}</div></details>'


def h2(titulo, mais=False, ident=None):
    idt = f' id="{ident}"' if ident else ''
    return f'<h2 class="ad-serifa ad-h2{" ad-h2--mais" if mais else ""}"{idt}>{esc(titulo)}</h2>'


def pe_html(scripts):
    s = ''.join(f'<script src="{x}"></script>' for x in scripts)
    return f'{s}\n</body>\n</html>\n'


# ——— a série de proventos da PETR4, copiada do histórico da página de dividendos ———
def dados_petr4():
    d = ler('dividendos-petr4')
    _, ss = secoes(d['fluxo'])
    hist = next(b for b in acha(ss, 'Pagamento por pagamento.')['b'] if b['t'] == 'table')
    linhas = [{'com': r[0], 'pag': r[1], 'tipo': re.sub(r'\s*\(anunciado\)', '', r[2]), 'v': r[3], 'anunciado': '(anunciado)' in r[2]} for r in hist['linhas']]
    ir = ler('imposto-de-renda-petr4')
    _, si = secoes(ir['fluxo'])
    pagos = next(b for b in acha(si, 'Proventos de PETR4 pagos em 2026')['b'] if b['t'] == 'table')
    at = ler('ativo-petr4')
    _, sa = secoes(at['fluxo'])
    u12 = next(b for b in acha(sa, 'Histórico de proventos da PETR4')['b'] if b['t'] == 'table')
    ultimos12 = [{'com': r[0].replace(' A receber', ''), 'v': r[1], 'vem': 'A receber' in r[0]} for r in u12['linhas']]
    js = ('// gerado por _montar/montar.py: o histórico de proventos da PETR4 como está na página /dividendos/PETR4\n'
          '// (avisos de proventos da B3, salvos em 11/12/2026), os pagos em 2026 da página /imposto-de-renda/PETR4\n// e os 12 meses por data com da tabela de /asset/PETR4.\n'
          f'window.AV_PETR4 = {json.dumps({"historico": linhas, "pagos2026": pagos["linhas"], "ultimos12": ultimos12}, ensure_ascii=False)};\n')
    (RAIZ / '_comum' / 'petr4-proventos.js').write_text(js)


# ——— a conferência: os títulos saem na mesma ordem da página de origem ———
def conferir(nome, dados, saida, pular=()):
    orig = []
    for b in dados['fluxo']:
        if b['t'] == 'h' and b['x'] not in pular:
            orig.append((b['n'], b['x']))
        elif b['t'] == 'cartao':
            orig.append((3, b['titulo']))
        elif b['t'] in ('ul', 'ol'):
            orig += [(3, it['titulo']) for it in b['itens'] if isinstance(it, dict)]
    novo = [(int(m.group(1)), re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', m.group(2)))).strip())
            for m in re.finditer(r'<h([1-4])[^>]*>(.*?)</h\1>', saida, re.S)]
    novo = [h for h in novo if h[1] in {x for _, x in orig}]
    if novo != orig:
        for a, b in zip(orig, novo + [None] * len(orig)):
            print('  ', 'OK ' if a == b else 'XX ', a, '|', b)
        raise SystemExit(f'{nome}: a ordem dos títulos mudou')
    titulo = re.search(r'<title>(.*?)</title>', saida).group(1)
    assert titulo == re.search(r'<title[^>]*>(.*?)</title>', dados['head'][0]).group(1), titulo
    fq_orig = sum(len(b['itens']) for b in dados['fluxo'] if b['t'] == 'faq')
    fq_novo = len(re.findall(r'<details name="faq', saida))
    assert fq_orig == fq_novo, (nome, fq_orig, fq_novo)
    links_orig = {b['href'] for b in dados['fluxo'] if b['t'] == 'a'} | {m for b in dados['fluxo'] for m in re.findall(r'href="([^"]+)"', json.dumps(b, ensure_ascii=False).replace('\\"', '"'))}
    links_orig |= {b['href'] for b in dados['fluxo'] if b['t'] == 'cartao'}
    links_orig |= {it['href'] for b in dados['fluxo'] if b['t'] in ('ul', 'ol') for it in b['itens'] if isinstance(it, dict)}
    links_novo = set(html.unescape(x) for x in re.findall(r'href="([^"]+)"', saida))
    falta = {x for x in links_orig if html.unescape(x) not in links_novo}
    if falta:
        raise SystemExit(f'{nome}: faltam links {falta}')
    print(f'{nome}: {len(orig)} títulos na ordem, {fq_novo} perguntas, {len(links_orig)} links da origem presentes, title "{titulo}"')


def escrever(nome, saida):
    pasta = RAIZ / nome
    pasta.mkdir(exist_ok=True)
    (pasta / 'index.html').write_text(saida)


if __name__ == '__main__':
    import paginas
    dados_petr4()
    for nome, montar in paginas.TODAS.items():
        d = ler(nome)
        saida, pular = montar(d)
        conferir(nome, d, saida, pular)
        escrever(nome, saida)
