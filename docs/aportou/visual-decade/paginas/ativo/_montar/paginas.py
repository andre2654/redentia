"""As cinco páginas: onde cada bloco de texto copiado mora e qual é a peça viva de cada uma."""
import re
from montar import (acha, attr, barras, cabeca, capitulo, convite, convite_papel, esc, faq, fecho, h2, indice, lista_links,
                    menu, nums, pe_html, prosa, sanfona, secoes, tabela, trilha, veja)
import aberturas as ab

TODAS = {}


def pagina(nome):
    def reg(f):
        TODAS[nome] = f
        return f
    return reg


def sem(blocos, *tipos):
    return [b for b in blocos if b['t'] not in tipos]


def primeiro(blocos, t):
    return next(b for b in blocos if b['t'] == t)


def links_ul(b):
    return b['itens']


# ═══════════════════════════ /asset/PETR4 ═══════════════════════════
@pagina('ativo-petr4')
def ativo(d):
    antes, ss = secoes(d['fluxo'])
    h1 = primeiro(antes, 'h')['x']
    trilha_itens = primeiro(antes, 'ol')['itens']
    var_dia = antes[5]['x']                      # ▼ −3,81% hoje
    contra = antes[8]['x']                        # PETR4 +32,49% IBOV +4,26%
    s12 = acha(ss, 'PETR4 em 12 meses')
    preco = s12['b'][1]['x']                      # R$ 39,84
    teto, prov, numeros = acha(ss, 'Preço teto'), acha(ss, 'Proventos'), acha(ss, 'Números da PETR4')

    m = re.match(r'PETR4 <b>(.*?)</b> IBOV <b>(.*?)</b>', contra)
    linha = [f'<b>{var_dia.replace(" hoje", "")}</b> hoje', f'<b>{m.group(1)}</b> em 12 meses', f'Ibovespa <b>{m.group(2)}</b>']
    numero = f'<small>R$</small><span id="av-valor">{preco.replace("R$ ", "")}</span>'
    corpo = ab.papel_numero(h1, trilha_itens, preco.replace("R$ ", ""), linha,
                            [('1M', '1M', False), ('6M', '6M', False), ('12M', '12M', True), ('5A', '5A', False)], 'Período do gráfico',
                            'Ilustração: a linha é um exemplo do preço, presa aos números do site em 11/12/2026 (fechamento, mínima e máxima de 52 semanas), não a série real',
                            s12['h'])

    # a tela seguinte: três colunas num cartão branco sobre a bandeira de faixas
    t_rot, t_val, t_link = teto['b'][0]['x'], teto['b'][1]['x'], teto['b'][2]['x']
    tv = re.match(r'(R\$ [\d.,]+) (.*)', t_val)
    p_tot, p_prox, p_link = prov['b'][0]['x'], prov['b'][1]['x'], prov['b'][2]['x']
    num_dl = primeiro(numeros['b'], 'dl')
    cartao = f'''<div class="av-base"><canvas class="ad-faixas" aria-hidden="true"></canvas>
  <div class="av-cartao av-tres">
    <article class="av-col" aria-labelledby="av-teto"><h2 class="ad-serifa" id="av-teto">{esc(teto["h"])}</h2>
      <p class="ad-mono av-col-rot">{t_rot}</p><p class="av-col-v ad-serifa">{tv.group(1)}</p><p class="av-col-s">{tv.group(2)}</p>
      <div class="av-regua" aria-hidden="true" style="--w: 49.1%"><b></b><u style="--x: 100%"></u><span class="ad-mono">Hoje</span><span class="ad-mono">Teto</span></div>
      <p class="av-col-link">{t_link}</p></article>
    <article class="av-col" aria-labelledby="av-prov"><h2 class="ad-serifa" id="av-prov">{esc(prov["h"])}</h2>
      <p class="av-col-v ad-serifa av-col-v--m">{p_tot}</p><p class="av-col-s">{p_prox}</p>
      <ol class="av-gotinhas" id="av-gotinhas" aria-label="Proventos dos últimos 12 meses, pela data com"></ol>
      <p class="av-col-link">{p_link}</p></article>
    <article class="av-col" aria-labelledby="av-num"><h2 class="ad-serifa" id="av-num">{esc(numeros["h"])}</h2>
      <dl class="av-lin">{"".join(f"<div><dt>{a}</dt><dd>{b[0]}</dd></div>" for a, b in num_dl["pares"])}</dl></article>
  </div>
</div>
'''
    # a biblioteca
    sobre, ind, hist = acha(ss, 'Sobre Petrobras'), acha(ss, 'Indicadores da PETR4'), acha(ss, 'Histórico de proventos da PETR4')
    faqs, setor = acha(ss, 'Perguntas frequentes sobre PETR4'), acha(ss, 'Outras empresas do setor energia.')
    rot_empresa = numeros['b'][-1]['x']; rot_ind = sobre['b'][-1]['x']; rot_prov = ind['b'][-1]['x']; rot_perg = hist['b'][-1]['x']; rot_mais = setor['b'][-1]['x']
    ind_dl = primeiro(ind['b'], 'dl')
    cap1 = (h2(sobre['h']) + prosa([b for b in sobre['b'] if b['t'] == 'p'][:2]) + nums(primeiro(sobre['b'], 'dl')['pares'])
            + f'<p class="ad-mono av-sub-rot">{esc(rot_ind)}</p>' + h2(ind['h'], ident='indicadores')
            + f'<p class="ad-dek">{ind["b"][0]["x"]}</p>'
            + '<dl class="av-ind">' + ''.join(f'<div><dt>{a}</dt><dd>{b[0]}</dd><dd>{b[1]}</dd></div>' for a, b in ind_dl['pares']) + '</dl>')
    hb = hist['b']
    conta_i = next(i for i, b in enumerate(hb) if b['t'] == 'txt' and b['x'].startswith('Do provento'))
    cap2 = (h2(hist['h']) + f'<p class="ad-dek">{hb[0]["x"]}</p>' + barras(primeiro(hb, 'barras'))
            + f'<p class="av-barras-leg">{hb[2]["x"]} · <a class="av-link" href="{attr(hb[3]["href"])}">{esc(hb[3]["x"])}</a></p>'
            + f'<h3 class="ad-h3">{esc(hb[4]["x"])}</h3>' + tabela(hb[5], rotulo=hb[4]['x'])
            + f'<figure class="av-conta"><figcaption class="av-conta-t">{hb[conta_i]["x"]}</figcaption><p class="av-conta-f">{hb[conta_i + 1]["x"]}</p>'
              f'<p class="av-conta-s">{hb[conta_i + 2]["x"]}</p><p class="av-conta-pe"><a href="{attr(hb[conta_i + 3]["href"])}">{esc(hb[conta_i + 3]["x"])} <span aria-hidden="true">→</span></a></p></figure>')
    sb = setor['b']
    empresas = ''.join(
        (lambda m: f'<li><a href="{m.group(1)}"><b>{m.group(2)}<span>{m.group(3)}</span></b><i data-serrinha="{m.group(2)}"></i><i class="ad-seta" aria-hidden="true">→</i></a></li>')(re.match(r'<a href="([^"]+)">(\S+) (.*)</a>', x))
        for x in sb[0]['itens'])
    cap3 = (h2(faqs['h']) + faq(primeiro(faqs['b'], 'faq'), 'lista-faq', 'faq-ativo')
            + h2(setor['h'], mais=True) + f'<ul class="ad-fios av-empresas">{empresas}</ul>'
            + f'<p class="av-mais-link"><a href="{attr(sb[1]["href"])}">{esc(sb[1]["x"])} <span aria-hidden="true">→</span></a></p>'
            + veja(sb[3]['itens'], (sb[4]['x'], sb[5]['itens']), sb[2]['x']))
    # mais sobre PETR4: as sanfonas
    res, numemp, maq, ve = acha(ss, 'PETR4 em resumo'), acha(ss, 'Os números da empresa.'), acha(ss, 'Uma máquina de dividendos.'), acha(ss, 'O que a Aportou vê.')
    tese = [acha(ss, t) for t in ('A tese de investimento', 'Os riscos', 'Como se compara com os pares', 'A história do papel')]
    noti, cad = acha(ss, 'PETR4 no noticiário.'), acha(ss, 'De quem a Petrobras compra e para quem vende.')

    def corpo_numemp(bs):
        out, i = [], 0
        out.append(f'<p class="ad-mono av-sub-rot">{bs[0]["x"]}</p>')
        out.append(prosa([bs[1], bs[2]]))
        for b in bs[3:]:
            if b['t'] == 'txt':
                out.append(f'<p class="ad-mono av-sub-rot">{b["x"]}</p>')
            elif b['t'] == 'citacao':
                out.append(f'<blockquote class="av-citacao">{b["x"]}</blockquote>')
            elif b['t'] == 'p':
                out.append(f'<p>{b["x"]}</p>')
        return ''.join(out)

    def corpo_ve(bs):
        bs = sem(bs, 'botao')
        out = [f'<p class="ad-dek">{bs[0]["x"]}</p>']
        out.append(f'<div class="av-score"><p class="ad-mono">{bs[1]["x"]}</p><p class="ad-serifa av-score-v">{bs[2]["x"]}</p>{nums(bs[3]["pares"])}</div>')
        out.append(f'<div class="av-score"><p class="ad-mono">{bs[4]["x"]}</p><p class="ad-serifa av-score-v">{bs[5]["x"]}</p><p class="av-score-s">{bs[6]["x"]}</p>{nums(bs[7]["pares"])}<div class="ad-prosa"><p>{bs[8]["x"]}</p></div></div>')
        out.append(f'<p class="ad-mono av-sub-rot">{bs[9]["x"]}</p>')
        out.append(f'<h3 class="ad-h3 av-h3-p">{bs[10]["x"]}</h3>' + prosa([bs[11]]))
        out.append(f'<h3 class="ad-h3 av-h3-p">{bs[12]["x"]}</h3>' + prosa([bs[13]]))
        for t in tese:
            out.append(f'<h2>{esc(t["h"])}</h2>' + prosa(t['b']))
        return ''.join(out)

    def corpo_noti(bs):
        bs = sem(bs, 'botao')
        dest = bs[1]
        lis = [f'<a href="{attr(dest["href"])}">{esc(dest["x"])}</a>'] + bs[2]['itens']
        return (f'<p class="ad-dek">{bs[0]["x"]}</p><ul class="av-noticias">' + ''.join(f'<li>{x}</li>' for x in lis) + '</ul>'
                + f'<p class="av-mais-link">{bs[3]["x"]}</p>')

    def corpo_cad(bs):
        bs = sem(bs, 'botao')
        c = primeiro(bs, 'cadeia')
        linhas = [f'<div role="row"><span role="columnheader" class="ad-mono">{esc(c["cab"][0])}</span><span role="columnheader" class="ad-mono">{esc(c["cab"][1])}</span><span role="columnheader" class="ad-mono">{esc(c["cab"][2])}</span></div>']

        def rel(r):
            if not r:
                return '<span role="cell"></span>'
            forte = f'<strong>{esc(r["valor"])}</strong>' if r['valor'] else ''
            return f'<span role="cell">{esc(r["oque"])}{forte}<em>{esc(r["fonte"])}</em></span>'
        for r in c['linhas']:
            linhas.append(f'<div role="row">{rel(r["compra"])}<span role="cell"><a href="{attr(r["href"])}">{esc(r["ticker"])}<small>{esc(r["nome"])}{" · " + esc(r["ambas"]) if r["ambas"] else ""}</small></a></span>{rel(r["venda"])}</div>')
        resto = [b for b in bs[2:] if b['t'] == 'p']
        # "Ver a conta das vendas / do custo" eram botões do site: ficam fora, o texto da conta já está aqui
        resto = [b for b in resto if not b['x'].startswith('Ver a conta')]
        pe = resto[-4:]
        corpo = (f'<p class="ad-dek">{bs[0]["x"]}</p><div class="av-cadeia" role="table" aria-label="{attr(cad["h"])}">' + ''.join(linhas) + '</div>'
                 + f'<p class="ad-mono av-sub-rot">{resto[0]["x"]}</p>' + prosa(resto[1:-4]))
        return corpo, pe

    corpo_cadeia, fontes = corpo_cad(cad['b'])
    resumo_b = res['b']
    cap4 = (sanfona(res['h'], prosa(resumo_b), aberta=True)
            + sanfona(numemp['h'], corpo_numemp(numemp['b']))
            + sanfona(maq['h'], f'<p class="ad-dek">{maq["b"][0]["x"]}</p>' + nums(maq['b'][1]['pares'])
                      + '<p class="av-links-l">' + ' '.join(f'<a href="{attr(b["href"])}">{esc(b["x"])}</a>' for b in maq['b'][2:5]) + '</p>'
                      + barras(maq['b'][5]) + f'<p class="av-barras-leg">{maq["b"][6]["x"]}</p>')
            + sanfona(ve['h'], corpo_ve(ve['b']))
            + sanfona(noti['h'], corpo_noti(noti['b']))
            + sanfona(cad['h'], corpo_cadeia)
            + '<div class="av-fontes">' + ''.join(f'<p>{b["x"]}</p>' for b in fontes) + '</div>')

    saida = (cabeca(d) + menu([('#av-teto', 'Preço teto'), ('#cap-proventos', 'Proventos'), ('#cap-perguntas', 'Perguntas')])
             + '<main>\n' + corpo + cartao
             + convite('Os 2.000 cenários', 'Você já sabe como PETR4 andou. E a sua carteira?', 'A Aportou junta os seus bancos e testa a carteira inteira em 2.000 cenários para os próximos cinco anos. Você vê o caminho pessimista, o do meio e o otimista, em reais de hoje.', 'Testar a minha carteira', '/assinar?quiz=1&de=ativo-cenarios')
             + indice([('cap-empresa', rot_empresa, 'Sobre a Petrobras e os indicadores'), ('cap-proventos', rot_prov, 'O histórico ano a ano e o preço teto'),
                       ('cap-perguntas', rot_perg, 'As 10 perguntas e as empresas do setor'), ('cap-mais', rot_mais, 'Resumo, números, a leitura da IA, notícias e a cadeia')])
             + capitulo('cap-empresa', rot_empresa, cap1) + capitulo('cap-proventos', rot_prov, cap2, painel=True)
             + capitulo('cap-perguntas', rot_perg, cap3) + capitulo('cap-mais', rot_mais, cap4, painel=True)
             + fecho('PETR4 ao lado do resto da sua carteira', 'Junte os seus bancos: a Aportou mostra o que você tem, avisa quando algo muda e responde com números.', 'Conectar minha carteira', '/assinar?quiz=1&de=ativo')
             + '</main>\n' + pe_html(['../_comum/base.js', '../_comum/aberturas.js', '../_comum/petr4-proventos.js', '../_comum/petr4-serra.js', 'pagina.js']))
    return saida, ()


