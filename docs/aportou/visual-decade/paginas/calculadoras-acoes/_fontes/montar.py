#!/usr/bin/env python3
"""Monta as páginas da família a partir de um molde escrito à mão (_fontes/<pagina>.html) e do texto de busca
copiado por script da página atual do site (_fontes/extraido/<pagina>.json, gerado por extrair.mjs).

No molde, cada marca vira um pedaço:
  <!--@cabeca-->                 title, description, canonical, og e JSON-LD da página atual (sem o Organization global)
  <!--@menu-->  <!--@logo-->     o menu de cima e o logo grande do fecho, iguais aos da referência
  <!--@san Título [aberto]-->    o bloco cujo título é esse, numa sanfona (o título segue H2 ou H3, como no site)
  <!--@faq Título-->             as perguntas, em lista de sanfonas, com "ver todas" acima de oito
  <!--@fios Título-->            uma lista de cartões-link (rankings, ferramentas, leituras) em lista de fios
  <!--@lista Título-->           uma lista grande de links (cenários) em lista de fios, oito à vista
  <!--@prosa Título-->           um bloco de texto corrido com o título em serifa
  <!--@corpo Título-->           só o miolo do bloco, sem o título (para quando o título vai em outro lugar)
  <!--@veja-->                   o "Veja também" do pé
  <!--@p Começo do texto-->      um parágrafo solto da página atual, pelo começo do texto

  python3 montar.py [pagina ...]
"""
import json, re, sys, copy, html
import xml.etree.ElementTree as ET
from pathlib import Path

AQUI = Path(__file__).parent
RAIZ = AQUI.parent
PAGINAS = {  # pasta de saída -> nome do extraído
    'preco-teto-bazin': 'preco-teto_bazin', 'preco-teto-fii': 'preco-teto_fii', 'dividend-yield': 'dividend-yield',
    'imposto-renda': 'imposto-renda', 'ir-dividendos-jcp': 'ir-dividendos-jcp', 'acoes': 'acoes',
}
MENU_LOGO = open('/Users/saraiva/.claude/skills/aportou-identidade/assets/calculadora/index.html', encoding='utf-8').read()
SVG_MENU = re.search(r'<a class="ad-marca"[^>]*>(<svg.*?</svg>)</a>', MENU_LOGO, re.S).group(1)
SVG_FECHO = re.search(r'(<svg class="ad-fecho-logo".*?</svg>)', MENU_LOGO, re.S).group(1)


def txt(e):
    return ' '.join(''.join(e.itertext()).split())


def norm(s):
    return ' '.join(s.replace(' ', ' ').split()).strip().rstrip('.').lower()


def ser(e):
    return ET.tostring(e, encoding='unicode', method='html', short_empty_elements=False)


