# Troca a abertura (o céu com a serra) de cada página da família por uma cena própria. Lê do backup.
import re, sys, html
BAK = '/private/tmp/claude-501/s/497417947819/scratchpad/bak/'
RAIZ = '/Users/saraiva/Documents/GitHub/Redentia/_design-aportou/paginas/listas/'
FLAG = '<svg viewBox="404 -12 74 60" aria-hidden="true"><path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>'
P = {
 'rankings': dict(tom='papel', arr='lado', cena='regua', cls='ab-cena--cartao', aria='As 50 maiores notas do Aportou Score numa régua de 0 a 100. A maior é 50.', leg='Cada ponto é uma das 50 maiores notas; a régua vai de 0 a 100'),
 'ranking-maiores-dividend-yield': dict(tom='noite', arr='centro', cena='gotas', luz='50% 0%', aria='Os 50 ativos do ranking como luzes que caem na água, do tamanho do dividend yield. Acima de 12%, a luz fica quente.', leg='Cada luz é um ativo; o tamanho é o DY. Acima de 12%, a luz fica quente: pede cuidado'),
 'ranking-acoes-baratas': dict(tom='noite', arr='centro', cena='fios', luz='15% 0%', aria='Cada ação da lista é um fio que sobe do preço de hoje até o preço justo da fórmula.', leg='Cada fio sobe do preço de hoje até o preço justo da fórmula. Estimativa educacional'),
 'rankings-fiis': dict(tom='noite', arr='lado', cena='faixas', luz='92% 100%', cls='ab-cena--quadro', aria='Os 20 fundos da lista como barras, do 1º ao 20º.', leg='Cada barra é um fundo da lista, do 1º ao 20º'),
 'rankings-small-caps': dict(tom='papel', arr='centro ab--janela', cena='janela', cls='ab-cena--janela', aria='O número de empresas, com um ponto por empresa dentro dos algarismos.', leg='Cada ponto é uma empresa. Em azul, as 50 menores'),
 'setores': dict(tom='papel', arr='lado', cena='matriz', cls='ab-cena--quadro', aria='Um ponto por ativo, juntos por segmento, do maior segmento para o menor.', leg='Cada ponto é um ativo, junto dos outros do segmento. Clique para abrir o segmento'),
 'setores-bancos': dict(tom='papel', arr='lado ab--inv', cena='orbita', cls='ab-cena--quadro', aria='Os 13 bancos em anéis: quanto mais longe do centro, maior o dividend yield de 12 meses.', leg='Cada ponto é um banco; quanto mais longe do centro, maior o número'),
 'fiis': dict(tom='papel', arr='texto', cena='texto', cls='ab-rio-wrap', aria=None, leg=None),
 'acoes-que-pagam-dividendos': dict(tom='noite', arr='lado ab--inv', cena='mapa', luz='8% 100%', cls='ab-cena--quadro', aria='As ações da lista num mosaico: a área é o dividend yield de 12 meses; o brilho, os meses com pagamento.', leg='A área é o DY de 12 meses; quanto mais clara a peça, mais meses com pagamento'),
 'acoes-que-pagam-dividendos-mensais': dict(tom='papel', arr='lado', cena='aneis', cls='ab-cena--quadro', aria='Cada ação é um anel; cada traço aceso é um mês com pagamento.', leg='Cada anel é uma ação; cada traço aceso, um mês com pagamento'),
 'dividendos-agenda': dict(tom='noite', arr='centro', cena='linha', luz='20% 0%', aria='Pagamentos anunciados por mês, numa linha do tempo: dezembro de 2026, 460; janeiro de 2027, 51; fevereiro, 2; março, 10; abril, 6; maio, 7.', leg='Cada traço é um pagamento anunciado. Clique num mês para abrir a agenda dele'),
 'tesouro': dict(tom='papel', arr='esq', cena='curva', aria='Os títulos do Tesouro Direto pelo vencimento e pela taxa de hoje, uma curva por indexador.', leg='Cada ponto é um título, no vencimento e na taxa de hoje. IPCA+ e Selic+ somam à inflação ou à Selic'),
 'tesouro-ipca-2035': dict(tom='noite', arr='lado', cena='conversa', luz='85% 0%', cls='ab-cena--fone', aria=None, leg=None),
}
FIIS_CENA = ('<div class="ab-cena ab-rio-wrap" id="serra" data-cena="texto" role="img" aria-label="De cada 100 reais de lucro, no mínimo 95 vão para quem tem cota.">'
  '<div class="ab-rio" aria-hidden="true"><i></i></div><div class="ab-rio-leg" aria-hidden="true"><span>95% ou mais vão para quem tem cota</span><span>até 5% podem ficar no fundo</span></div></div>')