def cartao_link(b):
    m = re.match(r'^(A análise completa de \S+?)(?= |[A-Z][a-z])\s?(.*?)\s?Abrir$', b['x'])
    return {'href': b['href'], 'titulo': m.group(1), 'texto': m.group(2), 'h3': False}


# ═══════════════════════════ /dividendos/PETR4 ═══════════════════════════
@pagina('dividendos-petr4')
def dividendos(d):
    antes, ss = secoes(d['fluxo'])
    h1 = primeiro(antes, 'h')['x']
    lead = antes[5]['x']
    fontes_topo = [antes[9]['x'], antes[12]['x']]
    cta_t, cta_p, cta_a = antes[16]['x'], antes[17]['x'], antes[18]
    eyebrow = antes[19]['x']
    corpo = ab.linha_do_tempo(h1, primeiro(antes, 'ol')['itens'], '4,87',
                              ['por ação em 12 meses', 'dividend yield <b>11,75%</b>', 'próximo pagamento <b>21 dez 2026</b>'],
                              [('12M', '12 meses', True), ('5A', '5 anos', False)], 'Período',
                              'Proventos reais, pela data com, da página do site em 11/12/2026. O arco liga a data com ao pagamento',
                              'Linha do tempo dos proventos de PETR4: cada data com, o valor por ação e o dia do pagamento')

    # a tela seguinte: o que pagou em 12 meses, num cartão branco sobre a bandeira de faixas
    s12 = acha(ss, 'O que pagou em 12 meses.')
    b = s12['b']
    sub = b[0]['x']
    pares = [[b[i]['x'], [b[i + 1]['x']]] for i in range(1, 11, 2)]
    fonte_12, link_dy = b[11]['x'], b[12]
    valores = [x['x'] for x in b[13:19]]
    anos = [x['x'] for x in b[19:25]]
    leg = b[25]['x']
    bar = {'rotulo': 'Proventos por ano: ' + '; '.join(f'{a} {v}' for a, v in zip(anos, valores)),
           'itens': [f'{a}: {v} por ação' for a, v in zip(anos, valores)]}
    TX = ' class="av-texto-v"'
    cel = ''.join(f'<div><dt>{a}</dt><dd{TX if not re.search(chr(92) + "d", v[0]) else ""}>{v[0]}</dd></div>' for a, v in pares)
    fontes_c = list(dict.fromkeys([fonte_12] + fontes_topo))
    cartao = f'''<div class="av-base"><canvas class="ad-faixas" aria-hidden="true"></canvas>
  <section class="av-cartao" aria-labelledby="av-12m">
    <p class="ad-mono av-olho">{eyebrow}</p>
    <h2 class="ad-serifa av-cartao-t" id="av-12m">{esc(s12["h"])}</h2>
    <p class="av-cartao-dek">{lead}</p>
    <dl class="av-nums" style="--n: 5">{cel}</dl>
    <div class="av-cartao-grafico">{barras(bar)}<p class="av-barras-leg">{sub}. {leg}</p></div>
    <div class="av-cartao-pe"><div>{"".join(f"<p>{x}</p>" for x in fontes_c)}</div><a href="{attr(link_dy["href"])}">{esc(link_dy["x"])} <span aria-hidden="true">→</span></a></div>
  </section>
</div>
'''
    # a biblioteca
    pp = acha(ss, 'Pagamento por pagamento.')
    pb = pp['b']
    hist = primeiro(pb, 'table')
    n_hist = len(hist['linhas'])
    botao = primeiro(pb, 'botao')['x']
    nota = [x for x in pb if x['t'] == 'p'][1]['x']
    cap1 = (h2(pp['h']) + f'<p class="ad-dek">{pb[0]["x"]}</p>'
            + f'<h3 class="ad-h3">{esc(pb[1]["x"])}</h3>' + nums(pb[2]['pares'])
            + tabela(hist, ident='historico', rotulo=f'Proventos de PETR4: {", ".join(hist["cab"])}')
            + f'<button type="button" class="ad-ver" data-lista="historico" data-mais="{attr(botao)}" data-menos="Ver só os 12 mais recentes" hidden>{esc(botao)}</button>'
            + f'<div class="av-notas"><p>{nota}</p></div>')
    prox = acha(ss, 'Próximos pagamentos.')
    cap1 += h2(prox['h'], mais=True) + f'<p class="ad-dek">{prox["b"][0]["x"]}</p>' + tabela(prox['b'][1]) + f'<p class="av-mais-link">{prox["b"][2]["x"]}</p>'
    out_s = acha(ss, 'Outras empresas do setor.')
    cap1 += h2(out_s['h'], mais=True) + f'<p class="ad-dek">{out_s["b"][0]["x"]}</p>'

    blocos = ['Data com PETR4', 'Quando PETR4 paga dividendos', 'Quanto PETR4 paga por ação', 'Último dividendo de PETR4', 'JCP PETR4 2026', 'Dividend yield de PETR4']
    cap2 = ''.join(sanfona(t, prosa(acha(ss, t)['b']), aberta=(i == 0)) for i, t in enumerate(blocos))
    edu = ['Como funciona o pagamento de dividendos de PETR4', 'O histórico de PETR4 em números', 'Dividendos, JCP e imposto de renda']
    cap3 = ''.join(sanfona(t, prosa(acha(ss, t)['b']), aberta=(i == 0)) for i, t in enumerate(edu))
    fq = acha(ss, 'Dúvidas sobre os dividendos de PETR4.')
    cap4 = h2(fq['h']) + faq(primeiro(fq['b'], 'faq'), 'lista-faq', 'faq-div')
    ca = acha(ss, 'Continue a análise.')
    cb = ca['b']
    cards = primeiro(cb, 'ul')['itens'] + [cartao_link(cb[1])]
    vj_i = next(i for i, x in enumerate(cb) if x['t'] == 'p' and x['x'] == 'Veja também')
    fontes = [x['x'] for x in cb[vj_i + 2:] if x['t'] == 'p']
    cap5 = (h2(ca['h']) + lista_links(cards) + veja(cb[vj_i + 1]['itens'], rotulo=cb[vj_i]['x'])
            + '<div class="av-fontes">' + ''.join(f'<p>{x}</p>' for x in fontes) + '</div>')

    saida = (cabeca(d) + menu([('#av-12m', '12 meses'), ('#cap-pagamentos', 'Pagamentos'), ('#cap-duvidas', 'Dúvidas')])
             + '<main>\n' + corpo + cartao
             + convite_papel(cta_t, cta_p, 'Conectar minha carteira', cta_a['href'])
             + indice([('cap-pagamentos', 'Pagamentos', 'Cada provento desde 2007, o próximo e os já anunciados'), ('cap-datas', 'Datas e valores', 'Data com, quando paga, quanto paga, o último, JCP e DY'),
                       ('cap-entender', 'Entender', 'Como funciona, o histórico em números e o imposto'), ('cap-duvidas', 'Dúvidas', f'As {len(primeiro(fq["b"], "faq")["itens"])} perguntas'),
                       ('cap-alem', 'Ir além', 'Calculadoras, rankings e a análise completa')])
             + capitulo('cap-pagamentos', 'Pagamentos', cap1) + capitulo('cap-datas', 'Datas e valores', cap2, painel=True)
             + capitulo('cap-entender', 'Entender', cap3) + capitulo('cap-duvidas', 'Dúvidas', cap4, painel=True)
             + capitulo('cap-alem', 'Ir além', cap5)
             + fecho('Os proventos da sua carteira, num lugar só', 'Junte os seus bancos: a Aportou mostra o que cada ativo pagou e o que ainda vai cair.', 'Conectar minha carteira', '/assinar?quiz=1&de=dividendos-fecho')
             + '</main>\n' + pe_html(['../_comum/base.js', '../_comum/aberturas.js', '../_comum/petr4-proventos.js', '../_comum/petr4-serra.js', 'pagina.js']))
    return saida, ()


