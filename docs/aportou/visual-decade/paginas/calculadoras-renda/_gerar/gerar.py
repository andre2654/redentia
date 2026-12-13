# Monta as páginas da família "calculadoras de juros e renda fixa" na identidade da Aportou.
# O texto de busca (title, metas, JSON-LD, H1, H2/H3, parágrafos, perguntas, links) vem por script de
# fonte/<pagina>.json, extraído do HTML do servidor da página atual por extrair.mjs. Nada é redigitado.
# Cada página tem o topo, o cartão e a conta em paginas/<pagina>.html e paginas/<pagina>.js.
#   python3 gerar.py            (todas)       python3 gerar.py cdb    (uma)
import json, os, re, sys, html as H

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(AQUI)
ler = lambda p: open(os.path.join(AQUI, p), encoding='utf-8').read()
CSS, JS = ler('base.css'), ler('base.js')

LOGO = '<svg viewBox="-2 -40 681 178" role="img" aria-label="Aportou"><g fill="none" stroke="currentColor" stroke-width="25"><circle cx="50" cy="50" r="37.5"/><circle cx="173" cy="50" r="37.5"/><circle cx="280.5" cy="50" r="37.5"/><circle cx="520.5" cy="50" r="37.5"/><path d="M593.5 2 V54 A35.25 35.25 0 0 0 664 54"/></g><g fill="currentColor"><rect x="83" y="2" width="25" height="98"/><path d="M121 2 H146 V124 A12 12 0 0 1 134 136 H121 Z"/><path d="M340 100 V26 A26 26 0 0 1 366 0 H399 V23 H372 Q365 23 365 31 V100 Z"/><path d="M408 -25 Q408 -38 421 -38 H433 V62 Q433 77 448 77 H463 V101 H440 Q408 101 408 69 Z"/><rect x="651.5" y="2" width="25" height="98"/></g>{band}</svg>'
BAND = '<path {a}d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/>'


def cabeca(d, css_pagina):
    metas = '\n'.join(d['metas'])
    ld = '\n'.join(f'<script type="application/ld+json">{x}</script>' for x in d['ld'])
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{d['title']}</title>
{metas}
{ld}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=JetBrains+Mono:wght@400&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;1,6..72,300&display=swap" rel="stylesheet">
<style>
{CSS}
/* ——— o que é desta página ——— */
{css_pagina}
</style>
</head>
<body class="ad">
'''


def menu(nav, de):
    links = ''.join(f'<a href="{h}">{t}</a>' for t, h in nav)
    return f'''<header class="ad-menu">
  <a class="ad-marca" href="/" aria-label="Aportou, início">{LOGO.format(band=BAND.format(a='fill="#2563eb" '))}</a>
  <nav>{links}</nav>
  <div class="ad-menu-acoes"><a class="ad-bt ad-bt--nada" href="/login">Entrar</a><a class="ad-bt ad-bt--tinta" href="/assinar?quiz=1&amp;de=topo">Criar conta</a></div>
