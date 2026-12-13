import html as H

CSS = '''
/* a abertura: a linha do tempo. O prazo é uma régua de dias; a escada do IR desce sobre ela (22,5%, 20%, 17,5%,
   15%), o IOF mora nos primeiros 30 dias e um fio de luz marca o dia do resgate. Na LCI e na LCA a escada some */
.cb-palco { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: 1fr auto; gap: 0 32px; padding: clamp(92px, 13vh, 130px) clamp(24px, 5vw, 80px) clamp(28px, 5vh, 56px); background: linear-gradient(#f1ede6, #ebe6dd); color: var(--tinta); }
.cb-texto { align-self: start; }
.ad .cb-h1 { max-width: 26ch; font-size: clamp(20px, min(2vw, 3.2vh), 30px); line-height: 1.15; letter-spacing: -0.01em; font-weight: 400; color: var(--cinza); }
.ad .cb-numero { display: flex; align-items: flex-start; gap: .06em; margin-top: clamp(6px, 1.6vh, 22px); font-size: clamp(72px, min(12vw, 21vh), 210px); line-height: .9; letter-spacing: -0.045em; white-space: nowrap; }
.cb-numero small { margin-top: .16em; font-size: .28em; letter-spacing: -0.01em; color: var(--cinza); }
.ad .cb-linha { display: flex; flex-wrap: wrap; margin-top: clamp(8px, 1.6vh, 20px); font-size: clamp(14px, min(1.3vw, 2.1vh), 19px); color: var(--cinza); }
.cb-linha b { font-weight: 500; color: var(--tinta); }
.ad .cb-linha span + span::before { content: '·'; margin: 0 12px; color: var(--claro); }
.ad .cb-linha #pt-l1 { flex-basis: 100%; margin-bottom: 2px; }
.ad .cb-linha #pt-l2::before { content: none; }
.cb-escolha { align-self: end; display: grid; grid-template-columns: auto auto; align-items: center; justify-items: start; gap: 10px 14px; margin-bottom: 8px; }
.cb-escolha .ab-pergunta { justify-self: end; }
.ad .cb-regua { grid-column: 1 / -1; position: relative; margin: clamp(56px, 7vh, 76px) 0 0; }
.ad .cb-leg { margin-top: 12px; }
.cb-trilho { position: relative; height: clamp(110px, 19vh, 190px); border-bottom: 1px solid rgba(14,13,11,.25); }
.cb-degrau { position: absolute; bottom: 0; padding: 10px 12px 0; border-radius: 6px 6px 0 0; background: rgba(14,13,11,.07); transition: height .8s cubic-bezier(.2,.8,.2,1), background-color .4s, opacity .3s; overflow: hidden; }
.cb-degrau + .cb-degrau { box-shadow: inset 1px 0 0 rgba(247,245,241,.9); }
.cb-degrau b { display: block; font-family: var(--serifa); font-weight: 300; font-size: clamp(18px, 1.8vw, 26px); line-height: 1.05; letter-spacing: -0.02em; }
.cb-degrau span { display: block; margin-top: 3px; font-size: 12px; line-height: 1.3; color: var(--cinza); white-space: nowrap; }
.cb-degrau[data-aqui] { background: linear-gradient(180deg, #4a82f8, #9db8fb); color: #fff; }
.cb-degrau[data-aqui] span { color: rgba(255,255,255,.86); }
.cb-palco[data-isento] .cb-degrau b, .cb-palco[data-isento] .cb-degrau span { opacity: 0; }
.cb-iof { position: absolute; left: 0; bottom: 0; height: 100%; border-right: 1px dashed rgba(14,13,11,.3); background: repeating-linear-gradient(135deg, rgba(14,13,11,.07) 0 1px, transparent 1px 7px); }
.ad .cb-iof span { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); color: var(--cinza); }
.cb-marco { position: absolute; bottom: 0; top: -18px; width: 0; transition: left .8s cubic-bezier(.2,.8,.2,1); }
.cb-marco::before { content: ''; position: absolute; left: -1px; top: 0; bottom: 0; width: 2px; border-radius: 2px; background: linear-gradient(180deg, #ffd2a8, #4a82f8); }
.cb-marco::after { content: ''; position: absolute; left: -6px; bottom: -6px; width: 12px; height: 12px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 3px #2563eb, 0 0 18px 4px rgba(74,130,248,.5); }
.ad .cb-marco span { position: absolute; bottom: 100%; left: 0; transform: translate(-50%, -6px); padding: 5px 9px; border-radius: 6px; white-space: nowrap; background: var(--tinta); color: #fff; font-size: 13px; font-weight: 500; }
.ad .cb-eixo { position: relative; height: 16px; margin-top: 8px; color: var(--cinza); }
.cb-eixo span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.cb-eixo span:first-child { transform: none; }
.cb-eixo span:last-child { transform: translateX(-100%); }
@media (hover: hover) and (pointer: fine) { .cb-trilho:hover .cb-degrau:not(:hover) { opacity: .5; } .cb-degrau { cursor: default; } }
@media (max-width: 1100px) { .cb-palco { grid-template-columns: minmax(0, 1fr); } .cb-escolha { justify-self: start; margin-top: 22px; } }
@media (max-width: 860px) {
  .cb-palco { display: flex; flex-direction: column; padding: 92px 14px 16px; }
  .ad .cb-h1 { font-size: 17px; }
  .ad .cb-numero { margin-top: 12px; font-size: clamp(64px, 22vw, 130px); }
  .ad .cb-linha { flex-direction: column; gap: 2px; font-size: 14px; }
  .ad .cb-linha span + span::before { content: none; }
  .cb-escolha { width: 100%; grid-template-columns: minmax(0, 1fr); justify-items: stretch; margin: 22px 0 0; }
  .cb-escolha .ab-pergunta { justify-self: start; }
  .ad .cb-regua { margin-top: 68px; }
  .cb-degrau span { display: none; }
  .cb-degrau { padding: 8px 6px 0; }
  .cb-degrau b { font-size: 16px; }
  .ad .cb-leg { font-size: 10px; }
}
@media (max-width: 860px) and (max-height: 520px) { .cb-palco { padding-top: 72px; } .cb-escolha { grid-template-columns: auto auto auto auto; } .ad .cb-numero { font-size: clamp(56px, 20vh, 100px); } .ad .cb-linha { flex-direction: row; gap: 0 14px; } }
/* a régua do IR: os quatro degraus da tabela regressiva, com o prazo da conta marcado */
.ad .cdb-degraus { margin: 28px 0 8px; padding: 20px 22px 16px; border-radius: 10px; background: #fff; box-shadow: 0 0 0 1px rgba(14,13,11,.05), 0 40px 80px -40px rgba(14,13,11,.3); }
.cdb-degraus figcaption { display: flex; justify-content: space-between; gap: 16px; padding-bottom: 14px; font-size: 14px; color: var(--cinza); }
.cdb-degraus figcaption b { font-weight: 500; color: var(--tinta); }
.cdb-escada { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); align-items: end; gap: 4px; height: 120px; }
.cdb-escada > div { position: relative; height: var(--h); border-radius: 4px 4px 0 0; background: var(--painel); transition: background-color .4s, opacity .4s; }
.cdb-escada > div[data-aqui] { background: linear-gradient(180deg, #4a82f8, #9db8fb); }
.cdb-escada > div span { position: absolute; left: 10px; top: 8px; font-size: 18px; letter-spacing: -0.02em; color: var(--tinta); }
.cdb-escada > div[data-aqui] span { color: #fff; }
.cdb-rotulos { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; margin-top: 8px; font-size: 12px; color: var(--cinza); }
@media (hover: hover) and (pointer: fine) { .cdb-escada:hover > div:not(:hover) { opacity: .55; } .cdb-escada > div { cursor: default; } }
'''

