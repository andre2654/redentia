# monta as cinco telas de uso a partir da home da skill (estilo, céu, bandeira) e das fontes desta pasta.
# python3 montar.py  →  ../<pagina>/index.html
import os, re, json
AQUI = os.path.dirname(os.path.abspath(__file__))
USO = os.path.dirname(AQUI)
REF = os.path.expanduser('~/.claude/skills/aportou-identidade/assets/home/index.html')
r = open(REF).read()
estilo = r[r.index('<style>') + 7:r.index('</style>')]
def fatia(a, b): i = r.index(a); return r[i:r.index(b, i)]
ceu = fatia('  const FRAG = `', '  // os bancos em órbita')
faixas = fatia('  // ——— a bandeira de faixas', '  // ——— a conversa no celular')
# faixas mais grossas num quadro (data-escala no canvas), como na carteira
faixas = faixas.replace("({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6 })", "({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6, escala: +(tela.dataset.escala || 1) })")
faixas = faixas.replace("  function camada(f, s, o) {\n", "  function camada(f, s, o) {\n    if (f.escala !== 1) o = { ...o, passo: o.passo * f.escala, barra: o.barra * f.escala };\n")
assert 'f.escala' in faixas
logo = re.search(r'<a class="ad-marca" href="#topo">(<svg.*?</svg>)</a>', r, re.S).group(1)
logo_fecho = re.search(r'(<svg class="ad-fecho-logo".*?</svg>)', r, re.S).group(1)
BAND = '<svg viewBox="404 -12 74 60" aria-hidden="true"><path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>'
ZAP = re.search(r'(<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor".*?</svg>)', r, re.S).group(1)
SETA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'
LUPA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>'

NAV = [('carteira', 'Carteira', 'https://aportou.com.br/carteira'), ('conversa', 'Conversa', '../conversa/'), ('simulacao', 'Simulação', '../simulacao/'), ('graficos', 'Gráficos', '../graficos/'), ('avisos', 'Avisos', '../avisos/')]
def menu(atual):
    cur = ' aria-current="page"'
    nav = ''.join(f'<a href="{h}"{cur if k == atual else ""}>{n}</a>' for k, n, h in NAV)
    lupa_atual = ' aria-current="page"' if atual == 'busca' else ''
    return f'''<header class="ad-menu">
  <a class="ad-marca" href="https://aportou.com.br/" aria-label="Aportou, início">{logo}</a>
  <nav aria-label="Telas">{nav}</nav>
  <div class="ad-menu-acoes"><a class="us-lupa" href="../busca/" aria-label="Buscar"{lupa_atual}>{LUPA}</a><a class="us-eu" href="https://aportou.com.br/conta" aria-label="A sua conta">A</a></div>
</header>'''

CHAT = f'''<aside class="us-chat" id="us-chat" aria-label="Conversa com a Aportou">
  <canvas class="ad-faixas" aria-hidden="true"></canvas><span class="ad-grao"></span>
  <header class="us-chat-topo"><a class="us-chat-zap" href="#" aria-label="Continuar no WhatsApp">{ZAP}<span>WhatsApp</span></a><button type="button" class="us-chat-fechar" id="us-chat-fechar">Fechar</button></header>
  <div class="us-corpo us-chat-corpo" id="us-chat-corpo" aria-live="polite"></div>
  <div class="us-chat-pe">
    <div class="us-sug" id="us-sug"></div>
    <form class="us-campo" id="us-form"><input type="text" placeholder="Pergunte" aria-label="Pergunte" autocomplete="off"><button type="submit" aria-label="Enviar">{SETA}</button></form>
  </div>
</aside>
<div class="us-veu" id="us-veu"></div>
<button type="button" class="us-doca" id="us-doca" aria-controls="us-chat"><span class="ad-emb ad-emb--azul" style="--t: 34px" aria-hidden="true">{BAND}</span><span class="us-doca-txt" id="us-doca-txt">Pergunte</span><span class="us-doca-ir" aria-hidden="true">{SETA}</span></button>'''

FECHO = lambda titulo, frase, botao, tag='h2': f'''<section class="ad-fecho">
  <div class="ad-quadro">
    <canvas class="ad-ceu" data-hora="1"></canvas><span class="ad-grao"></span>
    <div class="ad-fecho-txt"><{tag} class="ad-serifa ad-fecho-t">{titulo}</{tag}><p>{frase}</p><a class="ad-bt ad-bt--claro" href="#">{botao}</a></div>
    {logo_fecho}
  </div>
</section>'''

ler = lambda n: open(os.path.join(AQUI, n)).read()
comum_css, ini, fim = ler('comum.css'), ler('comum_ini.js'), ler('comum_fim.js')
ini = ini.replace('/*CEU*/', ceu).replace('/*FAIXAS*/', faixas)

def montar(pag, titulo, desc, robots, cabeca=''):
    corpo = ler(pag + '.html')
    trocas = dict(MENU=menu(pag), CHAT=CHAT, BAND=BAND, ZAP=ZAP, SETA=SETA, LUPA=LUPA, LOGO=logo,
                  FECHO_SIM=FECHO('Durma sabendo como a sua carteira está', 'Se algo mudar de verdade, a Aportou avisa. No resto do tempo, silêncio.', 'Receber avisos no WhatsApp'),
                  FECHO_GR=FECHO('Os seus números, com a mesma clareza', 'Conecte os seus bancos e veja a sua carteira inteira num lugar só.', 'Conectar minha carteira', 'p'))
    if pag == 'graficos': trocas.update(graficos_seo.trocas())
    for k, v in trocas.items(): corpo = corpo.replace('{{' + k + '}}', v)
    assert '{{' not in corpo, (pag, re.findall(r'\{\{\w+\}\}', corpo))
    css = ler(pag + '.css'); js = ler(pag + '.js')
    js = js.replace('/*GR*/', graficos_seo.dados_js())
    html = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="{robots}">
{cabeca}<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=JetBrains+Mono:wght@400&family=Newsreader:opsz,wght@6..72,300;6..72,400&display=swap" rel="stylesheet">
<style>{estilo}
{comum_css}
{css}</style>
</head>
<body class="ad us-{pag}">
{corpo}
<script>
(() => {{
{ini}
{js}
{fim}
}})();
</script>
</body>
</html>
'''
    os.makedirs(os.path.join(USO, pag), exist_ok=True)
    open(os.path.join(USO, pag, 'index.html'), 'w').write(html); print('ok', pag, len(html))

import graficos_seo
PAGINAS = {
    # título e descrição das telas logadas: copiados do usePageSeo de cada página (noindex)
    'conversa': ('Conversa', 'Converse com a Aportou sobre o mercado e a sua carteira.', 'noindex, nofollow', ''),
    'avisos': ('Seus avisos', 'Escolha quais avisos da sua carteira chegam pelo WhatsApp e por e-mail na Aportou.', 'noindex, nofollow', '<meta name="referrer" content="no-referrer">\n'),
    'busca': ('Busca', 'Busque ações, FIIs, BDRs, ETFs, cripto, Tesouro Direto, teses e guias da Aportou.', 'noindex, follow', ''),
    'simulacao': ('Simulação: o futuro da sua carteira', 'Simule cenários de 10 anos na sua carteira. Protótipo.', 'noindex, nofollow', ''),
    'graficos': graficos_seo.meta(),
}
import sys
for p in (sys.argv[1:] or PAGINAS):
    if os.path.exists(os.path.join(AQUI, p + '.html')): montar(p, *PAGINAS[p])
