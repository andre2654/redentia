# o texto de busca da /graficos, copiado por script do código do site (origin/redentia-v2), sem redigitar:
# título, descrição, H1 e lead (pages/graficos.vue), os textos de cada gráfico e o JSON-LD (utils/graficos.ts),
# as linhas do painel (GraficoPainel.vue). Só os NÚMEROS são de exemplo: no site eles vêm do Banco Central e da B3.
import subprocess, re, json, html
REPO = '/Users/saraiva/Documents/GitHub/Redentia/Frontend'
git = lambda p: subprocess.run(['git', '-C', REPO, 'show', 'origin/redentia-v2:' + p], capture_output=True, text=True, check=True).stdout
ts, vue, painel = git('app/utils/graficos.ts'), git('app/pages/graficos.vue'), git('app/components/graficos/GraficoPainel.vue')
const = lambda n: re.search(n + r"\s*=\s*\n?\s*'([^']*)'", ts).group(1)
TITULO, DESCRICAO, AVISO, CITACAO_CDI = const('GRAFICOS_TITULO'), const('GRAFICOS_DESCRICAO'), const('AVISO'), const('CITACAO_CDI')
H1 = re.search(r'titulo="([^"]*)"', vue).group(1)
LEAD = re.search(r'lead="([^"]*)"', vue).group(1)
TRILHA = re.findall(r"\{ name: '([^']*)', path: ([A-Z_]+|'[^']*') \}", vue)
EMBED_ROTULO = re.search(r'class="gp-embed-rotulo">([^<]*)<', painel).group(1)
BAIXAR = re.search(r'download>([^<]*)<', painel).group(1)
COPIAR = re.search(r"\{\{ copiado \? '([^']*)' : '([^']*)' \}\}", painel).groups()
# os textos fixos de cada gráfico, na ordem em que aparecem no arquivo
def campo(bloco, nome): m = re.search(nome + r": `?'?([^`'\n]*)`?'?,\n", bloco); return m.group(1) if m else None
blocos = {i: ts[ts.index(f"id: '{i}',"):] for i in ('cdi', 'proventos', 'fiis')}
FIXO = {i: {k: campo(b, k) for k in ('nome', 'titulo', 'linha', 'nota')} for i, b in blocos.items()}

MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
MESES_L = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
n2 = lambda v: f'{v:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
pct2 = lambda v: n2(v) + '%'
curta = lambda iso: f'{int(iso[8:])} {MESES[int(iso[5:7]) - 1]} {iso[:4]}'
dia = lambda iso: f'{int(iso[8:])} {MESES[int(iso[5:7]) - 1]}'

# ——— os números de exemplo (ILUSTRAÇÃO) ———
HOJE = '2026-12-11'
CDI_AA, CDI_DATA = 14.90, '2026-12-10'
PROV = [('2026-12-07', 6), ('2026-12-08', 4), ('2026-12-09', 9), ('2026-12-10', 5), ('2026-12-11', 12), ('2026-12-12', 3), ('2026-12-13', 2)]
FIIS = [('VGHF11', .1342), ('MXRF11', .1298), ('RECR11', .1265), ('CPTS11', .1231), ('KNCR11', .1207), ('IRDM11', .1184), ('KNRI11', .0962), ('HGLG11', .0891)]
FAIXAS_IR = [('Até 180 dias', .225), ('181 a 360 dias', .2), ('361 a 720 dias', .175), ('Acima de 720 dias', .15)]