FONE = ('<div class="ab-cena ab-cena--fone" id="serra" data-cena="conversa" role="group" aria-label="A conversa: quanto um valor de hoje vira até 2035">'
  '<div class="ab-fone"><header class="ab-fone-topo"><span class="ad-emb ad-emb--azul" style="--t: 38px">' + FLAG + '</span><div><b>Aportou</b><small>responde com números</small></div></header>'
  '<div class="ab-fone-corpo"><p class="ab-msg ab-msg--dia">Hoje</p><p class="ab-msg ab-msg--eu" data-c="eu">Quanto vira até 2035?</p>'
  '<div class="ab-digita" data-c="digita" hidden><i></i><i></i><i></i></div>'
  '<div class="ab-msg ab-msg--ela" data-c="ela"><small>Aportou</small>Pela taxa de hoje, IPCA + 7,48% ao ano: <span id="tt-conta"></span>'
  '<div class="ab-msg-barra" aria-hidden="true"><i></i></div><div class="ab-msg-leg"><span>Hoje</span><span>Em 15/05/2035</span></div></div></div>'
  '<div class="ab-fone-pe" aria-hidden="true"><span class="ab-fone-campo">Pergunte sobre este título</span></div></div></div>')

def um(pg):
    c = P[pg]; s = open(BAK + pg + '/index.html').read()
    luz = f' style="--ab-luz: {c["luz"]}"' if c.get('luz') else ''
    grao = '<span class="ad-grao"></span>' if c['tom'] == 'noite' else ''
    arr = ' '.join('ab--' + a if not a.startswith('ab--') else a for a in c['arr'].split())
    velho = '<div class="ad-pt-palco ad-quadro"><canvas class="ad-ceu" data-hora="0" aria-hidden="true"></canvas><span class="ad-grao"></span>'
    assert s.count(velho) == 1, pg
    novo = f'<div class="ad-pt-palco ad-quadro ab ab--{c["tom"]} {arr}"{luz}>{grao}'
    if pg == 'fiis': novo += '<span class="ab-bandeira" aria-hidden="true"></span>'
    s = s.replace(velho, novo)
    m = re.search(r'\s*<div class="ls-serra[^"]*" id="serra".*?ls-ilus">[^<]*</span></div>', s, re.S); assert m, pg
    if pg == 'fiis': cena = ''
    elif pg == 'tesouro-ipca-2035': cena = FONE
    else:
        leg = f'<span class="ad-mono ab-leg">{c["leg"]}</span>' if c.get('leg') else ''
        cena = f'<div class="ab-cena {c.get("cls", "")}" id="serra" data-cena="{c["cena"]}" role="img" aria-label="{html.escape(c["aria"])}">{leg}</div>'
    s = s[:m.start()] + ('\n    ' + cena if cena else '') + s[m.end():]
    if pg == 'fiis':  # a régua dos 95% vem logo depois do texto, antes da pílula
        i = s.index('<div class="ad-pt-vidro">'); s = s[:i] + FIIS_CENA + '\n    ' + s[i:]
    if pg == 'tesouro-ipca-2035':
        a = '<p class="ad-pt-hoje ad-pt-num-troca" id="pt-frase">ao ano. <span id="tt-conta"></span></p>'; assert a in s
        s = s.replace(a, '<p class="ad-pt-hoje ad-pt-num-troca" id="pt-frase">ao ano, acima da inflação, para quem leva até 15/05/2035.</p>')
        a = re.search(r"AD\.Serra\(document\.getElementById\('serra'\), \{ disposicao.*?\n", s); assert a
        s = s[:a.start()] + "AD.Abertura(document.getElementById('serra'), { taxa: TAXA, anos: ANOS });\n" + s[a.end():]
    if pg == 'dividendos-agenda':
        a = "AD.Serra(document.getElementById('serra'), { itens: D.serra, escala: 'raiz', piso: 0 });"; assert a in s
        s = s.replace(a, "AD.Abertura(document.getElementById('serra'), { itens: D.serra, sets: D.sets, hoje: '2026-12-12' });")
    if pg == 'setores-bancos':
        a = " document.getElementById('lista').scrollIntoView({ behavior: AD.reduz ? 'auto' : 'smooth' });"; assert a in s
        s = s.replace(a, '')
    s = s.replace('AD.Serra(', 'AD.Abertura(')
    s = s.replace('<link rel="stylesheet" href="../_kit/base.css">', '<link rel="stylesheet" href="../_kit/base.css">\n<link rel="stylesheet" href="../_kit/aberturas.css">')
    s = s.replace('<script src="../_kit/aportou.js"></script>', '<script src="../_kit/aportou.js"></script>\n<script src="../_kit/aberturas.js"></script>')
    assert 'aberturas.js' in s and 'aberturas.css' in s and 'AD.Serra' not in s and 'ad-ceu" data-hora="0"' not in s, pg
    open(RAIZ + pg + '/index.html', 'w').write(s)
for pg in (sys.argv[1:] or P): um(pg); print('ok', pg)
