import html as H

CSS = '''
/* a abertura: a palavra como janela. O líquido, enorme em papel, é a própria janela: por dentro dos algarismos
   o dinheiro sobe mês a mês, em azul, e o fio branco é o que saiu do bolso. Trocar o percentual enche mais ou menos */
.cd-palco { display: grid; place-items: center; text-align: center; }
.cd-texto { width: min(94%, 1100px); padding: 84px 0 28px; }
.ad .cd-h1 { margin-inline: auto; max-width: 30ch; font-size: clamp(18px, min(2.1vw, 3.2vh), 32px); line-height: 1.15; letter-spacing: -0.01em; font-weight: 400; color: var(--cinza); text-wrap: balance; }
.ad .cd-numero { display: flex; justify-content: center; align-items: flex-start; gap: .06em; margin-top: 0; font-size: clamp(96px, min(19vw, 31vh), 330px); line-height: .9; letter-spacing: -0.05em; white-space: nowrap; }
.cd-numero small { margin-top: .32em; font-size: .2em; letter-spacing: -0.01em; color: var(--cinza); }
.ad .cd-janela { color: var(--tinta); background-color: var(--tinta); background-size: 100% 100%; background-repeat: no-repeat; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; padding: .14em .03em .06em; margin: 0 -.03em -.06em; }
.ad .cd-linha { display: flex; flex-wrap: wrap; justify-content: center; margin-top: clamp(8px, 1.8vh, 24px); font-size: clamp(14px, min(1.3vw, 2.1vh), 19px); color: var(--cinza); }
.cd-linha b { font-weight: 500; color: var(--tinta); }
.ad .cd-linha span + span::before { content: '·'; margin: 0 12px; color: var(--claro); }
.cd-escolha { justify-content: center; margin-top: clamp(16px, 3.6vh, 40px); }
.ad .cd-leg { margin: clamp(12px, 2vh, 22px) auto 0; max-width: 60ch; line-height: 1.5; }
@media (min-width: 861px) and (max-height: 700px) { .ad .cd-numero { font-size: clamp(96px, min(19vw, 28vh), 330px); } }
@media (max-width: 860px) {
  .cd-palco { align-items: start; }
  .cd-texto { width: 100%; padding: clamp(110px, 17vh, 180px) 12px 20px; }
  .ad .cd-h1 { font-size: 17px; }
  .ad .cd-numero { margin-top: 0; font-size: clamp(64px, 25vw, 150px); }
  .ad .cd-linha { flex-direction: column; align-items: center; gap: 2px; font-size: 14px; }
  .ad .cd-linha span + span::before { content: none; }
  .cd-escolha { flex-direction: column; gap: 10px; margin-top: 26px; }
  .cd-escolha .ab-troca { width: 100%; }
  .ad .cd-leg { font-size: 10px; }
}
@media (max-width: 860px) and (max-height: 520px) { .cd-texto { padding-top: 72px; } .ad .cd-numero { margin-top: 0; font-size: clamp(56px, 22vh, 100px); } .ad .cd-linha { flex-direction: row; gap: 0 14px; } .cd-escolha { flex-direction: row; flex-wrap: wrap; margin-top: 12px; } .cd-escolha .ab-troca { width: auto; } }
'''