def campo_valor(rotulo, valor, prontos, aria):
    bts = ''.join(f'<button type="button" role="radio" data-valor="{v}" aria-checked="{"true" if on else "false"}">{esc(t)}</button>' for v, t, on in prontos)
    return (f'<div class="av-campo"><label for="av-campo"><span>{esc(rotulo)}</span><b><i>R$</i><input id="av-campo" value="{attr(valor)}" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="{attr(aria)}"></b></label>'
            f'<div class="av-prontos" role="radiogroup" aria-label="Valores prontos">{bts}</div></div>')


def resultados(pares, forte=None, rotulo='O resultado'):
    FORTE = ' class="av-res--forte"'
    arts = ''.join(f'<article{FORTE if i == forte else ""}><h3>{esc(h)}</h3><p data-res="{i}">{v}</p></article>' for i, (h, v) in enumerate(pares))
    return f'<div class="av-res-r"><p class="ad-mono av-olho">{esc(rotulo)}</p><div class="av-res" style="--n: {len(pares)}">{arts}</div></div>'


PRONTOS = [('1000', 'R$ 1 mil', True), ('5000', 'R$ 5 mil', False), ('10000', 'R$ 10 mil', False), ('100000', 'R$ 100 mil', False)]


# ═══════════════════════════ /quanto-rende/PETR4 ═══════════════════════════
@pagina('quanto-rende-petr4')
def quanto_rende(d):
    antes, ss = secoes(d['fluxo'])
    h1 = primeiro(antes, 'h')['x']
    sub, frase = antes[4]['x'], antes[5]['x']
    corpo = ab.conversa(h1, primeiro(antes, 'ol')['itens'], frase, 'Quanto R$ 1.000 em PETR4 teriam recebido de proventos em 12 meses?',
                        'Em 12 meses, no preço de hoje,', '122,13',
                        ['em proventos', '<b id="av-l-pct">12,21%</b> sobre o valor', '<b id="av-l-qtd">25,1004</b> ações a R$ 39,84'],
                        PRONTOS, 'Valor aplicado', 'É uma conta com os proventos já anunciados, não uma recomendação.')
    ap = acha(ss, 'Aplique um valor.')
    b = ap['b']
    ps = [x for x in b if x['t'] == 'p']
    dek, rent, b3, fecha, rec, rot_res = ps[0]['x'], ps[1]['x'], ps[2]['x'], ps[3]['x'], ps[4]['x'], ps[5]['x']
    hs = [(x['x'], b[i + 1]['x']) for i, x in enumerate(b) if x['t'] == 'h']
    fontes = [x['x'] for x in ps[-2:]]
    cartao = f'''<div class="av-base"><canvas class="ad-faixas" aria-hidden="true"></canvas>
  <section class="av-cartao" aria-labelledby="av-aplique">
    <p class="av-sobre">{sub}</p>
    <h2 class="ad-serifa av-cartao-t" id="av-aplique">{esc(ap["h"])}</h2>
    <p class="av-cartao-dek">{dek}</p>
    {campo_valor(primeiro(b, "txt")["x"], "1.000,00", PRONTOS, "Valor, padrão R$ 1.000,00")}
    {resultados(hs, forte=1, rotulo=rot_res).replace('<article', '<article', 1)}
    <div class="av-notas"><p>{rent}</p><p id="av-b3">{b3}</p><p>{fecha}</p><p>{rec}</p></div>
    <div class="av-cartao-pe"><div>{"".join(f"<p>{x}</p>" for x in fontes)}</div></div>
  </section>
</div>
'''
    como = acha(ss, 'Como a conta é feita.')
    fq = acha(ss, 'Perguntas sobre quanto rende PETR4.')
    ca = acha(ss, 'Continue a leitura.')
    cap1 = sanfona(como['h'], prosa(como['b']), aberta=True)
    cap2 = h2(fq['h']) + f'<p class="ad-dek">{fq["b"][0]["x"]}</p>' + faq(primeiro(fq['b'], 'faq'), 'lista-faq', 'faq-qr')
    vj = [i for i, x in enumerate(ca['b']) if x['t'] == 'p'][0]
    cap3 = h2(ca['h']) + lista_links(primeiro(ca['b'], 'ul')['itens']) + veja(ca['b'][vj + 1]['itens'], rotulo=ca['b'][vj]['x'])
    saida = (cabeca(d) + menu([('#av-aplique', 'Aplique um valor'), ('#cap-entender', 'A conta'), ('#cap-duvidas', 'Perguntas')])
             + '<main>\n' + corpo + cartao
             + convite('Os 2.000 cenários', 'Você sabe quanto PETR4 rende. E a sua carteira inteira?', 'A Aportou junta os seus bancos e testa a carteira inteira em 2.000 cenários para os próximos cinco anos. Você vê o caminho pessimista, o do meio e o otimista, em reais de hoje.', 'Testar a minha carteira', '/assinar?quiz=1&de=quanto-rende-cenarios')
             + indice([('cap-entender', 'Entender', 'Como a conta é feita, com a regra do imposto'), ('cap-duvidas', 'Tirar dúvidas', 'As 3 perguntas'), ('cap-alem', 'Ir além', 'Dividendos e a página de PETR4')])
             + capitulo('cap-entender', 'Entender', cap1) + capitulo('cap-duvidas', 'Tirar dúvidas', cap2, painel=True) + capitulo('cap-alem', 'Ir além', cap3)
             + fecho('Quanto a sua carteira rende, de verdade', 'Junte os seus bancos: a Aportou soma o que cada ativo pagou e mostra a carteira inteira, com os seus números.', 'Conectar minha carteira', '/assinar?quiz=1&de=quanto-rende')
             + '</main>\n' + pe_html(['../_comum/base.js', '../_comum/aberturas.js', '../_comum/petr4-proventos.js', '../_comum/petr4-serra.js', 'pagina.js']))
    return saida, ()


