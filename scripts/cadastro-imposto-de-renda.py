"""Gera app/content/imposto-de-renda/cadastro.ts: nome, CNPJ e quem manda o informe de cada
papel de /imposto-de-renda, a partir dos cadastros abertos da CVM.

O CNPJ sai num arquivo fixo e conferido porque um número errado aqui vai parar na declaração
de quem copiou. O caminho de cada ticker até o CNPJ:
  - companhia: o código de negociação do formulário cadastral (FCA). O nome registrado vem do
    cadastro de companhias abertas;
  - fundo: o ISIN do informe mensal mais novo. O nome e o administrador vêm do registro de fundos.
Quem escreveu o código errado na CVM está em A_MAO, com o motivo.

O campo `antes` guarda o nome e os códigos anteriores, para a busca do índice: a declaração do ano
passado ainda diz Eletrobras e ELET3.

Código que leva a dois CNPJs, CNPJ fora do cadastro ou dígito verificador que não fecha: o papel
sai com cnpj null (a página manda conferir no informe) e o script avisa no fim.

Uso: python3 scripts/cadastro-imposto-de-renda.py [pasta]
A pasta guarda os arquivos da CVM entre uma rodada e outra; sem ela, baixa tudo de novo.
Rode quando a lista de papéis mudar e antes de cada temporada, e leia o diff linha a linha.
"""
import csv
import io
import os
import re
import sys
import tempfile
import unicodedata
import urllib.request
import zipfile
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LISTA = RAIZ / 'app/utils/impostoRendaLiquidos.ts'
DESTINO = RAIZ / 'app/content/imposto-de-renda/cadastro.ts'

# O ano que a próxima declaração cobre. Troque em junho, com a temporada encerrada, e não em janeiro:
# até maio se declara o ano que passou, e a página lista os proventos dele.
ANO_BASE = 2026

CVM = 'https://dados.cvm.gov.br'
ARQUIVOS = {
    'companhias': f'{CVM}/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv',
    'formulario': f'{CVM}/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_{ANO_BASE}.zip',
    'formularioAntes': f'{CVM}/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_{ANO_BASE - 1}.zip',
    'fundos': f'{CVM}/dados/FI/CAD/DADOS/registro_fundo_classe.zip',
    'informeMensal': f'{CVM}/dados/FII/DOC/INF_MENSAL/DADOS/inf_mensal_fii_{ANO_BASE}.zip',
}
# O nome que aparece na tela e a página do conjunto de dados, que é o endereço que uma pessoa abre.
FONTES = {
    'companhias': ('cadastro de companhias abertas', f'{CVM}/dataset/cia_aberta-cad'),
    'formulario': ('formulário cadastral', f'{CVM}/dataset/cia_aberta-doc-fca'),
    'fundos': ('registro de fundos', f'{CVM}/dataset/fi-cad'),
    'informeMensal': ('informe mensal dos fundos imobiliários', f'{CVM}/dataset/fii-doc-inf_mensal'),
}

# O código no cadastro da CVM está errado ou repetido. O CNPJ foi achado pelo nome registrado e
# conferido na lista de empresas e de fundos da B3 (23/12/2026).
A_MAO = {
    'BPAC11': '30.306.294/0001-45',  # o formulário traz o código 000000
    'AURA33': '07.857.093/0001-14',  # companhia estrangeira, formulário sem código
    'PPLA11': '15.073.274/0001-88',  # companhia estrangeira, formulário sem código
    'WDCN3': '05.917.486/0001-40',  # o formulário traz N/A
    'CSNA3': '33.042.730/0001-04',  # o formulário traz 4030, o código da empresa na CVM
    'CMIN3': '08.902.291/0001-15',  # o formulário traz 25585, o código da empresa na CVM
    'MBRF3': '03.853.896/0001-40',  # o formulário traz ADR
    'OBTC3': '59.693.110/0001-29',  # o formulário traz OBTC, sem o número
    'EQPA3': '04.895.728/0001-80',  # o formulário traz o código antigo, CELP3
    'TRXF11': '28.548.288/0001-52',  # um segundo fundo informou o mesmo ISIN
    'SPTW11': '15.538.445/0001-05',  # outros seis fundos informaram o mesmo ISIN; nenhum negocia em bolsa
    'PCIP11': '28.729.197/0001-13',  # o ISIN ainda é o do código antigo, BRCVBICTF001
    'PMLL11': '26.499.833/0001-32',  # o ISIN ainda é o do código antigo, BRMALLCTF007
    'XLPR11': '35.689.733/0001-60',  # o ISIN ainda é o do código antigo, BRRRCICTF005
    'ONDA11': '52.966.340/0001-75',  # o ISIN ainda é o do código antigo, BRONDVCTF002
}

