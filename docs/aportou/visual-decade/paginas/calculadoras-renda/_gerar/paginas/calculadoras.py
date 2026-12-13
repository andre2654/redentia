import html as H, json, os, re

CSS = '''
/* a abertura: a matriz. As doze calculadoras são doze ladrilhos em papel; a pergunta da pílula acende as que
   respondem a ela e o botão leva à primeira. O mouse acende um ladrilho de cada vez */
.cx-palco { display: grid; grid-template-columns: minmax(0, 40%) minmax(0, 1fr); align-items: center; gap: clamp(24px, 4vw, 64px); padding: 96px clamp(24px, 4.4vw, 72px) 40px; }
.ad .cx-h1 { max-width: 12ch; font-size: clamp(44px, min(5.6vw, 9.4vh), 96px); line-height: .98; color: var(--tinta); text-wrap: balance; }
.ad .cx-sub { margin-top: clamp(12px, 2.2vh, 24px); max-width: 42ch; font-size: clamp(15px, min(1.2vw, 2vh), 18px); line-height: 1.5; color: var(--cinza); }
.cx-escolha { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; margin-top: clamp(18px, 3.4vh, 36px); }
.ad .cx-conta { display: flex; flex-direction: column; gap: 4px; margin-top: 14px; font-size: 15px; color: var(--cinza); }
.cx-conta b { font-weight: 500; color: var(--tinta); }
.ad .cx-conta .ad-mono { color: var(--cinza); }
.ad .cx-ir { margin-top: clamp(14px, 2.6vh, 26px); height: 44px; padding: 0 20px; font-size: 15px; }
.cx-matriz { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(6px, .7vw, 10px); }
.ad .cx-lad { position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 10px; min-height: clamp(96px, 15vh, 150px); padding: 14px 14px 12px; border-radius: 10px; background: rgba(14,13,11,.045); transition: background-color .35s, box-shadow .35s, opacity .35s, transform .35s cubic-bezier(.2,.8,.2,1); }
.cx-lad .ad-mono { color: var(--cinza); }
.cx-lad b { display: block; margin-top: 6px; font-family: var(--serifa); font-weight: 300; font-size: clamp(17px, 1.45vw, 22px); line-height: 1.1; letter-spacing: -0.015em; }
.cx-lad .ad-serrinha { width: 100%; height: 26px; opacity: .55; }
.cx-matriz[data-q] .cx-lad { opacity: .5; }
.cx-matriz[data-q] .cx-lad[data-aceso] { opacity: 1; background: #fff; box-shadow: 0 0 0 1px rgba(14,13,11,.05), 0 24px 40px -26px rgba(14,13,11,.45); }
.cx-lad[data-aceso] .ad-serrinha { opacity: 1; }
.cx-lad[data-aceso] .ad-serrinha path:nth-child(2) { stroke: var(--azul); }
.cx-lad[data-primeiro]::after { content: ''; position: absolute; left: 14px; right: 14px; top: 0; height: 2px; border-radius: 2px; background: linear-gradient(90deg, #4a82f8, #ffd2a8); }
@media (hover: hover) and (pointer: fine) {
  .cx-matriz:hover .cx-lad { opacity: .45; }
  .ad .cx-matriz .cx-lad:hover { opacity: 1; background: #fff; transform: translateY(-2px); box-shadow: 0 0 0 1px rgba(14,13,11,.05), 0 24px 40px -22px rgba(37,99,235,.45); }
  .cx-lad:hover b { color: var(--azul); }
  .cx-lad:hover .ad-serrinha { opacity: 1; }
}
@media (min-width: 861px) and (max-height: 700px) { .ad .cx-lad { min-height: 92px; } .cx-lad .ad-serrinha { height: 18px; } .ad .cx-sub { display: none; } }
@media (max-width: 1100px) { .cx-palco { grid-template-columns: minmax(0, 1fr); align-content: center; } .cx-matriz { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 860px) {
  .cx-palco { display: flex; flex-direction: column; align-items: stretch; padding: 92px 12px 16px; gap: 26px; }
  .ad .cx-h1 { font-size: clamp(40px, 12vw, 64px); }
  .cx-escolha { flex-direction: column; align-items: stretch; }
  .cx-escolha .ab-troca button { padding: 0 6px; }
  .cx-matriz { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .ad .cx-lad { min-height: 64px; padding: 10px; }
  .cx-lad .ad-mono, .cx-lad .ad-serrinha { display: none; }
  .cx-lad b { margin: 0; font-size: 15px; }
}
@media (max-width: 860px) and (max-height: 520px) { .cx-palco { padding-top: 72px; } .cx-escolha { flex-direction: row; } .cx-matriz { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
/* a lista das doze: cada linha é a calculadora, com a curva dela */
.cx-cartao-t { font-size: clamp(22px, 2.2vw, 30px); }
.ad .cx-lista { margin-top: 18px; }
.ad .cx-lista li a { grid-template-columns: minmax(0, 1fr) 132px auto; gap: 22px; padding: 18px 0; }
.ad .cx-lista .ad-mono { display: block; color: var(--cinza); }
.ad .cx-lista h2 { margin-top: 6px; font-family: var(--serifa); font-weight: 300; font-size: clamp(22px, 2vw, 28px); line-height: 1.1; letter-spacing: -0.015em; transition: color .3s; }
.ad .cx-lista p { margin-top: 6px; max-width: 60ch; font-size: 14px; line-height: 1.5; color: var(--cinza); }
@media (hover: hover) and (pointer: fine) { .ad .cx-lista li a:hover h2 { color: var(--azul); } }
.ad .cx-blocos > div { padding: 18px 0; border-top: 1px solid var(--fio); }
.ad .cx-blocos > div:last-child { border-bottom: 1px solid var(--fio); }
.ad .cx-blocos h3 { font-size: 18px; font-weight: 500; line-height: 1.3; }
.ad .cx-blocos p { margin-top: 6px; max-width: 64ch; font-size: 15px; line-height: 1.6; color: #45433f; }
.ad .cx-blocos ul { list-style: none; margin-top: 10px; }
.ad .cx-blocos li { position: relative; padding: 6px 0 6px 18px; font-size: 15px; line-height: 1.5; color: #45433f; }
.ad .cx-blocos li::before { content: ''; position: absolute; left: 2px; top: 15px; width: 6px; height: 1px; background: var(--claro); }
.ad .cx-blocos .ad-mono { display: block; margin-top: 10px; color: var(--cinza); }
@media (max-width: 860px) {
  .ad .cx-lista li a { grid-template-columns: minmax(0, 1fr) auto; }
  .ad .cx-lista .ad-serrinha { display: none; }
}
'''