def graficos():
    dt = curta(CDI_DATA)
    serie = f'Série 4389 do SGS, taxa anualizada: {pct2(CDI_AA)} ao ano em {dt}.'
    cdi = dict(id='cdi', **FIXO['cdi'], linha_txt=FIXO['cdi']['linha'].replace('${pct2(anualPercent)}', pct2(CDI_AA)),
        descricao=f'{serie} O líquido de cada faixa é essa taxa multiplicada por (1 − alíquota): 22,5% até 180 dias, 20% de 181 a 360, 17,5% de 361 a 720 e 15% acima de 720. {AVISO}',
        alt=f'CDI líquido da tabela regressiva de IR em {dt}', barras=[(r, (1 - a), pct2(CDI_AA * (1 - a)), a) for r, a in FAIXAS_IR],
        fonte=f'{CITACAO_CDI}. Referência: {dt}.', data=CDI_DATA, dataTexto=dt, cobertura=CDI_DATA, nota_txt=serie, png='/graficos/cdi.png', altura=560, taxa=CDI_AA)
    ini, fim = PROV[0][0], PROV[-1][0]; mx = max(n for _, n in PROV)
    periodo = f'{int(ini[8:])} a {int(fim[8:])} de {MESES_L[int(fim[5:7]) - 1]} de {fim[:4]}'
    prov = dict(id='proventos', **FIXO['proventos'], linha_txt=FIXO['proventos']['linha'],
        descricao=f'Proventos de renda com data de pagamento de {periodo}, lidos em {curta(HOJE)} nos avisos de proventos da B3. A agenda não traz a data do anúncio, só a data com e a data de pagamento. {AVISO}',
        alt=f'Proventos com pagamento de {periodo}', barras=[(dia(d), n / mx, str(n), d) for d, n in PROV],
        fonte=f'Fonte: avisos de proventos da B3. Período: {periodo}.', data=HOJE, dataTexto=curta(HOJE), cobertura=f'{ini}/{fim}', nota_txt=FIXO['proventos']['nota'], png='/graficos/proventos.png', altura=800)
    pregao = f'Pregão de {curta(CDI_DATA)}'; top = FIIS[0][1]
    fiis = dict(id='fiis', **FIXO['fiis'], linha_txt=FIXO['fiis']['linha'],
        descricao=f'Fundos imobiliários ordenados por dividend yield de 12 meses, com cotação e data de pregão. DY acima de 50% fica de fora, o mesmo corte do ranking. {pregao}. {AVISO}',
        alt=f'FIIs ordenados por DY de 12 meses, {pregao.lower()}', barras=[(t, v / top, pct2(v * 100), v) for t, v in FIIS],
        fonte=f'Fonte: avisos de proventos da B3 e Brapi (B3). {pregao}.', data=CDI_DATA, dataTexto=curta(CDI_DATA), cobertura=CDI_DATA, nota_txt=FIXO['fiis']['nota'], png='/graficos/fiis.png', altura=870)
    return [cdi, prov, fiis]

def jsonld():
    site = 'https://aportou.com.br'
    nos = [{'@context': 'https://schema.org', '@type': 'Dataset', 'name': g['nome'], 'description': g['descricao'], 'url': f"{site}/graficos#{g['id']}",
            'creator': {'@type': 'Organization', 'name': 'Redentia', '@id': f'{site}/#organization'}, 'usageInfo': 'uso livre com crédito', 'temporalCoverage': g['cobertura'],
            'dateModified': g['data'], 'distribution': {'@type': 'DataDownload', 'encodingFormat': 'image/png', 'contentUrl': site + g['png']}, 'isAccessibleForFree': True} for g in graficos()]
    nos.append({'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': site + ('/graficos' if p == 'GRAFICOS_PATH' else p.strip("'"))} for i, (n, p) in enumerate(TRILHA)]})
    mod = max(g['data'] for g in graficos())
    nos.append({'@context': 'https://schema.org', '@type': 'WebPage', '@id': f'{site}/graficos', 'url': f'{site}/graficos', 'name': TITULO, 'dateModified': mod, 'inLanguage': 'pt-BR', 'isPartOf': {'@type': 'WebSite', 'name': 'Aportou', 'url': site}, 'publisher': {'@id': f'{site}/#organization'}})
    return ''.join(f'<script type="application/ld+json">{json.dumps(n, ensure_ascii=False)}</script>\n' for n in nos)

def meta():
    cab = f'<link rel="canonical" href="https://aportou.com.br/graficos">\n' + jsonld()
    return (TITULO, html.escape(DESCRICAO), 'index, follow', cab)

if __name__ == '__main__':
    print(TITULO, '|', DESCRICAO, '|', H1, '|', LEAD, '|', TRILHA, '|', EMBED_ROTULO, BAIXAR, COPIAR)
    print(json.dumps(FIXO, ensure_ascii=False, indent=1))