# Código que saiu de cena e que os formulários deste ano e do anterior não ligam ao CNPJ do papel de
# agora: quem declara copia do ano passado. A data é o primeiro pregão do código novo, lida em 23/12/2026
# nos ofícios e no arquivo de cotações da B3, na RI da empresa ou na notícia do aviso ao mercado.
CODIGOS_DE_ANTES = {
    'AZZA3': ['ARZZ3', 'SOMA3'],  # 01/08/2024, a Arezzo incorporou o Grupo Soma
    'ISAE4': ['TRPL4'],  # 18/11/2024, a CTEEP passou a se chamar ISA Energia
    'MOTV3': ['CCRO3'],  # 02/05/2025, a CCR passou a se chamar Motiva
    'NATU3': ['NTCO3'],  # 02/07/2025, a Natura incorporou a holding, a Natura &Co
    'MBRF3': ['BRFS3', 'MRFG3'],  # 23/09/2025, a Marfrig incorporou a BRF
    'WDCN3': ['LVTC3'],  # 01/10/2025, só o código mudou
    'EMBJ3': ['EMBR3'],  # 03/11/2025, só o código mudou
    'AUAU3': ['PETZ3'],  # 05/01/2026, a Petz se juntou à Cobasi
    'AXIA3': ['AXIA5', 'AXIA6'],  # 08/06/2026, as preferenciais viraram ordinárias
}

# O final do código diz o tipo da ação. As exceções vieram do arquivo de cotações da B3 (22/12/2026).
TIPO_PELO_FINAL = {'3': 'on', '4': 'pn', '5': 'pna', '6': 'pnb', '7': 'pnc', '11': 'unit'}
TIPO_A_MAO = {'AURA33': 'bdr', 'PPLA11': 'bdr', 'PINE14': 'bonus'}

