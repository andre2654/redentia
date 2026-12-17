import html as H

CSS = '''

/* a abertura: a noite em faixas. Cada faixa é um ano do saldo; embaixo, o que saiu do bolso; em cima, os juros,
   na cor da bandeira-rio. A bola de neve aparece sozinha: as faixas do fim são quase só juros */
.ad .jc-palco .ad-pt-texto { top: clamp(78px, 11vh, 132px); }
.jc-faixas { position: absolute; left: clamp(16px, 4vw, 64px); right: clamp(16px, 4vw, 64px); top: 52%; bottom: clamp(116px, 15vh, 140px); margin: 0; }
.ad .jc-leg { position: absolute; left: 0; top: -26px; display: flex; gap: 18px; }
.jc-leg span { display: inline-flex; align-items: center; gap: 7px; }
.jc-leg i { width: 10px; height: 10px; border-radius: 2px; }
.jc-leg-j { background: linear-gradient(0deg, #4a82f8, #ffd2a8); }
.jc-leg-b { background: rgba(255,255,255,.3); }
.jc-barras { position: absolute; inset: 0; display: flex; align-items: flex-end; gap: clamp(2px, .5vw, 8px); }
.jc-barra { position: relative; flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; transition: opacity .3s; }
.jc-barra i { display: block; width: 100%; transform-origin: bottom; transition: height .8s cubic-bezier(.2,.8,.2,1); }
.jc-barra .jc-j { border-radius: 3px 3px 0 0; background: linear-gradient(0deg, #3b6ff0, #8fb0fb 55%, #ffd2a8); box-shadow: 0 0 24px -6px rgba(120,160,255,.6); }
.jc-barra .jc-b { background: rgba(255,255,255,.26); }
.jc-barra .jc-b:first-child { border-radius: 3px 3px 0 0; }
.jc-barras.jc-entra .jc-barra { animation: jc-sobe .9s cubic-bezier(.2,.8,.2,1) both; animation-delay: calc(var(--k) * 28ms); }
@keyframes jc-sobe { from { transform: scaleY(0); } }
.jc-barra { transform-origin: bottom; }
/* um pulso de luz passa pelas faixas, da primeira à última, como na bandeira */
.jc-barra .jc-j { animation: jc-brilho 7s ease-in-out infinite; animation-delay: calc(var(--k) * 70ms); }
@keyframes jc-brilho { 0%, 8%, 100% { filter: none; } 4% { filter: brightness(1.28) saturate(1.1); } }
.ad .jc-eixo { position: absolute; left: 0; right: 0; top: calc(100% + 8px); display: flex; justify-content: space-between; color: rgba(255,255,255,.62); }
.ad .jc-dica { position: absolute; top: 0; padding: 6px 9px; border-radius: 6px; white-space: nowrap; background: #fff; color: var(--tinta); text-transform: none; letter-spacing: 0; font-family: Figtree, system-ui, sans-serif; font-size: 13px; transform: translate(-50%, calc(-100% - 10px)); opacity: 0; pointer-events: none; transition: opacity .2s; }
.jc-dica b { font-weight: 500; }
@media (hover: hover) and (pointer: fine) {
  .jc-barras:hover .jc-barra:not(:hover) { opacity: .42; }
  .jc-barra { cursor: crosshair; }
}
@media (min-width: 861px) and (max-height: 700px) { .jc-faixas { top: 54%; bottom: 112px; } .ad .jc-eixo span:nth-child(2) { visibility: hidden; } .ad .jc-leg-cada { display: none; } }
@media (max-width: 860px) {
  .ad .jc-palco { display: flex; flex-direction: column; gap: 14px; padding: 88px 12px 14px; }
  .ad .jc-palco .ad-pt-texto { position: relative; left: auto; top: auto; transform: none; width: 100%; }
  .ad .jc-faixas { position: relative; inset: auto; flex: 1; min-height: 170px; margin: 34px 4px 26px; }
  .ad .jc-leg-cada { display: none; }
  .jc-palco .ad-pt-vidro { position: relative; left: auto; bottom: auto; transform: none; }
}
@media (max-width: 860px) and (max-height: 520px) { .ad .jc-faixas { order: 3; min-height: 130px; } .jc-palco .ad-pt-vidro { order: 2; } }
.ad-pt-vidro .ad-pt-pergunta + .ad-pt-troca { margin-left: -2px; }
.jc-vidro-e { font-size: clamp(20px, 1.9vw, 28px); }
@media (max-width: 860px) { .jc-vidro-e { display: none; } }
'''