class Pagina:
    def __init__(self, nome):
        d = json.load(open(AQUI / 'extraido' / f'{nome}.json', encoding='utf-8'))
        self.cab = d['cabeca']
        self.raiz = ET.fromstring('<root>' + d['miolo'] + '</root>')
        self.usados = set()

    def titulo_de(self, el):
        for c in el:
            if c.tag == 'summary':
                h = c.find('.//h2') if c.find('.//h2') is not None else c.find('.//h3')
                return (h.tag if h is not None else 'p'), (txt(h) if h is not None else txt(c))
            if c.tag in ('h2', 'h3'):
                return c.tag, txt(c)
        return None, None

    def bloco(self, titulo):
        alvo = norm(titulo)
        for el in self.raiz.iter():
            if el.tag in ('section', 'details', 'article'):
                tag, t = self.titulo_de(el)
                if t and norm(t) == alvo:
                    return el, tag, t
        raise SystemExit(f'não achei o bloco "{titulo}"')

    # o miolo de um bloco, sem o título, com as classes da identidade
    def corpo(self, el, pular_titulo=True):
        partes = [el.text or '']
        primeiro = pular_titulo and el.find('summary') is None
        for c in el:
            pula = c.tag == 'summary' or c.tag == 'button' or c.tag == 'input' or (primeiro and c.tag in ('h2', 'h3'))
            if c.tag in ('h2', 'h3') and primeiro:
                primeiro = False
            if not pula:
                partes.append(self.converter(c))
            partes.append(c.tail or '')
        return ''.join(partes).strip()

    def converter(self, c):
        c = copy.deepcopy(c)
        for b in list(c.iter()):
            for f in list(b):
                if f.tag in ('button', 'input'):
                    # o texto que vem depois do botão continua
                    i = list(b).index(f)
                    cauda = f.tail or ''
                    b.remove(f)
                    if i > 0:
                        ant = list(b)[i - 1]
                        ant.tail = (ant.tail or '') + cauda
                    else:
                        b.text = (b.text or '') + cauda
        for b in c.iter():
            cls = b.get('class', '')
            if b.tag == 'div' and cls == 'formula':
                b.set('class', 'ad-form')
                for p in b:
                    p.set('class', 'ad-form-f ad-serifa' if p.get('class') == 'f' else 'ad-form-t')
            elif b.tag == 'table':
                b.set('class', 'ad-tab')
            elif b.tag == 'p' and cls == 'solto':
                del b.attrib['class']
            elif b.tag == 'a' and cls == 'cartao':
                del b.attrib['class']
            elif b.tag == 'h2':
                b.set('class', 'ad-sub-h ad-serifa ad-h2')
        s = ser(c)
        if c.tag == 'table':
            s = f'<div class="ad-tab-rolo">{s}</div>'
        return s

    def san(self, titulo, aberto=False):
        el, tag, t = self.bloco(titulo)
        sub = ' ad-san--sub' if tag == 'h3' else ''
        return (f'<details class="ad-san{sub}"{" open" if aberto else ""}><summary><{tag} class="ad-serifa">{html.escape(t, False)}</{tag}></summary>'
                f'<div class="ad-san-corpo"><div class="ad-prosa">{self.corpo(el)}</div></div></details>')

    def dek_e_resto(self, el):
        dek = [c for c in el if c.tag == 'p']
        return dek

    def faq(self, titulo):
        el, tag, t = self.bloco(titulo)
        itens = [d for d in el.iter('details') if d.get('class') == 'faq']
        deks = [c for c in el if c.tag == 'p']
        out = [f'<h2 class="ad-serifa ad-h2">{html.escape(t, False)}</h2>']
        for p in deks:
            out.append(f'<p class="ad-dek">{self.corpo(p, False) if len(p) else html.escape(txt(p), False)}</p>')
        lis = []
        for k, d in enumerate(itens):
            q = txt(d.find('summary'))
            a = d.find('p')
            resp = (a.text or '') + ''.join(self.converter(x) + (x.tail or '') for x in a)
            lis.append(f'<details name="ad-faq"{" open" if k == 0 else ""}><summary><div>{html.escape(q, False)}</div></summary><p>{resp.strip()}</p></details>')
        id_ = 'lista-faq'
        out.append(f'<div class="ad-faq-l ad-lista" id="{id_}" data-visiveis="8">{"".join(lis)}</div>')
        if len(itens) > 8:
            out.append(f'<button type="button" class="ad-ver" data-lista="{id_}" data-mais="Ver as {len(itens)} perguntas" data-menos="Ver menos perguntas" hidden>Ver as {len(itens)} perguntas</button>')
        return '\n'.join(out)

    def _cartoes(self, ul, ident=None, ver=None):
        lis = []
        for li in ul.findall('li'):
            a = li.find('a')
            if a is None:
                continue
            h3, b, span = a.find('h3'), a.find('b'), a.find('span')
            if h3 is not None:
                cab = f'<h3>{html.escape(txt(h3), False)}</h3>'
            elif b is not None:
                cab = f'<span class="ad-t">{html.escape(txt(b), False)}</span>'
            else:
                cab = f'<span class="ad-t">{html.escape(txt(a), False)}</span>'
            desc = f'<span class="ad-desc">{html.escape(txt(span), False)}</span>' if span is not None else ''
            if h3 is None and b is None and span is None:
                desc = ''
            lis.append(f'<li><a href="{html.escape(a.get("href"), True)}"><div>{cab}{desc}</div><i class="ad-seta" aria-hidden="true">→</i></a></li>')
        extra = f' ad-lista" id="{ident}" data-visiveis="8' if ident else ''
        s = f'<ul class="ad-fios ad-fios--h3{extra}">{"".join(lis)}</ul>'
        if ver and len(lis) > 8:
            s += f'\n<button type="button" class="ad-ver" data-lista="{ident}" data-mais="{ver.format(n=len(lis))}" data-menos="Ver menos" hidden>{ver.format(n=len(lis))}</button>'
        return s

    def fios(self, titulo, ident=None, ver=None, mais=False):
        el, tag, t = self.bloco(titulo)
        out = [f'<h2 class="ad-serifa ad-h2{" ad-h2--mais" if mais else ""}">{html.escape(t, False)}</h2>']
        for c in el:
            if c.tag == 'p':
                out.append(f'<p class="ad-dek">{self.corpo(c, False) if len(c) else html.escape(txt(c), False)}</p>')
            elif c.tag == 'ul':
                out.append(self._cartoes(c, ident, ver))
        return '\n'.join(out)

    def fios_san(self, titulo):
        """um details com p + lista de cartões (os termos)"""
        el, tag, t = self.bloco(titulo)
        dentro = []
        for c in el:
            if c.tag == 'p':
                dentro.append(f'<div class="ad-prosa"><p>{html.escape(txt(c), False)}</p></div>')
            elif c.tag == 'ul':
                dentro.append(self._cartoes(c))
        return f'<details class="ad-san"><summary><{tag} class="ad-serifa">{html.escape(t, False)}</{tag}></summary><div class="ad-san-corpo">{"".join(dentro)}</div></details>'

    def prosa(self, titulo, mais=False, classe=''):
        el, tag, t = self.bloco(titulo)
        return f'<{tag} class="ad-serifa ad-h2{" ad-h2--mais" if mais else ""}">{html.escape(t, False)}</{tag}>\n<div class="ad-prosa {classe}">{self.corpo(el)}</div>'

    def veja(self):
        for sec in self.raiz.iter('section'):
            ps = sec.findall('p')
            if ps and txt(ps[0]) == 'Veja também':
                links = ''.join(f'<a href="{html.escape(a.get("href"), True)}">{html.escape(txt(a), False)}</a>' for a in sec.iter('a'))
                return f'<nav class="ad-veja"><p>Veja também</p>{links}</nav>'
        raise SystemExit('sem "Veja também"')

    def p(self, comeco):
        for el in self.raiz.iter('p'):
            if txt(el).startswith(comeco):
                return self.corpo(el, False) if len(el) else html.escape(txt(el), False)
        raise SystemExit(f'sem parágrafo "{comeco}"')

    def cabeca(self):
        c = self.cab
        e = lambda s: html.escape(s or '', True)
        lds = [j for j in c['jsonld'] if '"@type":"Organization","@id"' not in j]
        return '\n'.join([
            f'<title>{html.escape(c["title"], False)}</title>',
            f'<meta name="description" content="{e(c["description"])}">',
            f'<link rel="canonical" href="{e(c["canonical"])}">',
            f'<meta property="og:title" content="{e(c["ogTitle"])}">',
            f'<meta property="og:description" content="{e(c["ogDescription"])}">',
            f'<meta property="og:url" content="{e(c["ogUrl"])}">',
            '<meta property="og:type" content="website">', '<meta property="og:locale" content="pt_BR">', '<meta property="og:site_name" content="Aportou">',
            *[f'<script type="application/ld+json">{j}</script>' for j in lds],
        ])