TOPO = '''<section class="ad-pt" id="topo">
  <div class="ab-palco ab-palco--papel cx-palco">
    <div class="cx-texto">
      <nav class="ad-so-leitor" aria-label="Trilha"><ol><li>Home</li><li aria-current="page">Calculadoras</li></ol></nav>
      <h1 class="ad-serifa cx-h1">{h1}</h1>
      <p class="cx-sub">{sub}</p>
      <div class="cx-escolha">
        <p class="ab-pergunta">Quero saber</p>
        <div class="ab-troca" role="group" aria-label="A pergunta"><button type="button" data-g="q" data-v="rende" aria-pressed="true">quanto rende</button><button type="button" data-g="q" data-v="guardar" aria-pressed="false">quanto guardar</button><button type="button" data-g="q" data-v="pagar" aria-pressed="false">até quanto pagar</button></div>
      </div>
      <p class="cx-conta" aria-live="polite"><span class="ad-mono" id="pt-ilus">Exemplo</span><span id="cx-conta">R$ 500 por mês viram <b>R$ 412.335</b> em 20 anos</span></p>
      <a class="ad-bt ad-bt--tinta cx-ir" id="cx-ir" href="/calculadora/juros-compostos">Abrir a conta <span aria-hidden="true">→</span></a>
    </div>
    <nav class="cx-matriz" id="cx-matriz" aria-label="As doze calculadoras">{ladrilhos}</nav>
  </div>

  <div class="ad-pt-base">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <section id="calculadoras" class="ad-pt-cartao" aria-label="As calculadoras">
      <p class="ad-serifa cx-cartao-t">Doze calculadoras, uma pergunta cada</p>
      <ul class="ad-fios cx-lista">{cartoes}</ul>
    </section>
  </div>
</section>
'''