# O nome que a pessoa conhece, pela raiz do código. A razão social vai à parte, em `registro`.
NOMES = dict(linha.split('=') for linha in '''
ABCB=ABC Brasil
ABEV=Ambev
ALLD=Allied
ALOS=Allos
ALUP=Alupar
ARML=Armac
ASAI=Assaí
AUAU=Petz Cobasi
AURA=Aura Minerals
AURE=Auren
AXIA=Axia Energia
AZZA=Azzas 2154
B3SA=B3
BAUH=Excelsior Alimentos
BAZA=Banco da Amazônia
BBAS=Banco do Brasil
BBDC=Bradesco
BBSE=BB Seguridade
BEEF=Minerva
BEES=Banestes
BGIP=Banese
BMGB=Banco Bmg
BNBR=Banco do Nordeste
BPAC=BTG Pactual
BRAP=Bradespar
BRBI=BR Partners
BRKM=Braskem
BRSR=Banrisul
CAML=Camil
CASH=Méliuz
CEAB=C&A Modas
CEBR=CEB
CEEB=Coelba
CGAS=Comgás
CGRA=Grazziotin
CLSC=Celesc
CMIG=Cemig
CMIN=CSN Mineração
COGN=Cogna
CPFE=CPFL Energia
CPLE=Copel
CSAN=Cosan
CSMG=Copasa
CSNA=CSN
CSUD=CSU Digital
CURY=Cury
CVCB=CVC Brasil
CXSE=Caixa Seguridade
CYRE=Cyrela
DIRR=Direcional
DTCY=DTCom
ECOR=EcoRodovias
EGIE=Engie Brasil
EKTR=Elektro
EMBJ=Embraer
ENEV=Eneva
ENGI=Energisa
EQPA=Equatorial Pará
EQTL=Equatorial
ETER=Eternit
EVEN=Even
EZTC=EZTEC
FESA=Ferbasa
FIQE=Unifique
FLRY=Fleury
GEPA=Rio Paranapanema Energia
GGBR=Gerdau
GMAT=Grupo Mateus
GOAU=Metalúrgica Gerdau
GRND=Grendene
HAPV=Hapvida
HBRE=HBR Realty
HYPE=Hypera
IGTI=Iguatemi
INTB=Intelbras
IRBR=IRB Brasil RE
ISAE=ISA Energia
ITSA=Itaúsa
ITUB=Itaú Unibanco
JALL=Jalles Machado
JHSF=JHSF
KEPL=Kepler Weber
KLBN=Klabin
LAVV=Lavvi
LEVE=Metal Leve
LOGG=LOG Commercial Properties
LREN=Lojas Renner
MBRF=MBRF
MDIA=M. Dias Branco
MDNE=Moura Dubeux
MELK=Melnick
MGLU=Magazine Luiza
MILS=Mills
MOTV=Motiva
MOVI=Movida
MTRE=Mitre Realty
MULT=Multiplan
MYPK=Iochpe-Maxion
NATU=Natura
OBTC=OranjeBTC
ONCO=Oncoclínicas
PETR=Petrobras
PGMN=Pague Menos
PINE=Banco Pine
PLPL=Plano & Plano
POMO=Marcopolo
POSI=Positivo Tecnologia
PPLA=PPLA Participations
PRIO=PRIO
PSSA=Porto Seguro
RADL=Raia Drogasil
RAIL=Rumo
RANI=Irani
RDOR=Rede D'Or
RECV=PetroRecôncavo
RENT=Localiza
RIAA=Riachuelo
RNEW=Renova Energia
ROMI=Romi
SANB=Santander Brasil
SAPR=Sanepar
SAUD=Bradsaúde
SBSP=Sabesp
SCAR=São Carlos
SHUL=Schulz
SLCE=SLC Agrícola
SMFT=Smart Fit
SMTO=São Martinho
SNSY=Sansuy
SOJA=Boa Safra
SUZB=Suzano
SYNE=SYN Prop & Tech
TAEE=Taesa
TASA=Taurus Armas
TELB=Telebras
TEND=Tenda
TIMS=TIM
TOTS=TOTVS
TPIS=Triunfo
TRIS=Trisul
TTEN=3tentos
UGPA=Ultrapar
UNIP=Unipar
USIM=Usiminas
VALE=Vale
VAMO=Vamos
VBBR=Vibra
VIVA=Vivara
VIVT=Telefônica Brasil
VLID=Valid
VULC=Vulcabras
VVEO=Viveo
WDCN=WDC Networks
WEGE=WEG
WHRL=Whirlpool
WIZC=Wiz Co
WLMM=WLM
AFHI=AF Invest CRI
ALZR=Alianza Trust Renda Imobiliária
ARRI=Open K Ativos e Recebíveis Imobiliários
ARTE=Ártemis
BCRI=Banestes Recebíveis Imobiliários
BRCR=BTG Pactual Corporate Office Fund
BTCI=BTG Pactual Crédito Imobiliário
BTHF=BTG Pactual Real Estate Hedge Fund
BTLG=BTG Pactual Logística
CACR=Cartesia Recebíveis Imobiliários
CPOF=Capitânia Office
CPSH=Capitânia Shoppings
CPTS=Capitânia Securities II
DEVA=Devant Recebíveis Imobiliários
EURO=Europar
FATN=BRC Renda Corporativa
FIIB=Industrial do Brasil
GARE=Guardian Real Estate
GGRC=Zagros Renda Imobiliária
GTWR=Green Towers
HABT=Habitat Recebíveis Pulverizados
HBCR=HBC Renda Urbana
HFOF=Hedge Top FOFII 3
HGBS=Hedge Brasil Shopping
HGLG=Pátria Log
HGRE=Pátria Escritórios
KIVO=Kilima Volkano Recebíveis Imobiliários
KNCR=Kinea Rendimentos Imobiliários
KNHF=Kinea Hedge Fund
KNIP=Kinea Índices de Preços
KNRI=Kinea Renda Imobiliária
KNSC=Kinea Securities
KNUQ=Kinea Unique HY CDI
KORE=Kinea Oportunidades Real Estate
LVBI=VBI Logístico
MANA=Manatí Capital Hedge Fund
MCCI=Mauá Capital Recebíveis Imobiliários
MCLO=Mauá Capital Logística
MXRF=Maxi Renda
ONDA=Onda Invest Multiestratégia
PCIP=Pátria Crédito Imobiliário Índice de Preços
PMLL=Pátria Malls
PORD=Polo Crédito Imobiliário
PQDP=Parque Dom Pedro Shopping Center
RBRL=Pátria Logística II
RBRX=Pátria Plus Multiestratégia Real Estate
RBRY=Pátria Crédito Imobiliário Estruturado
RBVA=Rio Bravo Renda Varejo
RNGO=Rio Negro
RZAT=Riza Arctium Real Estate
SAPI=Santander Papéis Imobiliários
SEED=Hedge Seed
SNEL=Suno Energias Limpas
SNME=Suno Multiestratégia
SPTW=SP Downtown
SPXS=SPX Real Estate Multiestratégia
TGAR=TG Ativo Real
TJKB=TJK Renda Imobiliária
TRPL=Terras Paulistas
TRXB=TRX Real Estate II
TRXF=TRX Real Estate
URPR=Urca Prime Renda
VGHF=Valora Hedge Fund
VGIR=Valora CRI CDI
VGRI=Valora Renda Imobiliária
VILG=Vinci Logística
VISC=Vinci Shopping Centers
VIUR=Vinci Imóveis Urbanos
VRTA=Fator Verità
VRTM=Fator Verità Multiestratégia
VSHO=Votorantim Shopping
VSLH=Versalhes Recebíveis Imobiliários
WHGR=WHG Real Estate
XLPR=XLPR
XPML=XP Malls
'''.strip().split('\n'))

