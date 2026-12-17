"""Compara dois períodos nos exports ZIP em português do Search Console, sem enviar dados."""
import argparse
import csv
import io
import re
from collections import Counter, defaultdict
from urllib.parse import urlsplit
from zipfile import ZipFile

# A raiz antiga é B2B. Aceitar famílias conhecidas evita incorporar lançamentos
# B2B e outros subdomínios ao histórico B2C depois da migração.
LEGADO = set("""
    calculadora calculadoras dividendos asset ranking rankings setor setores
    imposto-de-renda quanto-rende tesouro noticias guias glossario graficos
    crypto planilha tese teses institucional fiis acoes-que-pagam-dividendos
    acoes-que-pagam-dividendos-mensais jcp
""".split())
TETO = '/calculadora/preco-teto'


def tabela(arquivo, nome):
    with arquivo.open(nome + '.csv') as raw:
        return list(csv.reader(io.TextIOWrapper(raw, encoding='utf-8-sig')))


def ler(caminho, dominio):
    with ZipFile(caminho) as arquivo:
        filtros = tabela(arquivo, 'Filtros')
        cabecalho, *linhas = tabela(arquivo, 'Páginas')
    if len(cabecalho) != 9 or [c.split()[-1] for c in cabecalho[1:]] != [
        'Cliques', 'Cliques', 'Impressões', 'Impressões', 'CTR', 'CTR', 'Posição', 'Posição'
    ]:
        raise ValueError('Use a exportação em português com a comparação de períodos ativa.')
    dados = defaultdict(Counter)
    for url, *valores in linhas:
        pagina = urlsplit(url)
        if pagina.hostname not in (dominio, 'www.' + dominio):
            continue
        rota = pagina.path.rstrip('/') or '/'
        if dominio == 'redentia.com.br' and rota.split('/')[1] not in LEGADO:
            continue
        for i in (0, 1):
            imp = int(valores[2+i])
            dados[rota]['c', i] += int(valores[i])
            dados[rota]['i', i] += imp
            if imp:
                dados[rota]['p', i] += imp * float(valores[6+i].replace(',', '.'))
    if not dados:
        raise ValueError(f'Nenhuma página B2C de {dominio} em {caminho}. Confira a ordem dos arquivos.')
    return (filtros, cabecalho), dados


def exibir(nome, dados, incluir):
    total = Counter()
    for rota, valores in dados.items():
        if incluir(rota):
            total.update(valores)
    def coluna(i):
        c, n = total['c', i], total['i', i]
        if not n:
            return '—'
        return f"{c:4} / {n:6} / {100*c/n:5.2f}% / {total['p', i]/n:4.1f}".replace('.', ',')
    print(f'{nome:22} {coluna(1):>30}   {coluna(0):>30}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('aportou_zip')
    parser.add_argument('redentia_zip')
    args = parser.parse_args()
    recorte, dados = ler(args.aportou_zip, 'aportou.com.br')
    outro, legado = ler(args.redentia_zip, 'redentia.com.br')
    if recorte != outro:
        parser.error('Os períodos ou filtros das duas propriedades diferem.')
    for rota, linha in legado.items():
        dados[rota].update(linha)
    print(' · '.join(valor for _, valor in recorte[0][1:]))
    print('Por página exportada · cliques / impressões / CTR / posição ponderada')
    print(f"{'Grupo':22} {'Anterior':>30}   {'Atual':>30}")
    def teto(rota):
        return rota == TETO or rota.startswith(TETO + '/')
    exibir('B2C', dados, lambda r: True)
    exibir('B2C sem preço teto', dados, lambda r: not teto(r))
    exibir('Preço teto', dados, teto)
    exibir('  Principal', dados, lambda r: r == TETO)
    exibir('  Ativos', dados, lambda r: re.fullmatch(TETO + '/[A-Z][A-Z0-9]{3,5}', r))
    exibir('Outras calculadoras', dados, lambda r: r.startswith('/calculadora/') and not teto(r))
    for nome in ('cdi', 'selic', 'juros-compostos', 'quanto-investir', 'cdb', 'ipca', 'poupanca', 'renda-fixa'):
        exibir('  ' + nome, dados, lambda r: r == '/calculadora/' + nome)


if __name__ == '__main__':
    main()