# ═══════════════════════════ /imposto-de-renda/PETR4 ═══════════════════════════
@pagina('imposto-de-renda-petr4')
def imposto(d):
    antes, ss = secoes(d['fluxo'])
    h1 = primeiro(antes, 'h')['x']
    lead, educ = antes[5]['x'], antes[6]['x']
    trilha_itens = [antes[0]['x'], antes[1]['x']]
    qts = [('100', '100', True), ('500', '500', False), ('1000', '1.000', False), ('5000', '5.000', False)]
    corpo = ab.matriz(h1, trilha_itens, '298,14',
                      ['em proventos pagos em 2026, para <b id="av-l-qtd">100</b> ações', '<b>7</b> pagamentos, valores brutos'],
                      qts, 'Quantidade de ações', 'Quantas ações de PETR4 você tinha',
                      'Os sete pagamentos de 2026, da página do site em 11/12/2026. A conta supõe a mesma quantidade o ano todo')
    bd = acha(ss, 'Onde PETR4 entra em Bens e Direitos')
    pg = acha(ss, 'Proventos de PETR4 pagos em 2026')
    t = primeiro(pg['b'], 'table')
    t2 = {'cab': t['cab'] + ['Para 100 ações'], 'linhas': [r + [''] for r in t['linhas']], 'pe': [['Total em 2026', '', 'R$ 2,9814', 'R$ 298,14']]}
    cartao = f'''<div class="av-base"><canvas class="ad-faixas" aria-hidden="true"></canvas>
  <div class="av-cartao">
    <p class="av-cartao-dek av-lead">{lead}</p>
    <div class="av-duas">
      <section aria-labelledby="av-bens"><h2 class="ad-serifa av-cartao-t av-t-m" id="av-bens">{esc(bd["h"])}</h2>{prosa(bd["b"])}</section>
      <section aria-labelledby="av-pagos"><h2 class="ad-serifa av-cartao-t av-t-m" id="av-pagos">{esc(pg["h"])}</h2><div class="ad-prosa"><p>{pg["b"][0]["x"]}</p></div>{tabela(t2, ident="av-pagos-t", rotulo=pg["h"])}
        <p class="av-nota-t">A última coluna é a conta desta página: o valor por ação vezes a quantidade escolhida lá em cima. A soma por ação (R$&nbsp;2,9814) é a dos sete valores da tabela.</p></section>
    </div>
    <div class="av-cartao-pe"><p>{educ}</p></div>
  </div>
</div>
'''
    temas = ['JCP de PETR4, tributação exclusiva', 'Dividendos de PETR4', 'Ganho de capital de PETR4 e o DARF']
    ordem = [s['h'] for s in ss if s['h'] in temas]
    cap1 = ''.join(sanfona(h, prosa(acha(ss, h)['b']), aberta=(i == 0)) for i, h in enumerate(ordem))
    fq = acha(ss, 'Perguntas sobre declarar PETR4.')
    cap2 = h2(fq['h']) + faq(primeiro(fq['b'], 'faq'), 'lista-faq', 'faq-ir')
    ca = acha(ss, 'Continue a leitura.')
    cap3 = h2(ca['h']) + lista_links(primeiro(ca['b'], 'ul')['itens']) + f'<div class="av-fontes"><p>{ca["b"][-1]["x"]}</p></div>'
    saida = (cabeca(d) + menu([('#av-bens', 'Bens e Direitos'), ('#cap-imposto', 'O imposto'), ('#cap-duvidas', 'Perguntas')])
             + '<main>\n' + corpo + cartao
             + convite_papel('Toda a sua carteira, em um só lugar', 'Conecte pelo Open Finance, só leitura: a Aportou mostra o que cada ativo pagou, com os seus números, e a decisão continua sendo sua.', 'Conectar minha carteira', '/assinar?quiz=1&de=imposto-de-renda')
             + indice([('cap-imposto', 'O imposto', 'Dividendos, JCP e ganho de capital com o DARF'), ('cap-duvidas', 'Tirar dúvidas', 'As 4 perguntas'), ('cap-alem', 'Ir além', 'Dividendos, a calculadora de IR, JCP e a página de PETR4')])
             + capitulo('cap-imposto', 'O imposto', cap1) + capitulo('cap-duvidas', 'Tirar dúvidas', cap2, painel=True) + capitulo('cap-alem', 'Ir além', cap3)
             + fecho('Os proventos do ano, já somados', 'Junte os seus bancos: a Aportou mostra o que cada ativo pagou na sua carteira, com os seus números.', 'Conectar minha carteira', '/assinar?quiz=1&de=imposto-de-renda-fecho')
             + '</main>\n' + pe_html(['../_comum/base.js', '../_comum/aberturas.js', '../_comum/petr4-proventos.js', '../_comum/petr4-serra.js', 'pagina.js']))
    return saida, ()