# Cada empresa escreve o escriturador de um jeito. O primeiro trecho que aparecer no nome decide.
ESCRITURADORES = (
    ('btg', 'BTG Pactual Serviços Financeiros'),
    ('bradesco', 'Banco Bradesco'),
    ('itau corretora', 'Itaú Corretora de Valores'),
    ('itau', 'Itaú Unibanco'),
    ('santander', 'Banco Santander'),
    ('banco do brasil', 'Banco do Brasil'),
    ('nordeste', 'Banco do Nordeste'),
)
# Pela raiz do CNPJ. Entre parênteses, o outro nome com que o mesmo CNPJ ainda assina na CVM.
ADMINISTRADORES = {
    '00066670': 'BEM DTVM',
    '00336036': 'Coinvalores',
    '02332886': 'XP Investimentos',
    '02671743': 'Banvox DTVM',
    '03384738': 'Tivio Capital DTVM',
    '07253654': 'Hedge Investments DTVM',
    '13486793': 'Apex Group DTVM (BRL Trust)',
    '16695922': 'ID Corretora',
    '22610500': 'Vórtx DTVM',
    '27652684': 'Genial Investimentos',
    '33644196': 'Banco Fator',
    '36113876': 'Oliveira Trust DTVM',
    '44077014': 'BR-Capital DTVM',
    '45246410': 'Banco Genial',
    '59281253': 'BTG Pactual Serviços Financeiros',
    '62232889': 'Banco Daycoval',
    '62285390': 'QI Corretora (Singulare)',
    '62318407': 'S3 Caceis Brasil DTVM (Santander Caceis)',
    '62418140': 'Intrag DTVM',
    '72600026': 'Rio Bravo Investimentos DTVM',
}


def cru(cnpj):
    return re.sub(r'[^0-9A-Z]', '', (cnpj or '').upper()).zfill(14)


def mascara(cnpj):
    c = cru(cnpj)
    return f'{c[:2]}.{c[2:5]}.{c[5:8]}/{c[8:12]}-{c[12:]}'