# ——— o HTML das seções (o texto de busca fica no HTML, não depende do script) ———
def secoes():
    out = []
    for k, g in enumerate(graficos()):
        linhas = ''.join(f'<li><button type="button" class="gr-l" data-i="{i}"><span class="gr-r">{html.escape(r)}</span><span class="gr-t" aria-hidden="true"><i style="--w: {f * 100:.1f}%; --d: {i * 70}ms"></i></span><span class="gr-v">{v}</span></button></li>' for i, (r, f, v, _) in enumerate(g['barras']))
        embed = html.escape(f'<img src="https://aportou.com.br{g["png"]}" alt="{g["alt"]}" width="1200" height="{g["altura"]}">\n<a href="https://aportou.com.br/graficos#{g["id"]}">Gráfico: Aportou</a>')
        fundo = ' us-sec--painel' if k % 2 == 0 else ''
        out.append(f'''<section class="us-sec{fundo} ad-borda gr-sec" id="{g['id']}" data-chega data-grafico="{g['id']}">
  <div class="us-cab"><h2 class="ad-serifa">{html.escape(g['titulo'])}</h2><p>{html.escape(g['linha_txt'])}</p></div>
  <figure class="gr-painel us-sobe">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <ul class="gr-barras" role="list" aria-label="{html.escape(g['alt'])}">{linhas}</ul>
    <span class="ad-ilus ad-mono">Ilustração: números de exemplo</span>
  </figure>
  <div class="gr-pe us-sobe">
    <p class="gr-meta">{html.escape(g['fonte'])} {html.escape(g['nota_txt'])} <span class="gr-marca">{g['dataTexto']} · aportou.com.br</span> <b>{AVISO}</b></p>
    <div class="gr-usar">
      <p class="gr-embed-r">{EMBED_ROTULO}</p>
      <pre class="gr-codigo" id="codigo-{g['id']}">{embed}</pre>
      <div class="gr-bts"><button type="button" class="ad-bt ad-bt--tinta gr-copiar" data-copiar="codigo-{g['id']}">{COPIAR[1]}</button><a class="ad-bt gr-baixar" href="{g['png']}" download data-png="{g['id']}">{BAIXAR}</a></div>
    </div>
  </div>
</section>''')
    return '\n\n'.join(out)

def indice():
    # o índice da abertura: o número principal de cada gráfico, grande, e o gráfico em miniatura (as mesmas barras)
    gs = graficos(); cdi, prov, fiis = gs
    ini, fim = PROV[0][0], PROV[-1][0]
    num = {'cdi': (cdi['barras'][-1][2], f"líquido acima de 720 dias, com o CDI a {pct2(CDI_AA)}"),
           'proventos': (str(sum(n for _, n in PROV)), f"pagamentos de {int(ini[8:])} a {int(fim[8:])} de {MESES_L[int(fim[5:7]) - 1]}"),
           'fiis': (fiis['barras'][0][2], f"o maior DY em 12 meses, {fiis['barras'][0][0]}")}
    def mini(g):
        top = max(range(len(g['barras'])), key=lambda i: g['barras'][i][1])
        return ''.join(f'<i style="--h: {max(.08, f):.3f}"{" class=gr-top" if i == top else ""}></i>' for i, (_, f, _, _) in enumerate(g['barras']))
    return ''.join(f'<li><a href="#{g["id"]}"><span class="gr-i-t">{html.escape(g["titulo"])}</span><b>{num[g["id"]][0]}</b><small>{num[g["id"]][1]}</small><span class="gr-mini" aria-hidden="true">{mini(g)}</span></a></li>' for g in gs)

def dados_js():
    return json.dumps({g['id']: {'titulo': g['titulo'], 'linha': g['linha_txt'], 'fonte': g['fonte'], 'data': g['dataTexto'], 'barras': [[r, f, v, x] for r, f, v, x in g['barras']], 'taxa': g.get('taxa')} for g in graficos()}, ensure_ascii=False)

def trocas():
    return {'GR_H1': html.escape(H1), 'GR_LEAD': html.escape(LEAD), 'GR_AVISO': AVISO, 'GR_SECOES': secoes(), 'GR_INDICE': indice()}