# ═══════════════════════════ /quanto-rende/tesouro/tesouro-prefixado-2029 ═══════════════════════════
@pagina('quanto-rende-tesouro')
def tesouro(d):
    antes, ss = secoes(d['fluxo'])
    h1 = primeiro(antes, 'h')['x']
    sub, frase = antes[4]['x'], antes[5]['x']
    corpo = ab.noite_faixas(h1, primeiro(antes, 'ol')['itens'], frase, '1.260,60',
                            ['líquido de IR em <b>01/01/2029</b>', 'taxa de hoje <b>13,86%</b>', 'bruto <b id="av-l-bruto">R$ 1.306,59</b>'],
                            PRONTOS, 'Valor aplicado',
                            'A altura é a conta com a taxa de 10/12/2026, não uma ilustração; a ponta clara é o IR de cada dia. Vender antes sai pelo preço do dia',
                            'Do valor aplicado hoje ao vencimento em 01/01/2029, mês a mês, com a parte do imposto em cada ponto')
    ap = acha(ss, 'Aplique um valor.')
    b = ap['b']
    ps = [x for x in b if x['t'] == 'p']
    dek, rec, formula, pu, selic, lei, rot_res = (x['x'] for x in ps[:7])
    hs = [(x['x'], b[i + 1]['x']) for i, x in enumerate(b) if x['t'] == 'h']
    fontes = [x['x'] for x in ps[-2:]]
    cartao = f'''<div class="av-base"><canvas class="ad-faixas" aria-hidden="true"></canvas>
  <section class="av-cartao" aria-labelledby="av-aplique">
    <p class="av-sobre">{sub}</p>
    <h2 class="ad-serifa av-cartao-t" id="av-aplique">{esc(ap["h"])}</h2>
    <p class="av-cartao-dek">{dek}</p>
    {campo_valor(primeiro(b, "txt")["x"], "1.000,00", PRONTOS, "Valor, padrão R$ 1.000,00")}
    {resultados(hs, forte=4, rotulo=rot_res)}
    <div class="av-notas"><p id="av-formula">{formula}</p><p>{pu}</p><p>{selic}</p><p>{lei}</p><p>{rec}</p></div>
    <div class="av-cartao-pe"><div>{"".join(f"<p>{x}</p>" for x in fontes)}</div></div>
  </section>
</div>
'''
    fq = acha(ss, 'Perguntas sobre este título.')
    ca = acha(ss, 'Continue a leitura.')
    cap1 = h2(fq['h']) + f'<p class="ad-dek">{fq["b"][0]["x"]}</p>' + faq(primeiro(fq['b'], 'faq'), 'lista-faq', 'faq-td')
    cards = [x for x in ca['b'] if x['t'] == 'cartao']
    vj = [i for i, x in enumerate(ca['b']) if x['t'] == 'p'][0]
    cap2 = h2(ca['h']) + lista_links(cards) + veja(ca['b'][vj + 1]['itens'], rotulo=ca['b'][vj]['x'])
    saida = (cabeca(d) + menu([('#av-aplique', 'Aplique um valor'), ('#cap-duvidas', 'Perguntas'), ('#cap-alem', 'Ir além')])
             + '<main>\n' + corpo + cartao
             + convite('Os 2.000 cenários', 'Você sabe quanto o título rende. E a sua carteira inteira?', 'A Aportou junta os seus bancos e testa a carteira inteira em 2.000 cenários para os próximos cinco anos. Você vê o caminho pessimista, o do meio e o otimista, em reais de hoje.', 'Testar a minha carteira', '/assinar?quiz=1&de=tesouro-cenarios')
             + indice([('cap-duvidas', 'Tirar dúvidas', 'As 3 perguntas sobre o título'), ('cap-alem', 'Ir além', 'O título e o Tesouro Direto hoje')])
             + capitulo('cap-duvidas', 'Tirar dúvidas', cap1, painel=True) + capitulo('cap-alem', 'Ir além', cap2)
             + fecho('A renda fixa ao lado do resto', 'Junte os seus bancos: a Aportou mostra o Tesouro, as ações e os fundos numa carteira só, com os seus números.', 'Conectar minha carteira', '/assinar?quiz=1&de=tesouro')
             + '</main>\n' + pe_html(['../_comum/base.js', '../_comum/aberturas.js', 'pagina.js']))
    return saida, ()