def montar(pasta):
    pg = Pagina(PAGINAS[pasta])
    molde = (AQUI / f'{pasta}.html').read_text(encoding='utf-8')

    def troca(m):
        cmd, arg = m.group(1), (m.group(2) or '').strip()
        aberto = arg.endswith(' [aberto]')
        arg = arg.replace(' [aberto]', '')
        mais = arg.endswith(' [mais]')
        arg = arg.replace(' [mais]', '')
        if cmd == 'cabeca': return pg.cabeca()
        if cmd == 'menu': return SVG_MENU
        if cmd == 'logo': return SVG_FECHO
        if cmd == 'san': return pg.san(arg, aberto)
        if cmd == 'faq': return pg.faq(arg)
        if cmd == 'fios': return pg.fios(arg, mais=mais)
        if cmd == 'termos': return pg.fios_san(arg)
        if cmd == 'lista': return pg.fios(arg, ident='lista-' + re.sub(r'\W+', '-', norm(arg))[:24].strip('-'), ver='Ver os {n}', mais=mais)
        if cmd == 'prosa': return pg.prosa(arg, mais=mais)
        if cmd == 'corpo': return pg.corpo(pg.bloco(arg)[0])
        if cmd == 'veja': return pg.veja()
        if cmd == 'p': return pg.p(arg)
        raise SystemExit(f'marca desconhecida {cmd}')

    saida = re.sub(r'<!--@(\w+)(?: ([^>]*?))?-->', troca, molde)
    (RAIZ / pasta).mkdir(exist_ok=True)
    (RAIZ / pasta / 'index.html').write_text(saida, encoding='utf-8')
    print('montei', pasta, len(saida))


if __name__ == '__main__':
    for p in (sys.argv[1:] or [k for k in PAGINAS if (AQUI / f'{k}.html').exists()]):
        montar(p)