def digitos_fecham(cnpj):
    """Módulo 11. Desde julho de 2026 o CNPJ pode ter letra, que vale o código ASCII menos 48."""
    c = cru(cnpj)
    if not re.fullmatch(r'[0-9A-Z]{12}\d{2}', c) or len(set(c)) == 1:
        return False
    for fim in (12, 13):
        soma = sum((ord(x) - 48) * ((fim - 1 - i) % 8 + 2) for i, x in enumerate(c[:fim]))
        if int(c[fim]) != (0 if soma % 11 < 2 else 11 - soma % 11):
            return False
    return True


def sem_acento(texto):
    return ''.join(c for c in unicodedata.normalize('NFD', texto.lower()) if not unicodedata.combining(c))


def palavras(texto):
    return set(re.findall(r'[a-z0-9]{3,}', sem_acento(texto))) - {'ltda'}


def baixar(pasta):
    """Cada arquivo na pasta, com a data que a CVM publicou como data do arquivo."""
    for nome, url in ARQUIVOS.items():
        destino = pasta / url.rsplit('/', 1)[1]
        if destino.exists():
            continue
        print('baixando', url)
        pedido = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(pedido, timeout=300) as resposta:
            corpo = resposta.read()
            quando = parsedate_to_datetime(resposta.headers['Last-Modified']).timestamp()
        destino.write_bytes(corpo)
        os.utime(destino, (quando, quando))


def caminho(pasta, nome):
    return pasta / ARQUIVOS[nome].rsplit('/', 1)[1]


def data_do(pasta, nome):
    sao_paulo = timezone(timedelta(hours=-3))
    return datetime.fromtimestamp(caminho(pasta, nome).stat().st_mtime, sao_paulo).strftime('%Y-%m-%d')


def tabela(pasta, nome, interno=None):
    arquivo = caminho(pasta, nome)
    if interno:
        with zipfile.ZipFile(arquivo) as z:
            bruto = z.read(interno)
    else:
        bruto = arquivo.read_bytes()
    return list(csv.DictReader(io.StringIO(bruto.decode('latin-1')), delimiter=';', quoting=csv.QUOTE_NONE))


def tickers():
    fonte = LISTA.read_text(encoding='utf8')
    achados = []
    for lista in ('TICKERS_IMPOSTO_RENDA', 'TICKERS_IMPOSTO_RENDA_PROCURADOS'):
        achados += re.findall(r"'([A-Z0-9]+)'", re.search(rf'{lista} = \[(.*?)\] as const', fonte, re.S).group(1))
    return achados


def escriturador(linha):
    nome = sem_acento(linha['Escriturador']).replace('-', ' ')
    for trecho, limpo in ESCRITURADORES:
        if trecho in nome:
            return limpo
    raise SystemExit(f"escriturador novo, escreva o nome em ESCRITURADORES: {linha['Escriturador']}")


def administrador(cnpj, nome):
    if cru(cnpj)[:8] not in ADMINISTRADORES:
        raise SystemExit(f'administrador novo, escreva o nome em ADMINISTRADORES: {nome} ({cnpj})')
    return ADMINISTRADORES[cru(cnpj)[:8]]