def gerar(d, G):
    c = json.load(open(os.path.join(os.path.dirname(os.path.dirname(__file__)), 'fonte', 'calculadoras-cartoes.json'), encoding='utf-8'))
    h1 = re.sub(r'<br[^>]*>', '<br>', d['h1'])
    cartoes = ''.join(f'<li><a href="{x["href"]}" data-curva="{x["href"].split("/")[-1]}"><div><span class="ad-mono">{H.escape(x["olho"])}</span><h2>{H.escape(x["h2"])}</h2><p>{H.escape(x["texto"])}</p></div><i class="ad-seta" aria-hidden="true">→</i></a></li>' for x in c['cards'])
    ladrilhos = ''.join(f'<a class="cx-lad" href="{x["href"]}" data-curva="{x["href"].split("/")[-1]}"><span><span class="ad-mono">{H.escape(x["olho"])}</span><b>{H.escape(x["h2"])}</b></span></a>' for x in c['cards'])
    topo = TOPO.format(h1=h1, sub=H.escape(d['apoio']), cartoes=cartoes, ladrilhos=ladrilhos)
    b1, b2, b3, cta = c['bandas']

    def blocos(b):
        s = '<div class="cx-blocos">'
        for x in b['itens']:
            s += f'<div><h3>{H.escape(x["h3"])}</h3>'
            if x['p']: s += f'<p>{H.escape(x["p"])}</p>'
            if x['li']: s += (f'<span class="ad-mono">{H.escape(x["olho"])}</span>' if x['olho'] else '') + '<ul>' + ''.join(f'<li>{H.escape(l)}</li>' for l in x['li']) + '</ul>'
            s += '</div>'
        return s + '</div>'
    dek = lambda b: f'<p class="ad-dek">{H.escape(b["dek"])}</p>' if b['dek'] else ''
    veja = next(b for b in d['blocos'] if b['tipo'] == 'veja')
    caps = [
        ('cap-porque', b1['olho'], 'Dados reais, gráficos vivos e privacidade', False, f'<h2 class="ad-serifa ad-h2">{H.escape(b1["h2"])}</h2>' + dek(b1) + '<div style="height: 24px"></div>' + blocos(b1)),
        ('cap-guia', b2['olho'], 'Qual calculadora para qual pergunta', True, f'<h2 class="ad-serifa ad-h2">{H.escape(b2["h2"])}</h2>' + dek(b2) + '<div style="height: 24px"></div>' + blocos(b2)),
        ('cap-praticas', b3['olho'], 'Taxas, inflação e revisão', False, f'<h2 class="ad-serifa ad-h2">{H.escape(b3["h2"])}</h2>' + dek(b3) + '<div style="height: 24px"></div>' + blocos(b3) + G['veja'](veja)),
    ]
    corpo = topo + G['biblioteca'](caps) + '</main>\n' + G['fecho'](cta['h2'], H.escape(cta['cta']), 'Criar conta', '/assinar?quiz=1&amp;de=calculadoras', (cta['links'][0]['t'], cta['links'][0]['href']))
    js = open(__file__.replace('.py', '.js'), encoding='utf-8').read()
    G['montar']('calculadoras', d, CSS, corpo, js, [('Calculadoras', '#calculadoras'), ('Qual usar', '#cap-guia'), ('Boas práticas', '#cap-praticas')])