</header>
'''


def trilha(d):
    partes = []
    for i, t in enumerate(d['trilha']):
        partes.append(f'<li>{H.escape(t["t"])}</li>' if t['href'] else f'<li aria-current="page">{H.escape(t["t"])}</li>')
    return f'<nav class="ad-so-leitor" aria-label="Trilha"><ol>{"".join(partes)}</ol></nav>'


# ——— os blocos da biblioteca ———
def sanfona(b, aberta=False):
    nivel = b.get('nivel', 2)
    if nivel == 3:
        return f'<details class="ad-san ad-san--h3"{" open" if aberta else ""}><summary><h3 class="ad-san-h">{H.escape(b["h2"])}</h3></summary><div class="ad-san-corpo"><div class="ad-prosa">{b["html"]}</div></div></details>'
    return f'<details class="ad-san"{" open" if aberta else ""}><summary><h2 class="ad-serifa">{H.escape(b["h2"])}</h2></summary><div class="ad-san-corpo"><div class="ad-prosa">{b["html"]}</div></div></details>'


def visivel(b, mais=True, id_=None, extra_depois_h2=''):
    corpo = b['html']
    # a primeira frase solta vira o "dek" (apoio cinza) quando é curta e vem antes de uma lista
    m = re.match(r'^<p>(.{0,240}?)</p>(?=<ul class="ad-fios)', corpo)
    dek = ''
    if m:
        dek, corpo = f'<p class="ad-dek">{m.group(1)}</p>', corpo[m.end():]
        return f'<h2 class="ad-serifa ad-h2{" ad-h2--mais" if mais else ""}"{f" id={chr(34)}{id_}{chr(34)}" if id_ else ""}>{H.escape(b["h2"])}</h2>{extra_depois_h2}{dek}{corpo}'
    if corpo.startswith('<ul class="ad-fios'): return f'<h2 class="ad-serifa ad-h2{" ad-h2--mais" if mais else ""}">{H.escape(b["h2"])}</h2>{extra_depois_h2}{corpo}'
    return f'<h2 class="ad-serifa ad-h2{" ad-h2--mais" if mais else ""}"{f" id={chr(34)}{id_}{chr(34)}" if id_ else ""}>{H.escape(b["h2"])}</h2>{extra_depois_h2}<div class="ad-prosa" style="margin-top:18px">{corpo}</div>'


def faq(b, visiveis=8):
    itens = ''.join(f'<details name="ad-faq"{" open" if i == 0 else ""}><summary><div>{H.escape(x["q"])}</div></summary><div class="ad-faq-r">{x["a"]}</div></details>' for i, x in enumerate(b['itens']))
    n = len(b['itens'])
    ver = f'<button type="button" class="ad-ver" data-lista="lista-faq" data-mais="Ver as {n} perguntas" data-menos="Ver menos perguntas" hidden>Ver as {n} perguntas</button>' if n > visiveis else ''
    dek = f'<p class="ad-dek">{H.escape(b["dek"])}</p>' if b.get('dek') else ''
    return f'<h2 class="ad-serifa ad-h2">{H.escape(b["h2"])}</h2>{dek}<div class="ad-faq-l ad-lista" id="lista-faq">{itens}</div>{ver}'


def veja(b):
    if not b: return ''
    return f'<nav class="ad-veja" aria-label="{H.escape(b["titulo"])}"><p>{H.escape(b["titulo"])}</p>' + ''.join(f'<a href="{x["href"]}">{H.escape(x["t"])}</a>' for x in b['links']) + '</nav>'


def fonte(b):
    return f'<div class="ad-fonte">{b["html"]}</div>' if b else ''


def banda(h2, dek, botao, href, link=None, rotulo='Os 2.000 cenários'):
    ln = f'<a class="ad-cen-link" href="{link[1]}">{link[0]}</a>' if link else ''
    return f'''<section class="ad-cen" aria-labelledby="cen-titulo">
  <div class="ad-cen-quadro ad-painel--noite">
    <canvas class="ad-cen-leque" id="cen-leque" aria-hidden="true"></canvas>
    <span class="ad-grao"></span>
    <div class="ad-cen-texto">
      <p class="ad-mono ad-cen-rotulo">{rotulo}</p>
      <h2 class="ad-serifa" id="cen-titulo">{H.escape(h2)}</h2>
      <p class="ad-cen-dek">{dek}</p>
      <a class="ad-bt ad-bt--claro" href="{href}">{botao}</a>{ln}
    </div>
    <p class="ad-mono ad-cen-topo" aria-hidden="true">Daqui a 5 anos</p>
    <p class="ad-mono ad-cen-pe">2.000 cenários possíveis · ilustração do método</p>
  </div>
</section>
'''


def fecho(titulo, texto, botao, href, link=None, h2=True):
    t = f'<h2 class="ad-serifa">{H.escape(titulo)}</h2>' if h2 else f'<p class="ad-serifa ad-fecho-t">{H.escape(titulo)}</p>'
    ln = f'<a class="ad-fecho-link" href="{link[1]}">{link[0]}</a>' if link else ''
    return f'''<section class="ad-fecho">
  <div class="ad-quadro">
    <canvas class="ad-ceu" data-hora="1"></canvas><span class="ad-grao"></span>
    <div class="ad-fecho-txt">{t}<p>{texto}</p><a class="ad-bt ad-bt--claro" href="{href}">{botao}</a>{ln}</div>
    <svg class="ad-fecho-logo" viewBox="-2 -40 681 178" role="img" aria-label="Aportou">{LOGO[LOGO.index('<g'):LOGO.rindex('{band}')]}{BAND.format(a='class="ad-fecho-band" ')}</svg>
  </div>