TOPO = '''<section class="ad-pt" id="topo">
  <div class="ab-palco ab-palco--noite jc-palco"><span class="ad-grao"></span>
    <div class="ad-pt-texto">
      {trilha}
      <h1 class="ad-pt-h1 ad-serifa">{h1}</h1>
      <p class="ad-pt-numero ad-serifa" aria-live="polite"><small>R$</small><span id="pt-valor">412.335</span></p>
      <p class="ad-pt-hoje"><span id="pt-prazo">Daqui a 20 anos</span><span>Você investe <b id="pt-investe">R$ 121.000</b></span><span><b id="pt-juros">R$ 291.335</b> só de juros</span></p>
    </div>
    <figure class="jc-faixas" id="jc-faixas" role="img" aria-label="O saldo ano a ano">
      <figcaption class="ad-mono ab-legenda jc-leg"><span><i class="jc-leg-j"></i>Juros</span><span><i class="jc-leg-b"></i>Do seu bolso</span><span class="jc-leg-cada" id="jc-cada">Cada faixa é um ano</span></figcaption>
      <div class="jc-barras" id="jc-barras"></div>
      <div class="jc-eixo ad-mono" id="jc-eixo" aria-hidden="true"></div>
      <p class="jc-dica ad-mono" id="jc-dica" aria-hidden="true"></p>
    </figure>
    <div class="ad-pt-vidro">
      <p class="ad-pt-pergunta ad-serifa">Guardando</p>
      <div class="ad-pt-troca" role="group" aria-label="Quanto guardar por mês"><button type="button" data-g="mensal" data-v="200" aria-pressed="false">R$ 200</button><button type="button" data-g="mensal" data-v="500" aria-pressed="true">R$ 500</button><button type="button" data-g="mensal" data-v="1000" aria-pressed="false">R$ 1.000</button></div>
      <p class="ad-pt-pergunta ad-serifa">por mês, por</p>
      <div class="ad-pt-troca" role="group" aria-label="Por quanto tempo"><button type="button" data-g="prazo" data-v="10" aria-pressed="false">10 anos</button><button type="button" data-g="prazo" data-v="20" aria-pressed="true">20 anos</button><button type="button" data-g="prazo" data-v="30" aria-pressed="false">30 anos</button></div>
    </div>
  </div>

  <div class="ad-pt-base">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <section id="juros" class="ad-pt-cartao" aria-labelledby="jc-t">
      <h2 class="ad-serifa ad-pt-cartao-t" id="jc-t">{calc_h2}</h2>
      <p class="ad-pt-cartao-d">{apoio}</p>
      <dl class="ad-cn" style="--cols: 4">
        <div><dt>Valor final</dt><dd class="ad-cn-forte" id="c-total">R$ 412.335</dd></div>
        <div><dt>Total investido</dt><dd id="c-investido">R$ 121.000</dd></div>
        <div><dt>Total em juros</dt><dd id="c-juros">R$ 291.335</dd></div>
        <div><dt>Valor final em dinheiro de hoje</dt><dd id="c-hoje">R$ 228.300</dd></div>
      </dl>
      <div class="ad-reparte" aria-hidden="true"><i id="r-bolso" style="width: 29%"></i><i id="r-juros" style="width: 71%"></i></div>
      <p class="ad-reparte-leg"><span id="r-bolso-t">Do seu bolso, 29%</span><span id="r-juros-t">Juros, 71%</span></p>
      <p class="ad-pt-explica" id="c-nota">Juros compostos todo mês; o aporte entra no fim de cada mês. 11% ao ano equivale a 0,87% ao mês.</p>
      <details class="ad-pt-meus" id="meus"><summary>Usar os meus números</summary>
        <div class="ad-campos" style="--cols: 3">
          <label><span class="ad-campo-r">Valor inicial (R$)</span><input type="text" id="f-inicial" inputmode="decimal" autocomplete="off" value="1.000"></label>
          <label><span class="ad-campo-r">Aporte mensal (R$)</span><input type="text" id="f-mensal" inputmode="decimal" autocomplete="off" value="500"></label>
          <label><span class="ad-campo-r">Inflação (% ao ano)</span><input type="text" id="f-inflacao" inputmode="decimal" autocomplete="off" value="3"><span class="ad-campo-dica">Padrão: 3% ao ano, a meta do Conselho Monetário Nacional.</span></label>
          <div class="ad-campo"><label><span class="ad-campo-r">Taxa (%)</span><input type="text" id="f-taxa" inputmode="decimal" autocomplete="off" value="11"></label><div class="ad-seg" role="group" aria-label="A taxa é"><button type="button" data-ut="ano" aria-pressed="true">Ao ano</button><button type="button" data-ut="mes" aria-pressed="false">Ao mês</button></div><span class="ad-campo-dica" id="f-taxa-eq">11% ao ano equivale a 0,87% ao mês.</span></div>
          <div class="ad-campo"><label><span class="ad-campo-r">Prazo</span><input type="text" id="f-prazo" inputmode="numeric" autocomplete="off" value="20"></label><div class="ad-seg" role="group" aria-label="O prazo é"><button type="button" data-up="anos" aria-pressed="true">Em anos</button><button type="button" data-up="meses" aria-pressed="false">Em meses</button></div><span class="ad-campo-dica">Até 40 anos. Até 24 meses, a tabela mostra mês a mês.</span></div>
          <div class="ad-campo"><span class="ad-campo-r">Corrigir o aporte pela inflação</span><label class="ad-liga"><input type="checkbox" id="f-corrige"> <span>Uma vez por ano</span></label><span class="ad-campo-dica">O aporte sobe pela inflação do 13º mês em diante.</span></div>
        </div>
      </details>
      <details class="ad-san-tab" open><summary><h2 class="ad-serifa">{tab_h2}</h2></summary>
        <p class="ad-nota" id="tab-d"></p>
        <div class="ad-tab" id="jc-tab"><table><thead><tr><th id="tab-c1">Ano</th><th class="num so-largo">Total investido</th><th class="num">Juros acumulados</th><th class="num">Saldo</th><th class="num">Em dinheiro de hoje</th></tr></thead><tbody id="tab-l"></tbody></table></div>
        <button type="button" class="ad-ver" data-lista="jc-tab" data-mais="Ver os 20 períodos" data-menos="Ver menos" hidden>Ver os 20 períodos</button>
      </details>
      <div class="ad-pt-pe"><p>A taxa é a que você informa: é uma simulação, não recomendação nem promessa de retorno.</p><button type="button" id="c-link">Copiar o link desta conta</button></div>
    </section>
  </div>
</section>
'''