TOPO = '''<section class="ad-pt" id="topo">
  <div class="ab-palco cb-palco">
    <div class="cb-texto">
      {trilha}
      <h1 class="ad-serifa cb-h1">{h1}</h1>
      <p class="ad-serifa cb-numero" aria-live="polite"><small>R$</small><span id="pt-valor">11.126</span></p>
      <p class="cb-linha"><span id="pt-l1">Líquido, em 1 ano</span><span id="pt-l2"><b>+R$ 1.126,13</b> de rendimento</span><span id="pt-l3">IR de 17,5%</span></p>
    </div>
    <div class="cb-escolha">
      <p class="ab-pergunta" id="pt-perg">R$ 10 mil em</p>
      <div class="ab-troca" role="group" aria-label="O título"><button type="button" data-g="titulo" data-v="cdb" aria-pressed="true">CDB</button><button type="button" data-g="titulo" data-v="lci" aria-pressed="false">LCI ou LCA</button></div>
      <p class="ab-pergunta">por</p>
      <div class="ab-troca" role="group" aria-label="O prazo"><button type="button" data-g="prazo" data-v="6m" aria-pressed="false">6 meses</button><button type="button" data-g="prazo" data-v="1a" aria-pressed="true">1 ano</button><button type="button" data-g="prazo" data-v="2a" aria-pressed="false">2 anos</button></div>
    </div>
    <figure class="cb-regua" id="cb-regua" role="img" aria-label="A escada do IR no tempo e o dia do resgate">
      <div class="cb-trilho" id="cb-trilho">
        <div class="cb-degrau" data-f="0"><b>22,5%</b><span>até 180 dias</span></div>
        <div class="cb-degrau" data-f="1"><b>20%</b><span>181 a 360</span></div>
        <div class="cb-degrau" data-f="2"><b>17,5%</b><span>361 a 720</span></div>
        <div class="cb-degrau" data-f="3"><b>15%</b><span>acima de 720</span></div>
        <div class="cb-iof" id="cb-iof"><span class="ad-mono">IOF</span></div>
        <div class="cb-marco" id="cb-marco"><span id="cb-marco-t">Resgate em 365 dias</span></div>
      </div>
      <div class="cb-eixo ad-mono" id="cb-eixo" aria-hidden="true"></div>
      <figcaption class="ad-mono ab-legenda cb-leg" id="cb-leg">A escada é o IR sobre o rendimento: quanto mais tempo, menos imposto</figcaption>
    </figure>
  </div>

  <div class="ad-pt-base">
    <canvas class="ad-faixas" aria-hidden="true"></canvas>
    <section id="cdb" class="ad-pt-cartao" aria-labelledby="cdb-t">
      <h2 class="ad-serifa ad-pt-cartao-t" id="cdb-t">{calc_h2}</h2>
      <p class="ad-pt-cartao-d">{apoio}</p>
      <h3 class="ad-serifa ad-pt-sub" id="q-t">A conta do CDB</h3>
      <dl class="ad-cn" style="--cols: 4">
        <div><dt>Valor bruto</dt><dd id="c-bruto">R$ 11.365,00</dd><small id="c-taxa">Taxa do título: 13,65% ao ano</small></div>
        <div><dt id="c-ir-t">IR (17,5%)</dt><dd id="c-ir">− R$ 238,88</dd><small id="c-iof">Sem IOF depois de 30 dias</small></div>
        <div><dt>Valor líquido</dt><dd class="ad-cn-forte" id="c-liq">R$ 11.126,13</dd></div>
        <div><dt>Rentabilidade líquida</dt><dd id="c-ano">11,26% ao ano</dd><small id="c-per">11,26% no período</small></div>
      </dl>
      <p class="ad-pt-explica" id="c-equi"></p>
      <details class="ad-pt-meus" id="meus"><summary>Usar os meus números</summary>
        <div class="ad-campos" style="--cols: 3">
          <label><span class="ad-campo-r">Valor aplicado (R$)</span><input type="text" id="f-valor" inputmode="decimal" autocomplete="off" value="10.000"></label>
          <div class="ad-campo"><label><span class="ad-campo-r">Prazo</span><input type="text" id="f-prazo" inputmode="decimal" autocomplete="off" value="1"></label><div class="ad-seg" role="group" aria-label="Unidade do prazo"><button type="button" data-u="dias" aria-pressed="false">Dias</button><button type="button" data-u="meses" aria-pressed="false">Meses</button><button type="button" data-u="anos" aria-pressed="true">Anos</button></div><span class="ad-campo-dica" id="f-dias">365 dias corridos.</span></div>
          <div class="ad-campo"><label><span class="ad-campo-r" id="f-taxa-r">Taxa (% do CDI)</span><input type="text" id="f-taxa" inputmode="decimal" autocomplete="off" value="100"></label><div class="ad-seg" role="group" aria-label="Rentabilidade"><button type="button" data-i="cdi" aria-pressed="true">% do CDI</button><button type="button" data-i="pre" aria-pressed="false">Prefixado</button><button type="button" data-i="ipca" aria-pressed="false">IPCA +</button></div><span class="ad-campo-dica" id="f-taxa-d">100 é o CDI inteiro. 110 é 110% do CDI.</span></div>
          <label><span class="ad-campo-r">CDI (% ao ano)</span><input type="text" id="f-cdi" inputmode="decimal" autocomplete="off" value="13,65"><span class="ad-campo-dica">13,65% ao ano, série 4389 do SGS do Banco Central, dado de 10/12/2026.</span></label>
          <label><span class="ad-campo-r">IPCA (% ao ano)</span><input type="text" id="f-ipca" inputmode="decimal" autocomplete="off" value="4,5"><span class="ad-campo-dica">4,5% é um exemplo, não uma projeção. Use a sua.</span></label>
          <label><span class="ad-campo-r">Selic meta (% ao ano)</span><input type="text" id="f-selic" inputmode="decimal" autocomplete="off" value="14,25"><span class="ad-campo-dica">Decide a regra da poupança. 14,25% ao ano é um exemplo. Troque pela meta de hoje.</span></label>
          <label><span class="ad-campo-r">TR (% ao mês)</span><input type="text" id="f-tr" inputmode="decimal" autocomplete="off" value="0"><span class="ad-campo-dica">Zero por simplificação: informe a TR do mês se quiser.</span></label>
        </div>
      </details>
      <h3 class="ad-serifa ad-pt-sub">CDB, LCI ou LCA e poupança no mesmo prazo</h3>
      <p class="ad-nota" id="cmp-d">R$ 10.000,00 por 1 ano (365 dias corridos). CDB e LCI ou LCA com a mesma taxa, para ver o peso do imposto.</p>
      <div class="ad-tab"><table><thead><tr><th>Aplicação</th><th class="num">Imposto</th><th class="num">Líquido no fim</th><th class="num">Ao ano, líquido</th></tr></thead><tbody id="cmp-l"></tbody></table></div>
      <div class="ad-pt-pe"><p>Prazo em dias corridos, com a taxa ao ano sobre 365 dias. O % do CDI vai sobre o CDI por dia útil, na base de 252. A poupança rende por mês completo, com a regra da Lei 12.703/2012 e a TR informada. É uma simulação com as taxas informadas, não promessa de rendimento nem recomendação.</p></div>
    </section>
  </div>
</section>
'''