TOPO = '''<section class="ad-pt" id="topo">
  <div class="ab-palco ab-palco--papel cd-palco">
    <div class="cd-texto">
      {trilha}
      <h1 class="ad-serifa cd-h1">{h1}</h1>
      <p class="ad-serifa cd-numero" aria-live="polite"><small>R$</small><span id="pt-valor" class="cd-janela">25.790</span></p>
      <p class="cd-linha"><span id="pt-l1">Líquido, em 2 anos</span><span id="pt-l2"><b>R$ 22.000,00</b> investidos</span><span id="pt-l3"><b>+R$ 3.789,55</b> de rendimento líquido</span></p>
      <div class="ab-escolha cd-escolha">
        <p class="ab-pergunta" id="pt-perg">R$ 10 mil e R$ 500 por mês a</p>
        <div class="ab-troca" role="group" aria-label="O percentual do CDI"><button type="button" data-g="pct" data-v="90" aria-pressed="false">90%</button><button type="button" data-g="pct" data-v="100" aria-pressed="true">100%</button><button type="button" data-g="pct" data-v="110" aria-pressed="false">110%</button><button type="button" data-g="pct" data-v="120" aria-pressed="false">120%</button></div>
        <p class="ab-pergunta">do CDI</p>
      </div>
      <p class="ad-mono ab-legenda cd-leg" id="cd-leg">Dentro do número, o azul é o líquido subindo mês a mês; o fio branco, o que você investiu</p>
    </div>
  </div>

  <div class="ad-pt-base">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <section id="cdi" class="ad-pt-cartao" aria-labelledby="cdi-t">
      <h2 class="ad-serifa ad-pt-cartao-t" id="cdi-t">{calc_h2}</h2>
      <p class="ad-pt-cartao-d">{apoio}</p>
      <h3 class="ad-serifa ad-pt-sub" id="q-t">A conta de 100% do CDI</h3>
      <dl class="ad-cn" style="--cols: 4">
        <div><dt>Total investido</dt><dd id="c-inv">R$ 22.000,00</dd><small id="c-taxa">13,65% ao ano, 1,071% ao mês</small></div>
        <div><dt>Valor bruto</dt><dd id="c-bruto">R$ 26.518,60</dd></div>
        <div><dt id="c-ir-t">IR</dt><dd id="c-ir">− R$ 729,05</dd><small id="c-iof"></small></div>
        <div><dt>Valor líquido</dt><dd class="ad-cn-forte" id="c-liq">R$ 25.789,55</dd><small id="c-rend">Rendimento líquido: R$ 3.789,55</small></div>
      </dl>
      <p class="ad-pt-explica" id="c-equi"></p>
      <details class="ad-pt-meus" id="meus"><summary>Usar os meus números</summary>
        <div class="ad-campos" style="--cols: 3">
          <label><span class="ad-campo-r">Valor inicial (R$)</span><input type="text" id="f-inicial" inputmode="decimal" autocomplete="off" value="10.000"></label>
          <label><span class="ad-campo-r">Aporte mensal (R$)</span><input type="text" id="f-mensal" inputmode="decimal" autocomplete="off" value="500"><span class="ad-campo-dica">Entra no fim de cada mês. Deixe 0 para só o valor inicial.</span></label>
          <div class="ad-campo"><label><span class="ad-campo-r">Prazo</span><input type="text" id="f-prazo" inputmode="decimal" autocomplete="off" value="2"></label><div class="ad-seg" role="group" aria-label="Unidade do prazo"><button type="button" data-u="meses" aria-pressed="false">Meses</button><button type="button" data-u="anos" aria-pressed="true">Anos</button></div><span class="ad-campo-dica" id="f-meses">24 meses.</span></div>
          <label><span class="ad-campo-r">Percentual do CDI</span><input type="text" id="f-pct" inputmode="decimal" autocomplete="off" value="100"><span class="ad-campo-dica">100 é o CDI inteiro. 110 é 110% do CDI.</span></label>
          <div class="ad-campo"><span class="ad-campo-r">Título</span><div class="ad-seg" role="group" aria-label="Título"><button type="button" data-t="cdb" aria-pressed="true">CDB</button><button type="button" data-t="lci" aria-pressed="false">LCI ou LCA</button></div><span class="ad-campo-dica" id="f-t-d">Com IR pela tabela regressiva, aporte por aporte.</span></div>
          <label><span class="ad-campo-r">CDI (% ao ano)</span><input type="text" id="f-cdi" inputmode="decimal" autocomplete="off" value="13,65"><span class="ad-campo-dica">13,65% ao ano, série 4389 do SGS do Banco Central, dado de 10/12/2026. O CDI muda; a conta supõe que ele fica igual no prazo todo.</span></label>
        </div>
      </details>
      <h3 class="ad-serifa ad-pt-sub">Quanto você teria se resgatasse antes</h3>
      <p class="ad-nota" id="ev-d">O resgate em cada mês, com o IR de cada aplicação pela idade dela naquele dia.</p>
      <div class="ad-tab" id="ev-tab"><table><thead><tr><th>Resgate em</th><th class="num so-largo">Investido</th><th class="num so-largo">Bruto</th><th class="num" id="ev-c4">Imposto</th><th class="num">Líquido</th></tr></thead><tbody id="ev-l"></tbody></table></div>
      <button type="button" class="ad-ver" data-lista="ev-tab" data-mais="Ver todos os meses" data-menos="Ver menos" hidden>Ver todos os meses</button>
      <div class="ad-pt-pe"><p>Prazo em dias corridos sobre 365; o % do CDI sobre o CDI por dia útil, base 252. Cada aporte tem o próprio prazo e a própria alíquota de IR. Simulação com o CDI informado, não promessa de rendimento nem recomendação.</p></div>
    </section>
  </div>
</section>
'''


def gerar(d, G):
    B = d['blocos']
    topo = TOPO.format(trilha=G['trilha'](d), h1=d['h1'], calc_h2=H.escape(d['calc']['h2']), apoio=H.escape(d['apoio']))
    caps = [
        ('cap-entender', 'Entender', 'Quanto rende, o % do CDI em taxa e o IR de cada aporte', False,
         G['visivel'](B[0], mais=False) + '<div class="ad-respiro"></div>' + G['sanfona'](B[1], True) + ''.join(G['sanfona'](b) for b in B[2:4])),
        ('cap-duvidas', 'Tirar dúvidas', f'As {len(B[4]["itens"])} perguntas mais feitas', True, G['faq'](B[4], 8)),
        (None, None, None, None, G['banda'](B[5]['h2'], 'Com uma conta na Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade: CDB, LCI, Tesouro e ações num lugar só.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=cdi', ('Ver mais calculadoras', '/calculadoras'), rotulo='A sua carteira')),
        ('cap-alem', 'Ir além', 'Outras calculadoras de renda fixa e o Tesouro', False, G['visivel'](B[6], mais=False) + G['fonte'](B[7])),
    ]
    corpo = topo + G['biblioteca'](caps) + '</main>\n' + G['fecho']('Durma sabendo como a sua carteira está', 'Junte os seus bancos e veja todos os seus investimentos num lugar só. A Aportou avisa quando algo muda.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=cdi', ('Ver mais calculadoras', '/calculadoras'), h2=False)
    js = G['ler']('rendafixa.js') + '\n' + open(__file__.replace('.py', '.js'), encoding='utf-8').read()
    G['montar']('cdi', d, CSS, corpo, js, [('Calculadora', '#cdi'), ('Como rende', '#cap-entender'), ('Perguntas', '#cap-duvidas')])
