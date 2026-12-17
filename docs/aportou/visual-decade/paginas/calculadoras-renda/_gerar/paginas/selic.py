import html as H

CSS = '''
/* a abertura: gotas de luz. Cada mês do Tesouro Selic é uma gota que cai até o líquido daquele mês, do tamanho
   do que rendeu; a poupança com o mesmo dinheiro é um fio pontilhado. O texto à esquerda, as gotas à direita */
.sl-palco { background: radial-gradient(70% 90% at 78% 60%, #2148c4 0%, #10267a 32%, #091235 62%, #04060f 95%); color: #fff; display: grid; grid-template-columns: minmax(0, 46%) minmax(0, 1fr); align-items: center; }
.sl-texto { position: relative; z-index: 1; grid-column: 1; grid-row: 1; padding: 96px 0 40px clamp(24px, 5vw, 80px); }
.ad .sl-h1 { max-width: 22ch; font-size: clamp(20px, min(2vw, 3.2vh), 30px); line-height: 1.15; letter-spacing: -0.01em; font-weight: 400; color: rgba(255,255,255,.74); }
.ad .sl-numero { justify-content: flex-start; margin-top: clamp(10px, 2vh, 26px); font-size: clamp(64px, min(8.6vw, 17vh), 168px); }
.ad .sl-linha { display: flex; flex-direction: column; gap: 3px; margin-top: clamp(10px, 2vh, 22px); font-size: clamp(14px, min(1.2vw, 2vh), 18px); color: rgba(255,255,255,.82); }
.sl-linha b { font-weight: 500; color: #fff; }
.sl-escolha { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin-top: clamp(18px, 3.4vh, 40px); padding: 12px 14px 12px 20px; border-radius: 14px; width: fit-content; max-width: 100%; background: linear-gradient(160deg, rgba(14,24,72,.46), rgba(10,16,52,.6)); backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px); box-shadow: inset 0 0 0 1px rgba(255,255,255,.18); }
.ad .sl-escolha .ad-pt-pergunta { font-size: clamp(18px, 1.6vw, 24px); }
.ad .sl-leg { margin-top: 16px; max-width: 46ch; line-height: 1.5; color: rgba(255,255,255,.62); }
.sl-campo { position: relative; grid-column: 2; grid-row: 1; align-self: stretch; margin: 90px clamp(16px, 3vw, 48px) 48px 0; }
.sl-campo canvas { position: absolute; inset: 0; width: 100%; height: 100%; cursor: crosshair; }
.ad .sl-etq { position: absolute; right: 0; padding: 3px 7px; border-radius: 5px; white-space: nowrap; transform: translateY(-50%); background: rgba(9,16,58,.5); color: #fff; font-family: var(--mono); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); box-shadow: inset 0 0 0 1px rgba(255,255,255,.22); transition: top .7s cubic-bezier(.2,.8,.2,1); }
.ad .sl-etq--forte { background: #fff; color: var(--tinta); box-shadow: none; }
.sl-etq:empty { display: none; }
.ad .sl-dica { position: absolute; top: 0; padding: 6px 9px; border-radius: 6px; white-space: nowrap; background: #fff; color: var(--tinta); font-size: 13px; transform: translate(-50%, calc(-100% - 14px)); opacity: 0; pointer-events: none; transition: opacity .2s; }
.sl-dica b { font-weight: 500; }
@media (min-width: 861px) and (max-height: 700px) { .ad .sl-leg { display: none; } .sl-texto { padding-top: 80px; } }
@media (max-width: 860px) {
  .sl-palco { display: flex; flex-direction: column; padding: 88px 12px 14px; }
  .sl-texto { display: contents; }
  .ad .sl-h1 { order: 1; text-align: center; margin-inline: auto; font-size: 17px; }
  .ad .sl-numero { order: 2; justify-content: center; font-size: clamp(60px, 19vw, 120px); }
  .ad .sl-linha { order: 3; align-items: center; font-size: 14px; }
  .sl-campo { order: 4; flex: 1; min-height: 190px; margin: 16px 0 12px; }
  .sl-escolha { order: 5; align-items: center; width: 100%; padding: 16px 12px 12px; text-align: center; }
  .ad .sl-leg { order: 6; text-align: center; margin: 10px auto 0; font-size: 10px; }
}
@media (max-width: 860px) and (max-height: 520px) { .sl-palco { padding-top: 72px; } .ad .sl-numero { margin-top: 4px; font-size: clamp(48px, 17vh, 90px); } .ad .sl-linha { flex-direction: row; flex-wrap: wrap; justify-content: center; gap: 0 14px; margin-top: 6px; } .sl-campo { order: 6; min-height: 140px; } .ad .sl-leg { order: 7; } .sl-escolha { flex-direction: row; flex-wrap: wrap; justify-content: center; } }
'''

