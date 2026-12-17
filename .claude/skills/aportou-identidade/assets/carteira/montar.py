# monta a tela de carteira a partir da página de referência da identidade (estilo, céu, bandeira, conversa)
import os, re
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'home', 'index.html')
r = open(REF).read()
estilo = r[r.index('<style>') + 7:r.index('</style>')]
def fatia(a, b): i = r.index(a); return r[i:r.index(b, i)]
ceu = fatia('  const FRAG = `', "  // os bancos em órbita") 
faixas = fatia('  // ——— a bandeira de faixas', '  // ——— a conversa no celular')
# a carteira pode pedir faixas mais grossas num quadro (data-escala no canvas)
faixas = faixas.replace("({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6 })", "({ tela, g: tela.getContext('2d'), vivo: false, fase: Math.random() * 6, escala: +(tela.dataset.escala || 1) })")
faixas = faixas.replace("  function camada(f, s, o) {\n", "  function camada(f, s, o) {\n    if (f.escala !== 1) o = { ...o, passo: o.passo * f.escala, barra: o.barra * f.escala };\n")
fone = fatia('  // ——— a conversa no celular', '  // ——— cada peça toca ao chegar')
logo = re.search(r'<a class="ad-marca" href="#topo">(<svg.*?</svg>)</a>', r, re.S).group(1)
logo_fecho = re.search(r'(<svg class="ad-fecho-logo".*?</svg>)', r, re.S).group(1)
BAND = '<svg viewBox="404 -12 74 60" aria-hidden="true"><path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>'
ZAP = re.search(r'(<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor".*?</svg>)', r, re.S).group(1)
SETA = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'

ATIVOS = [  # nome, código, classe, valor, % da carteira, dia %
 ('Tesouro Selic 2029', 'TESOURO', 'Renda fixa', 24522.08, 15.0, 0.04),
 ('iShares Ibovespa', 'BOVA11', 'Ações', 19617.66, 12.0, 0.31),
 ('CDB Inter 120% do CDI', 'CDB', 'Renda fixa', 19617.66, 12.0, 0.05),
 ('Vale', 'VALE3', 'Ações', 17328.94, 10.6, 1.12),
 ('Itaú Unibanco', 'ITUB4', 'Ações', 15040.21, 9.2, -0.38),
 ('CSHG Logística', 'HGLG11', 'FIIs', 12097.56, 7.4, 0.22),
 ('Kinea Renda Imobiliária', 'KNRI11', 'FIIs', 9972.31, 6.1, -0.15),
 ('WEG', 'WEGE3', 'Ações', 8664.47, 5.3, 0.84),
]
brl = lambda v: 'R$ ' + f'{v:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
pct = lambda v: f'{v:.1f}'.replace('.', ',') + '%'
dia = lambda v: ('+' if v > 0 else '−' if v < 0 else '') + f'{abs(v):.2f}'.replace('.', ',') + '%'
linhas = ''.join(f'<li data-cod="{c}"><span class="ct-at-n"><b>{n}</b><small class="ad-mono">{c} · {k}</small></span><svg class="ct-serrinha" data-serra="{c}" viewBox="0 0 132 30" preserveAspectRatio="none" aria-hidden="true"></svg><span class="ct-at-p">{pct(p)}</span><span class="ct-at-v"><b>{brl(v)}</b><small data-dir="{"sobe" if d>0 else "cai"}">{dia(d)} hoje</small></span></li>' for n, c, k, v, p, d in ATIVOS)
BANCOS = [('nubank', 'Nubank', 61240.18), ('inter', 'Inter', 47905.30), ('btg', 'BTG', 38114.92), ('rico', 'Rico', 16220.12)]
bancos = ''.join(f'<li><img src="logos/{a}.svg" alt=""><span>{n}</span><b>{brl(v)}</b></li>' for a, n, v in BANCOS)

css = open(os.path.join(os.path.dirname(__file__), 'carteira.css')).read()
corpo = open(os.path.join(os.path.dirname(__file__), 'carteira.html')).read()
js = open(os.path.join(os.path.dirname(__file__), 'carteira.js')).read()
for k, v in dict(LOGO=logo, LOGO_FECHO=logo_fecho, BAND=BAND, ZAP=ZAP, SETA=SETA, LINHAS=linhas, BANCOS=bancos).items(): corpo = corpo.replace('{{' + k + '}}', v)
js = js.replace('/*CEU*/', ceu).replace('/*FAIXAS*/', faixas).replace('/*FONE*/', fone)
html = f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>A sua carteira · Aportou (protótipo)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=JetBrains+Mono:wght@400&family=Newsreader:opsz,wght@6..72,300;6..72,400&display=swap" rel="stylesheet">
<style>{estilo}
{css}</style>
</head>
<body class="ad">
{corpo}
<script>
{js}
</script>
</body>
</html>
'''
open(os.path.join(os.path.dirname(__file__), 'index.html'), 'w').write(html); print('ok', len(html))