VIVA = '''<figure class="ad-viva" aria-live="polite">
  <figcaption><span class="ad-mono">A fórmula com a conta de cima</span><span>M = C × (1 + i)ⁿ + P × [((1 + i)ⁿ − 1) / i]</span></figcaption>
  <div class="ad-viva-linha"><span>C, o valor inicial</span><b id="v-c">R$ 1.000</b></div>
  <div class="ad-viva-linha"><span>P, o aporte mensal</span><b id="v-p">R$ 500</b></div>
  <div class="ad-viva-linha"><span>i, a taxa do mês</span><b id="v-i">0,87%</b></div>
  <div class="ad-viva-linha"><span>n, os meses</span><b id="v-n">240</b></div>
  <div class="ad-viva-linha"><span>C × (1 + i)ⁿ</span><b id="v-a">R$ 8.062</b></div>
  <div class="ad-viva-linha"><span>P × [((1 + i)ⁿ − 1) / i]</span><b id="v-b">R$ 404.273</b></div>
  <div class="ad-viva-linha ad-viva-linha--total"><span>M, o montante</span><b id="v-m">R$ 412.335</b></div>
  <p class="ad-mono ad-viva-pe" id="v-pe">Com os números da conta de cima</p>
</figure>'''


def gerar(d, G):
    B = d['blocos']
    por = {b.get('h2') or b.get('tipo'): b for b in B}
    topo = TOPO.format(trilha=G['trilha'](d), h1=d['h1'], calc_h2=H.escape(d['calc']['h2']), apoio=H.escape(d['apoio']), tab_h2=H.escape(B[0]['h2']))
    caps = [
        ('cap-entender', 'Entender', 'A fórmula, o aporte, a taxa ao mês e a regra do 72', False,
         G['sanfona'](B[1], True) + VIVA + ''.join(G['sanfona'](b) for b in B[2:7])),
        (None, None, None, None, G['banda'](B[7]['h2'], 'Com uma conta na Aportou, você guarda as suas contas, conecta a carteira e vê tudo com os seus números de verdade, testado em 2.000 cenários.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=juros', ('Ver mais calculadoras', '/calculadoras'))),
        ('cap-cenarios', 'Por cenário', 'As contas prontas mais buscadas, já preenchidas', True, G['visivel'](B[8], mais=False)),
        ('cap-duvidas', 'Tirar dúvidas', f'As {len(B[9]["itens"])} perguntas mais feitas', False, G['faq'](B[9], 8)),
        ('cap-alem', 'Ir além', 'Outras calculadoras e de onde vem a conta', True, G['visivel'](B[10], mais=False) + G['veja'](B[11]) + G['fonte'](B[13])),
    ]
    corpo = topo + G['biblioteca'](caps) + '</main>\n' + G['fecho'](B[12]['h2'], H.escape(B[12]['texto']), 'Criar conta', '/assinar?quiz=1&amp;de=juros', ('Ver mais guias', '/guias'))
    js = open(__file__.replace('.py', '.js'), encoding='utf-8').read()
    G['montar']('juros-compostos', d, CSS, corpo, js, [('Calculadora', '#juros'), ('Como calcular', '#cap-entender'), ('Perguntas', '#cap-duvidas')])