def companhias(pasta):
    por_raiz, codigos, encerrados = defaultdict(set), defaultdict(set), set()
    registro, nome_antes, atual, antes = {}, {}, {}, {}
    for nome, ano in (('formulario', ANO_BASE), ('formularioAntes', ANO_BASE - 1)):
        for r in tabela(pasta, nome, f'fca_cia_aberta_valor_mobiliario_{ano}.csv'):
            codigo, cnpj = (r['Codigo_Negociacao'] or '').strip().upper(), cru(r['CNPJ_Companhia'])
            if re.fullmatch(r'[A-Z][A-Z0-9]{3}\d{1,2}', codigo):
                codigos[cnpj].add(codigo)
                if r['Data_Fim_Negociacao']:
                    encerrados.add(codigo)
                if ano == ANO_BASE:
                    por_raiz[codigo[:4]].add(cnpj)
    # O cadastro não traz a companhia estrangeira; o formulário traz.
    for r in tabela(pasta, 'formulario', f'fca_cia_aberta_geral_{ANO_BASE}.csv'):
        registro[cru(r['CNPJ_Companhia'])] = r['Nome_Empresarial']
        nome_antes[cru(r['CNPJ_Companhia'])] = r['Nome_Empresarial_Anterior']
    for r in tabela(pasta, 'companhias'):
        if r['SIT'] == 'ATIVO':
            registro[cru(r['CNPJ_CIA'])] = r['DENOM_SOCIAL']
    for destino, nome, ano in ((atual, 'formulario', ANO_BASE), (antes, 'formularioAntes', ANO_BASE - 1)):
        for r in tabela(pasta, nome, f'fca_cia_aberta_escriturador_{ano}.csv'):
            if not r['Data_Fim_Atuacao']:
                destino[cru(r['CNPJ_Companhia'])] = r

    def informe(cnpj):
        if cnpj not in atual:
            return None, None
        mudou = atual[cnpj]['Data_Inicio_Atuacao'] >= f'{ANO_BASE}-01-01' and cnpj in antes
        return escriturador(atual[cnpj]), escriturador(antes[cnpj]) if mudou else None

    def de_antes(cnpj, ticker):
        velhos = {c for c in codigos[cnpj] if c[:4] != ticker[:4] or c in encerrados} - {ticker}
        velhos.update(CODIGOS_DE_ANTES.get(ticker, []))
        return ' '.join([nome_antes.get(cnpj, ''), *sorted(velhos)])

    return por_raiz, registro, informe, de_antes


def fundos(pasta):
    mensal = defaultdict(dict)
    for r in tabela(pasta, 'informeMensal', f'inf_mensal_fii_geral_{ANO_BASE}.csv'):
        mes, versao = mensal[cru(r['CNPJ_Fundo_Classe'])], int(r['Versao'])
        if r['Data_Referencia'] not in mes or versao > mes[r['Data_Referencia']][0]:
            mes[r['Data_Referencia']] = (versao, r)
    por_raiz, raizes = defaultdict(set), defaultdict(set)
    for cnpj, mes in mensal.items():
        for data, (_, r) in mes.items():
            isin = re.match(r'BR([A-Z0-9]{4})CTF', (r['Codigo_ISIN'] or '').strip().upper())
            if isin:
                raizes[cnpj].add(isin.group(1))
                if data == max(mes):
                    por_raiz[isin.group(1)].add(cnpj)
    registro, quem = {}, {}
    por_id = {r['ID_Registro_Fundo']: r for r in tabela(pasta, 'fundos', 'registro_fundo.csv')}
    linhas = [(r['CNPJ_Fundo'], r, r) for r in por_id.values()]
    linhas += [(r['CNPJ_Classe'], r, por_id.get(r['ID_Registro_Fundo'])) for r in tabela(pasta, 'fundos', 'registro_classe.csv')]
    for cnpj, r, fundo in linhas:
        if r['Situacao'].startswith('Em Funcionamento') and fundo and cru(cnpj) in mensal:
            registro[cru(cnpj)] = r['Denominacao_Social']
            quem[cru(cnpj)] = (fundo['CNPJ_Administrador'], fundo['Administrador'])

    def informe(cnpj):
        primeiro = mensal[cnpj][min(mensal[cnpj])][1]
        mudou = cru(primeiro['CNPJ_Administrador']) != cru(quem[cnpj][0])
        antes = administrador(primeiro['CNPJ_Administrador'], primeiro['Nome_Administrador']) if mudou else None
        return administrador(*quem[cnpj]), antes

    def de_antes(cnpj, ticker):
        # raiz com número é ISIN provisório, não código de negociação
        return ' '.join(sorted(f'{r}11' for r in raizes[cnpj] if r != ticker[:4] and r.isalpha()))

    return por_raiz, registro, informe, de_antes


def ts(valor):
    return 'null' if valor is None else "'" + valor.replace('\\', '\\\\').replace("'", "\\'") + "'"