</section>
'''


def biblioteca(capitulos):
    """capitulos: [(id, rotulo, resumo, painel, html)]"""
    indice = ''.join(f'<li><a href="#{c[0]}"><b>{c[1]}</b><span>{c[2]}</span><i class="ad-seta" aria-hidden="true">→</i></a></li>' for c in capitulos if c[1])
    s = f'''<section class="ad-bib ad-borda" aria-label="Nesta página">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">Nesta página</p>
    <ul class="ad-fios ad-indice">{indice}</ul>
  </div>
</section>
'''
    for cid, rot, _, painel, corpo in capitulos:
        if cid is None: s += corpo; continue
        s += f'''<section class="ad-cap{" ad-cap--painel" if painel else ""} ad-borda" id="{cid}">
  <div class="ad-cap-grade">
    <p class="ad-mono ad-cap-rotulo">{rot}</p>
    <div class="ad-col">{corpo}</div>
  </div>
</section>
'''
    return s


def montar(nome, d, css, corpo_main, js_pagina, nav):
    corpo_main = re.sub(r'R\$ (?=[\d−-])', 'R$&nbsp;', corpo_main)
    # link curto no meio do texto não parte em duas linhas (a caixa de um link partido cobre o vizinho)
    corpo_main = re.sub(r'<a href="([^"]*)"([^>]*)>([^<]{1,44})</a>', lambda m: f'<a class="nw" href="{m.group(1)}"{m.group(2)}>{m.group(3)}</a>' if 'class=' not in m.group(2) else m.group(0), corpo_main)
    pagina = cabeca(d, css) + menu(nav, nome) + '<main>\n' + corpo_main + f'\n<script>\n{JS}\n</script>\n<script>\n{js_pagina}\n</script>\n</body>\n</html>\n'
    pasta = os.path.join(RAIZ, nome); os.makedirs(pasta, exist_ok=True)
    open(os.path.join(pasta, 'index.html'), 'w', encoding='utf-8').write(pagina)
    conferir(nome, d, pagina)


def conferir(nome, d, pagina):
    """confere o texto de busca contra a página atual: title, H1, a ordem dos H2 e H3, perguntas e links internos"""
    so = lambda s: re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', '', s))).strip()
    def titulos(s, ignora=()):
        corpo = s[s.find('<body'):]
        corpo = re.sub(r'<footer class="nfa.*', '', corpo, flags=re.S)
        return [(n, so(t)) for n, t in re.findall(r'<h([1-3])[^>]*>(.*?)</h\1>', corpo, re.S) if so(t) not in ignora]
    bruto = open(f'/private/tmp/claude-501/s/497417947819/scratchpad/vivo/{nome}.html', encoding='utf-8').read() if os.path.exists(f'/private/tmp/claude-501/s/497417947819/scratchpad/vivo/{nome}.html') else None
    novo = titulos(pagina)
    t_novo = re.search(r'<title>(.*?)</title>', pagina).group(1)
    erros = []
    if t_novo != d['title']: erros.append(f'title: {t_novo!r} != {d["title"]!r}')
    if bruto:
        velho = [x for x in titulos(bruto) if x[1] != 'O mercado da semana, num e-mail só.']
        if velho != novo:
            import difflib
            erros.append('títulos diferentes:\n' + '\n'.join(difflib.unified_diff([f'h{a} {b}' for a, b in velho], [f'h{a} {b}' for a, b in novo], lineterm='', n=0)))
        lv = sorted(set(re.findall(r'href="(/[^"#]*)"', bruto[bruto.find('<main'):bruto.find('<footer class="nfa')])))
        ln = set(re.findall(r'href="(/[^"#]*)"', pagina.replace('&amp;', '&')))
        lv = [x.replace('&amp;', '&') for x in lv]
        falta = [x for x in lv if x not in ln and not x.startswith('/_nuxt') and x != '/institucional/privacy']
        if falta: erros.append('links internos que sumiram: ' + ', '.join(falta))
    print(f'{nome}: {len(novo)} títulos (h1–h3), title ok' if not erros else f'{nome}:\n  ' + '\n  '.join(erros))


if __name__ == '__main__':
    import importlib.util
    quais = sys.argv[1:] or ['calculadoras', 'juros-compostos', 'cdb', 'cdi', 'selic', 'quanto-investir', 'aposentadoria']
    for nome in quais:
        d = json.load(open(os.path.join(AQUI, 'fonte', nome + '.json'), encoding='utf-8'))
        spec = importlib.util.spec_from_file_location(nome, os.path.join(AQUI, 'paginas', nome + '.py'))
        mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
        mod.gerar(d, globals())