DEGRAUS = '''<figure class="cdb-degraus" aria-live="polite">
  <figcaption><span class="ad-mono">A tabela do IR, com o prazo da conta de cima</span><span id="dg-t"><b>365 dias</b>: 17,5% do rendimento</span></figcaption>
  <div class="cdb-escada" aria-hidden="true"><div style="--h: 100%" data-f="0"><span>22,5%</span></div><div style="--h: 88%" data-f="1"><span>20%</span></div><div style="--h: 76%" data-f="2"><span>17,5%</span></div><div style="--h: 64%" data-f="3"><span>15%</span></div></div>
  <div class="cdb-rotulos" aria-hidden="true"><span>Até 180 dias</span><span>181 a 360</span><span>361 a 720</span><span>Acima de 720</span></div>
</figure>'''


def gerar(d, G):
    B = d['blocos']
    topo = TOPO.format(trilha=G['trilha'](d), h1=d['h1'], calc_h2=H.escape(d['calc']['h2']), apoio=H.escape(d['apoio']))
    caps = [
        ('cap-entender', 'Entender', 'Quanto rende, o IR por prazo, o IOF e como comparar', False,
         G['visivel'](B[0], mais=False) + DEGRAUS + G['sanfona'](B[1], True) + G['sanfona'](B[2]) + ''.join(G['sanfona'](b) for b in B[3:6])),
        ('cap-duvidas', 'Tirar dúvidas', f'As {len(B[6]["itens"])} perguntas mais feitas', True, G['faq'](B[6], 8)),
        (None, None, None, None, G['banda'](B[7]['h2'], 'Com uma conta na Aportou, você guarda as suas contas e acompanha a carteira com os seus números de verdade: CDB, LCI, Tesouro e ações num lugar só.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=cdb', ('Ver mais calculadoras', '/calculadoras'), rotulo='A sua carteira')),
        ('cap-alem', 'Ir além', 'Guias e outras calculadoras de renda fixa', False, G['visivel'](B[8], mais=False) + G['fonte'](B[9])),
    ]
    corpo = topo + G['biblioteca'](caps) + '</main>\n' + G['fecho']('Durma sabendo como a sua carteira está', 'Junte os seus bancos e veja todos os seus investimentos num lugar só. A Aportou avisa quando algo muda.', 'Conectar minha carteira', '/assinar?quiz=1&amp;de=cdb', ('Ver mais calculadoras', '/calculadoras'), h2=False)
    js = G['ler']('rendafixa.js') + '\n' + open(__file__.replace('.py', '.js'), encoding='utf-8').read()
    G['montar']('cdb', d, CSS, corpo, js, [('Calculadora', '#cdb'), ('O imposto', '#cap-entender'), ('Perguntas', '#cap-duvidas')])
