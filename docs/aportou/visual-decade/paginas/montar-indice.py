# Monta o índice de todas as páginas refeitas: uma foto da primeira dobra (computador e celular) de cada,
# o resultado da validação e o link. Rode depois que as pastas existirem: python3 montar-indice.py
import os, re, html, json
R = os.path.dirname(os.path.abspath(__file__))
FAMILIAS = [('home', 'Home'), ('calculadoras-renda', 'Calculadoras de juros e renda fixa'), ('calculadoras-acoes', 'Calculadoras de ações e imposto'),
            ('ativo', 'Páginas de ativo'), ('listas', 'Rankings, setores e listas'), ('conteudo', 'Conteúdo editorial'),
            ('funil', 'Funil, entrada e conta'), ('uso', 'Conversa, avisos e busca'), ('institucional', 'Institucional e MCP')]
def achados(pasta):
    r = os.path.join(pasta, 'validacao', 'relatorio.html')
    if not os.path.exists(r): return None
    m = re.search(r'<p>(\d+) achados \((\d+) graves\)', open(r, encoding='utf-8').read())
    return (int(m.group(1)), int(m.group(2))) if m else None
blocos, total, validadas, zero = [], 0, 0, 0
for f, nome in FAMILIAS:
    base = os.path.join(R, f)
    if not os.path.isdir(base): blocos.append(f'<section><h2>{nome}</h2><p class="falta">Ainda não entregue.</p></section>'); continue
    paginas = sorted(d for d in os.listdir(base) if os.path.exists(os.path.join(base, d, 'index.html')))
    if os.path.exists(os.path.join(base, 'index.html')) and not paginas: paginas = ['.']
    cartoes = []
    for p in paginas:
        pasta = os.path.join(base, p); total += 1
        a = achados(pasta); validadas += a is not None; zero += bool(a and a[0] == 0)
        foto_pc = next((f'{p}/validacao/{x}' for x in ['1440x900-0-dobra.png'] if os.path.exists(os.path.join(pasta, 'validacao', x))), None)
        foto_cel = next((f'{p}/validacao/{x}' for x in ['390x844-0-dobra.png'] if os.path.exists(os.path.join(pasta, 'validacao', x))), None)
        selo = '<span class="sem">sem validação</span>' if a is None else (f'<span class="ok">0 achados</span>' if a[0] == 0 else f'<span class="aviso">{a[0]} achados{f", {a[1]} graves" if a[1] else ""}</span>')
        fotos = ''.join(f'<img src="{f}/{x}" loading="lazy" alt="">' for x in [foto_pc, foto_cel] if x)
        rel = f' · <a href="{f}/{p}/validacao/relatorio.html">relatório</a>' if a is not None else ''
        cartoes.append(f'<article><a class="ir" href="{f}/{p}/">{fotos or "<div class=vazio></div>"}</a><div><b>{html.escape(p)}</b>{selo}<small><a href="{f}/{p}/">abrir</a>{rel}</small></div></article>')
    notas = f' · <a href="{f}/NOTAS.md">notas</a>' if os.path.exists(os.path.join(base, 'NOTAS.md')) else ''
    blocos.append(f'<section><h2>{nome} <small>{len(paginas)} páginas{notas}</small></h2><div class="g">{"".join(cartoes)}</div></section>')
pagina = f'''<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aportou, todas as páginas</title>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500&family=JetBrains+Mono&family=Newsreader:opsz,wght@6..72,300&display=swap" rel="stylesheet">
<style>
body{{margin:0;background:#f7f5f1;color:#0e0d0b;font:15px/1.45 Figtree,system-ui}} main{{max-width:1320px;margin:0 auto;padding:56px 24px 80px}}
h1{{font:300 clamp(40px,5vw,72px)/1 Newsreader,serif;letter-spacing:-.02em;margin:0}} .dek{{color:#63615c;margin:14px 0 40px;max-width:60ch}}
h2{{font:300 30px/1.1 Newsreader,serif;margin:56px 0 18px;padding-top:18px;border-top:1px solid rgba(14,13,11,.1)}} h2 small{{font:400 13px Figtree;color:#63615c;margin-left:10px}}
.g{{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px}} article{{background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 0 0 1px rgba(14,13,11,.06);transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s}}
article:hover{{transform:translateY(-3px);box-shadow:0 0 0 1px rgba(14,13,11,.08),0 24px 40px -24px rgba(14,13,11,.35)}}
.ir{{display:grid;grid-template-columns:3fr 1fr;gap:4px;background:#efece6;padding:4px}} .ir img{{width:100%;aspect-ratio:auto;border-radius:6px;display:block}} .vazio{{height:160px}}
article>div{{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 14px}} b{{font-weight:500}} small{{width:100%;color:#63615c}} a{{color:inherit}}
.ok,.aviso,.sem{{font:11px 'JetBrains Mono',monospace;letter-spacing:.06em;text-transform:uppercase;padding:2px 7px;border-radius:5px}} .ok{{background:#e3ecfe;color:#1d4ed8}} .aviso{{background:#fde9dc;color:#9a3412}} .sem{{background:#efece6;color:#63615c}}
.falta{{color:#63615c}}
</style><main><h1>Aportou, todas as páginas</h1><p class="dek">Protótipos da identidade nova, página por página. {total} páginas, {validadas} validadas, {zero} com zero achados no validador. Nada disso está no site.</p>{"".join(blocos)}</main></html>'''
open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(pagina)
print(total, 'páginas,', validadas, 'validadas,', zero, 'com zero achados')