def main():
    pasta = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp(prefix='cvm-'))
    pasta.mkdir(parents=True, exist_ok=True)
    baixar(pasta)
    cia_raiz, cia_registro, cia_informe, cia_antes = companhias(pasta)
    fii_raiz, fii_registro, fii_informe, fii_antes = fundos(pasta)

    linhas, sem_cnpj, trocas = [], [], []
    for ticker in tickers():
        raiz = ticker[:4]
        if raiz not in NOMES:
            raise SystemExit(f'{ticker} sem nome: escreva em NOMES como a pessoa conhece')
        candidatos = {cru(A_MAO[ticker])} if ticker in A_MAO else cia_raiz.get(raiz) or fii_raiz.get(raiz) or set()
        cnpj = next(iter(candidatos)) if len(candidatos) == 1 else None
        registro = cia_registro.get(cnpj) or fii_registro.get(cnpj)
        if not cnpj or not registro or not digitos_fecham(cnpj):
            sem_cnpj.append((ticker, sorted(candidatos)))
            cnpj = registro = None
        eh_fundo = cnpj in fii_registro or (cnpj is None and raiz in fii_raiz)
        tipo = TIPO_A_MAO.get(ticker) or ('fii' if eh_fundo else TIPO_PELO_FINAL[ticker[4:]])
        informe, antes = (fii_informe if eh_fundo else cia_informe)(cnpj) if cnpj else (None, None)
        if antes:
            trocas.append(f'{ticker}: {antes} → {informe}')
        campos = [('nome', NOMES[raiz]), ('tipo', tipo), ('cnpj', cnpj and mascara(cnpj)),
                  ('registro', registro and re.sub(r'\s+', ' ', registro).strip()), ('informe', informe)]
        campos += [('informeAntes', antes)] if antes else []
        anterior = (fii_antes if eh_fundo else cia_antes)(cnpj, ticker) if cnpj else ''
        if palavras(anterior) - palavras(f'{ticker} {NOMES[raiz]} {registro}'):
            campos.append(('antes', re.sub(r'\s+', ' ', anterior).strip()))
        linhas.append(f'  {ticker}: {{ ' + ', '.join(f'{k}: {ts(v)}' for k, v in campos) + ' },')

    saida = [
        '/**',
        ' * Nome, CNPJ e quem manda o informe dos papéis de /imposto-de-renda.',
        ' * GERADO por scripts/cadastro-imposto-de-renda.py com os cadastros abertos da CVM: não edite à',
        ' * mão. O script diz de onde sai cada campo e quando rodar de novo.',
        ' */',
        "export type TipoDoPapel = 'on' | 'pn' | 'pna' | 'pnb' | 'pnc' | 'unit' | 'bdr' | 'bonus' | 'fii'",
        '',
        'export interface PapelDoCadastro {',
        '  nome: string',
        '  tipo: TipoDoPapel',
        '  /** null: a CVM não confirmou, e a página manda conferir no informe */',
        '  cnpj: string | null',
        '  /** a razão social (ou o nome do fundo) como está na CVM */',
        '  registro: string | null',
        '  /** o escriturador das ações ou o administrador do fundo. null: a CVM não diz */',
        '  informe: string | null',
        '  /** quem fazia o papel dele no começo do ANO_DO_CADASTRO, quando mudou desde então */',
        '  informeAntes?: string',
        '  /** o nome e os códigos de antes, para a busca: "Eletrobras" e "ELET3" acham a Axia */',
        '  antes?: string',
        '}',
        '',
        '/** O ano que a próxima declaração cobre. */',
        f'export const ANO_DO_CADASTRO = {ANO_BASE}',
        '',
        '/** O conjunto de dados da CVM e o dia em que ela publicou o arquivo usado. */',
        'export const FONTES_DO_CADASTRO = {',
        *[f"  {chave}: {{ nome: '{nome}', url: '{url}', data: '{data_do(pasta, chave)}' }},"
          for chave, (nome, url) in FONTES.items()],
        '}',
        '',
        'export const CADASTRO_IR: Record<string, PapelDoCadastro> = {',
        *linhas,
        '}',
        '',
    ]
    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    DESTINO.write_text('\n'.join(saida), encoding='utf8')
    print(f'{len(linhas)} papéis, {len(linhas) - len(sem_cnpj)} com CNPJ confirmado na CVM')
    for ticker, candidatos in sem_cnpj:
        print('  sem CNPJ:', ticker, candidatos)
    print(f'trocas desde janeiro de {ANO_BASE}:', len(trocas))
    for troca in trocas:
        print(' ', troca)


if __name__ == '__main__':
    main()
