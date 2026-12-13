#!/usr/bin/env python3
"""Confere o texto de busca de cada página montada contra a página atual do site (o extraído):
cabeça igual (title, description, canonical, JSON-LD), os mesmos títulos H1 a H4 na mesma ordem, cada parágrafo,
item, pergunta e resposta presente e cada link interno presente. Imprime só o que falta ou sobra.

  python3 conferir.py [pagina ...]
"""
import json, re, sys, html
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from montar import AQUI, RAIZ, PAGINAS, txt, Pagina

NEWSLETTER = {'O mercado da semana, num e-mail só.'}


class Leitor(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.h = []; s.pilha = []; s.texto = []; s.links = set(); s.skip = 0; s.head = {}; s.ld = []; s.em_ld = False; s.cur_ld = ''; s.title = ''; s.em_title = False
    def handle_starttag(s, t, a):
        a = dict(a)
        if t in ('style',): s.skip += 1
        if t == 'script':
            if a.get('type') == 'application/ld+json': s.em_ld = True; s.cur_ld = ''
            else: s.skip += 1
        if t == 'title': s.em_title = True
        if t == 'meta' and (a.get('name') == 'description' or a.get('property', '').startswith('og:')): s.head[a.get('name') or a.get('property')] = a.get('content')
        if t == 'link' and a.get('rel') == 'canonical': s.head['canonical'] = a.get('href')
        if t in ('h1', 'h2', 'h3', 'h4'): s.pilha.append([t, ''])
        if t == 'a' and a.get('href'): s.links.add(a['href'])
    def handle_endtag(s, t):
        if t == 'style': s.skip -= 1
        if t == 'script':
            if s.em_ld: s.ld.append(s.cur_ld); s.em_ld = False
            else: s.skip -= 1
        if t == 'title': s.em_title = False
        if t in ('h1', 'h2', 'h3', 'h4') and s.pilha: x = s.pilha.pop(); s.h.append((x[0], ' '.join(x[1].split())))
    def handle_data(s, d):
        if s.em_ld: s.cur_ld += d; return
        if s.em_title: s.title += d; return
        if s.skip: return
        for x in s.pilha: x[1] += d
        s.texto.append(d)


def n(s):
    return ' '.join(s.replace(' ', ' ').split())


def conferir(pasta, ignorar=()):
    pg = Pagina(PAGINAS[pasta])
    feito = Leitor(); feito.feed((RAIZ / pasta / 'index.html').read_text(encoding='utf-8'))
    corpo = n(' '.join(feito.texto))
    prob = []
    c = pg.cab
    if n(feito.title) != n(c['title']): prob.append(f'title: "{feito.title}" ≠ "{c["title"]}"')
    for k, v in (('description', c['description']), ('canonical', c['canonical']), ('og:title', c['ogTitle'])):
        if feito.head.get(k) != v: prob.append(f'{k}: "{feito.head.get(k)}" ≠ "{v}"')
    lds = sorted(j for j in c['jsonld'] if '"@type":"Organization","@id"' not in j)
    if sorted(feito.ld) != lds: prob.append(f'JSON-LD diferente ({len(feito.ld)} blocos contra {len(lds)})')
    # os títulos, na ordem
    orig = [(e.tag, txt(e)) for e in pg.raiz.iter() if e.tag in ('h1', 'h2', 'h3', 'h4') and txt(e) not in NEWSLETTER]
    meus = [(t, x) for t, x in feito.h]
    if [(a, n(b)) for a, b in orig] != [(a, n(b)) for a, b in meus]:
        import difflib
        for linha in difflib.unified_diff([f'{a} {b}' for a, b in orig], [f'{a} {b}' for a, b in meus], 'site', 'protótipo', lineterm='', n=0):
            prob.append('  ' + linha)
    # cada parágrafo, item e resposta
    falta = []
    for e in pg.raiz.iter():
        if e.tag in ('p', 'li', 'summary', 'td', 'th', 'dt', 'dd') and len(n(txt(e))) > 3:
            t = n(txt(e))
            if any(t.startswith(i) for i in ignorar): continue
            if e.tag == 'li' and e.find('a') is not None and e.find('a').get('class') == 'cartao':
                continue  # os cartões: o título e a frase são conferidos separados
            if t not in corpo:
                partes = [n(x) for x in e.itertext() if len(n(x)) > 3]
                if all(x in corpo for x in partes): continue
                falta.append(f'{e.tag}: {t[:110]}')
    prob += [f'falta texto · {f}' for f in falta]
    links = {a.get('href') for a in pg.raiz.iter('a') if a.get('href', '').startswith('/') or a.get('href', '').startswith('http')}
    for l in sorted(links - feito.links):
        if l.startswith('/login') or l.startswith('/assinar'): continue
        prob.append(f'falta link · {l}')
    print(f'\n## {pasta}: {len(orig)} títulos no site, {len(meus)} no protótipo, {len(prob)} diferenças')
    for p in prob: print('  ' + p)
    return prob


if __name__ == '__main__':
    IGN = json.load(open(AQUI / 'ignorar.json', encoding='utf-8')) if (AQUI / 'ignorar.json').exists() else {}
    for p in (sys.argv[1:] or PAGINAS):
        if (RAIZ / p / 'index.html').exists(): conferir(p, IGN.get(p, ()))