TOPO = '''<section class="ad-pt" id="topo">
  <div class="ab-palco sl-palco"><span class="ad-grao"></span>
    <div class="sl-campo" id="sl-campo" role="img" aria-label="O líquido do Tesouro Selic mês a mês">
      <canvas id="sl-gotas" aria-hidden="true"></canvas>
      <span class="sl-etq sl-etq--forte" id="sl-etq-a" aria-hidden="true"></span>
      <span class="sl-etq" id="sl-etq-b" aria-hidden="true"></span>
      <p class="sl-dica" id="sl-dica" aria-hidden="true"></p>
    </div>
    <div class="sl-texto">
      {trilha}
      <h1 class="ad-serifa sl-h1">{h1}</h1>
      <p class="ad-pt-numero ad-serifa sl-numero" aria-live="polite"><small>R$</small><span id="pt-valor">25.759</span></p>
      <p class="sl-linha"><span id="pt-l1">Líquido, em 2 anos</span><span id="pt-l2"><b>R$ 22.000,00</b> investidos</span><span id="pt-l3"><b>+R$ 3.759,33</b> de rendimento líquido</span></p>
      <div class="sl-escolha">
        <p class="ad-pt-pergunta ad-serifa" id="pt-perg">R$ 10 mil e R$ 500 por mês por</p>
        <div class="ad-pt-troca" role="group" aria-label="O prazo"><button type="button" data-g="anos" data-v="1" aria-pressed="false">1 ano</button><button type="button" data-g="anos" data-v="2" aria-pressed="true">2 anos</button><button type="button" data-g="anos" data-v="5" aria-pressed="false">5 anos</button><button type="button" data-g="anos" data-v="10" aria-pressed="false">10 anos</button></div>
      </div>
      <p class="ad-mono ab-legenda sl-leg">Cada gota é um mês: cai onde o líquido chegou e tem o tamanho do que rendeu. O fio pontilhado é a poupança</p>
    </div>
  </div>

  <div class="ad-pt-base">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <section id="selic" class="ad-pt-cartao" aria-labelledby="sel-t">
      <h2 class="ad-serifa ad-pt-cartao-t" id="sel-t">{calc_h2}</h2>
      <p class="ad-pt-cartao-d">{apoio}</p>
      <h3 class="ad-serifa ad-pt-sub" id="q-t">A conta do Tesouro Selic</h3>
      <dl class="ad-cn" style="--cols: 4">
        <div><dt>Total investido</dt><dd id="c-inv">R$ 22.000,00</dd><small id="c-taxa">13,65% ao ano, 1,071% ao mês</small></div>
        <div><dt>Valor bruto</dt><dd id="c-bruto">R$ 26.518,60</dd></div>
        <div><dt>IR e custódia</dt><dd id="c-ir">− R$ 759,28</dd><small id="c-iof"></small></div>
        <div><dt>Valor líquido</dt><dd class="ad-cn-forte" id="c-liq">R$ 25.759,33</dd><small id="c-rend">Rendimento líquido: R$ 3.759,33</small></div>
      </dl>
      <p class="ad-pt-explica" id="c-equi"></p>
      <details class="ad-pt-meus" id="meus"><summary>Usar os meus números</summary>
        <div class="ad-campos" style="--cols: 3">
          <label><span class="ad-campo-r">Valor inicial (R$)</span><input type="text" id="f-inicial" inputmode="decimal" autocomplete="off" value="10.000"></label>
          <label><span class="ad-campo-r">Aporte mensal (R$)</span><input type="text" id="f-mensal" inputmode="decimal" autocomplete="off" value="500"><span class="ad-campo-dica">Entra no fim de cada mês. Deixe 0 para só o valor inicial.</span></label>
          <div class="ad-campo"><label><span class="ad-campo-r">Prazo</span><input type="text" id="f-prazo" inputmode="decimal" autocomplete="off" value="2"></label><div class="ad-seg" role="group" aria-label="Unidade do prazo"><button type="button" data-u="meses" aria-pressed="false">Meses</button><button type="button" data-u="anos" aria-pressed="true">Anos</button></div><span class="ad-campo-dica" id="f-meses">24 meses.</span></div>
          <label><span class="ad-campo-r">Taxa acima da Selic (% ao ano)</span><input type="text" id="f-adicional" inputmode="decimal" autocomplete="off" value="0"><span class="ad-campo-dica">A taxa que aparece na compra do título, como 0,08. Deixe 0 para só a Selic.</span></label>
          <div class="ad-campo"><span class="ad-campo-r">Taxa de custódia da B3</span><div class="ad-seg" role="group" aria-label="Taxa de custódia da B3"><button type="button" data-c="com" aria-pressed="true">Com custódia</button><button type="button" data-c="sem" aria-pressed="false">Sem custódia</button></div><span class="ad-campo-dica">0,20% ao ano só sobre o que passar de R$ 10.000 em Tesouro Selic.</span></div>
          <label><span class="ad-campo-r">Selic (% ao ano)</span><input type="text" id="f-selic" inputmode="decimal" autocomplete="off" value="13,65"><span class="ad-campo-dica">13,65% ao ano, série 1178 do SGS do Banco Central, dado de 10/12/2026. A Selic muda; a conta supõe que ela fica igual no prazo todo.</span></label>
        </div>
      </details>
      <h3 class="ad-serifa ad-pt-sub">Quanto você teria se resgatasse antes</h3>
      <p class="ad-nota" id="ev-d">O resgate em cada mês, com o IR de cada aplicação pela idade dela naquele dia e a custódia até ali.</p>
      <div class="ad-tab" id="ev-tab"><table><thead><tr><th>Resgate em</th><th class="num so-largo">Investido</th><th class="num so-largo">Bruto</th><th class="num">Imposto e custódia</th><th class="num">Líquido</th></tr></thead><tbody id="ev-l"></tbody></table></div>
      <button type="button" class="ad-ver" data-lista="ev-tab" data-mais="Ver todos os meses" data-menos="Ver menos" hidden>Ver todos os meses</button>
      <div class="ad-pt-pe"><p>O Tesouro Selic rende a Selic de cada dia útil mais a taxa da compra, e o prazo conta em dias corridos sobre 365. Cada aporte tem o próprio prazo: o IR de 22,5% a 15% e o IOF dos primeiros 30 dias são calculados aplicação por aplicação. A conta não inclui a variação do preço do título antes do vencimento nem taxa de corretora. É uma simulação com a Selic informada, não promessa de rendimento nem recomendação.</p></div>
    </section>
  </div>
</section>
'''


