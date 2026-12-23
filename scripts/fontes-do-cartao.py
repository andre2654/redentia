"""Gera as letras fixas do cartão do link (server/assets/cartao) e a tabela de larguras.

O resvg só enxerga o peso padrão de uma fonte variável (a Figtree do site é 300), então o
cartão usa três pesos estáticos tirados do mesmo arquivo. A tabela de larguras vai para
app/utils/cartao/larguras.ts: o tamanho do número grande é decidido na conta, sem adivinhar.

Uso: python3 scripts/fontes-do-cartao.py   (pede fonttools e brotli)
"""
import json
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

RAIZ = Path(__file__).resolve().parent.parent
ORIGEM = RAIZ / 'public/fonts/figtree-latin.woff2'
DESTINO = RAIZ / 'server/assets/cartao'
PESOS = (500, 700, 800)

DESTINO.mkdir(parents=True, exist_ok=True)
larguras = {}
for peso in PESOS:
    fonte = instancer.instantiateVariableFont(TTFont(ORIGEM), {'wght': peso})
    for registro in list(fonte['name'].names):
        if registro.nameID in (16, 17, 21, 22, 25):
            fonte['name'].removeNames(nameID=registro.nameID)
    for plataforma, codificacao, idioma in ((3, 1, 0x409), (1, 0, 0)):
        fonte['name'].setName('Figtree', 1, plataforma, codificacao, idioma)
        fonte['name'].setName('Regular', 2, plataforma, codificacao, idioma)
        fonte['name'].setName(f'Figtree {peso}', 4, plataforma, codificacao, idioma)
    # TTF puro: o leitor de woff2 do resvg-wasm quebra com o arquivo que o fonttools comprime.
    fonte.flavor = None
    fonte.save(DESTINO / f'figtree-{peso}.ttf')
    em = fonte['head'].unitsPerEm
    avancos = fonte['hmtx']
    larguras[peso] = {chr(c): round(avancos[g][0] / em, 4) for c, g in sorted(fonte.getBestCmap().items()) if 32 <= c}

linhas = [
    '/**',
    ' * Largura de cada letra da Figtree, em frações do corpo. GERADO por scripts/fontes-do-cartao.py:',
    ' * não edite à mão. É o que permite decidir o corpo do número grande antes de desenhar.',
    ' */',
    f'export type PesoDoCartao = {" | ".join(str(p) for p in PESOS)}',
    '',
    'export const LARGURAS: Record<PesoDoCartao, Record<string, number>> = {',
    *[f'  {p}: {json.dumps(larguras[p], ensure_ascii=False, separators=(",", ":"))},' for p in PESOS],
    '}',
    '',
]
(RAIZ / 'app/utils/cartao').mkdir(parents=True, exist_ok=True)
(RAIZ / 'app/utils/cartao/larguras.ts').write_text('\n'.join(linhas), encoding='utf8')
print({p: len(v) for p, v in larguras.items()})