def gerar(d, G):
    B = d['blocos']
    topo = TOPO.format(trilha=G['trilha'](d), h1=d['h1'], calc_h2=H.escape(d['calc']['h2']), apoio=H.escape(d['apoio']))
    caps = [
        ('cap-entender', 'Entender', 'Quanto rende, a poupança, a custódia e o IR', False,
         G['visivel'](B[0], mais=False) + '<div class="ad-respiro"></div>' + G['sanfona'](B[1], True) + ''.join(G['sanfona'](b) for b in B[2:4])),
        ('cap-duvidas', 'Tirar dúvidas', f'As {len(B[4]["itens"])} perguntas mais feitas', True, G['faq'](B[4], 8)),
        (None, None, None, None, G['banda'](B[5]['h2'], 'Com uma conta na Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade: CDB, LCI, Tesouro e ações num lugar só.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=selic', ('Ver mais calculadoras', '/calculadoras'), rotulo='A sua carteira')),
        ('cap-alem', 'Ir além', 'Outras calculadoras e o Tesouro Direto', False, G['visivel'](B[6], mais=False) + G['fonte'](B[7])),
    ]
    corpo = topo + G['biblioteca'](caps) + '</main>\n' + G['fecho']('Durma sabendo como a sua carteira está', 'Junte os seus bancos e veja todos os seus investimentos num lugar só. A Aportou avisa quando algo muda.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=selic', ('Ver mais calculadoras', '/calculadoras'), h2=False)
    js = G['ler']('rendafixa.js') + '\n' + open(__file__.replace('.py', '.js'), encoding='utf-8').read()
    G['montar']('selic', d, CSS, corpo, js, [('Calculadora', '#selic'), ('Como rende', '#cap-entender'), ('Perguntas', '#cap-duvidas')])
