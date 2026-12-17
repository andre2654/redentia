// Node local exclusivamente. Nada deste servidor entra no bundle do Nuxt.
import { ASSET_CATALOG, buildCorrelation, runMockSimulation, buildClientSummary, fmtBRLFull } from '../../app/components/sim/simMock.ts'

export const ativos = ASSET_CATALOG.filter(a=>!a.rf).map(({ticker,name,klass})=>({
  ticker,name,type:({FII:'REIT', ETF:'ETF', BDR:'BDR'})[klass] || 'STOCK'
}))
export function pares(symbols) {
  const c = buildCorrelation(symbols.split(',').map(ticker=>({ticker,value:1})))
  return {data:c?.tickers.flatMap((base,i)=>c.tickers.slice(i+1).map((other,j)=>({base,other,corr:c.matrix[i][i+j+1]/100}))) ?? []}
}
const aviso = 'Demonstração visual com dados simulados. Não é previsão, promessa de retorno ou recomendação de investimento.'
export function calcular(body) {
  const { positions, positions_b, custom_shocks = {}, shock_month = {} } = body
  const agenda = new Map()
  for (const [k,v] of Object.entries(custom_shocks)) {
    const year = 2026 + Math.round(shock_month[k]/12)
    agenda.set(year, {...agenda.get(year), [k]:v})
  }
  const gerar = carteira => {
    const r = runMockSimulation(custom_shocks, carteira, Array.from(agenda, ([year,shocks])=>({year,shocks})))
    const a = r.assumptions
    const resumo = buildClientSummary(r)
    const preco = carteira.reduce((v,p)=>v+p.value,0)
    return {
      series:{...r.series,baseline_p50:r.series.baseline}, final:r.final,
      assumptions:{anchor_brl:preco, anchor_date:a.anchorDate,beta:a.beta,erp_pp:a.erpPp,paths:a.paths,
        cdi_anchor_pct:a.cdiPct,cdi_terminal_pct:a.carryPct,idio_vol_annual_pct:a.volPct},
      annual:r.annual, events:r.events,
      scenario:{slug:r.scenario.key,title:r.scenario.title,sources:r.scenario.sources,
        narrative_md:agenda.size ? r.scenario.narrative : 'A carteira começa em {mark}'+fmtBRLFull(preco)+'{/mark}. Em metade dos caminhos simulados, o valor final ficou acima de {mark}'+fmtBRLFull(r.final.p50)+'{/mark}. Na outra metade, ficou abaixo.'},
      positions_impact:r.positions.map(p=>({...p,shock_pct:p.shockPct,carry_net_pct:p.carryPct,
        factors:p.factors.map(f=>({...f,contribution_pct:f.contributionPct}))})),
      client_summary:{whatsapp:'Demonstração · '+resumo.whatsapp,email_subject:'Demonstração · '+resumo.emailSubject,
        email_body:'Demonstração · '+resumo.emailBody,footer:aviso},
      disclaimer:aviso,
      macro_paths:[['dolar','Dólar',5.15],['selic','Selic',13.9]].map(([key,label,t0])=>{
        const at=shock_month[key]
        const target=custom_shocks[key]
        return {key,label,t0,touched:target!=null,source:'Exemplo',unit:key==='dolar'?'R$':'% a.a.',
          values:r.series.dates.map((_,i)=> target!=null ? t0+(target-t0)*Math.min(1,i/at) : t0 + Math.sin(i/13)*(key==='dolar'?.16:1.6)),
          anchors:target!=null?[{at,value:target}]:[]}
      })
    }
  }
  const a=gerar(positions)
  if (positions_b) {
    a.compare=gerar(positions_b)
    const gap=Math.abs(a.compare.assumptions.anchor_brl/a.assumptions.anchor_brl-1)*100
    a.compare.anchor_gap=gap>1?Number(gap.toFixed(1)):null
  }
  return a
}

const tabela={tipo:'tabela_curta',titulo:'Impacto no pregão',fonte:'Carteira de demonstração · 15/12',
  linhas:[['AUPO11',427],['Tesouro IPCA+ 2050',-246],['Tesouro IPCA+ 2040',193],['Demais ativos',463.37],['Resultado do dia',837.37]]
  .map(([rotulo,valor],i)=>({rotulo,valor,unidade:'brl',total:i===4}))}
const grafico={tipo:'grafico_de_linha',titulo:'Patrimônio em seis meses',unidade:'brl',fonte:'Exemplo · inclui depósitos e retiradas',
  pontos:[583480,608004,599170,618450,630678,644967.39].map((y,i)=>({x:['Jul','Ago','Set','Out','Nov','Dez'][i],y}))}

export function resposta({message='',attachments=[]}) {
  const nome=attachments[0]?.name ?? ''
  const tema=nome+' '+message
  if (/projeção|cenário|simula|mediana|faixa/i.test(tema)) return [
    'A linha central mostra a **mediana**. Metade das simulações ficou acima desse valor e metade ficou abaixo.\n\nA faixa cobre os 80% centrais dos resultados. Quanto mais larga, maior a distância entre os caminhos simulados. Mesmo um resultado fora da faixa é possível.',
    null,['Por que a faixa se abre?', 'Como comparar duas carteiras?']]
  if (/Tesouro|IPCA/i.test(tema)) return ['O preço de um título pode cair antes do vencimento. Se os juros de mercado sobem, o preço de títulos já emitidos pode cair.\n\nO efeito no seu resultado depende também do **peso desse título** na carteira.',null,['Como funciona a marcação a mercado?', 'Ver os outros impactos']]
  if (/DARF|imposto|aviso/i.test(tema)) return ['O aviso indica uma **possível pendência**. O valor vendido sozinho não diz se houve lucro. Confira os preços de compra e as vendas do mês antes de concluir que há imposto a pagar.',null,['Onde encontro o preço médio?']]
  if (/CDI|compar/i.test(tema)) return ['Para comparar os retornos, use o mesmo período e desconte depósitos e retiradas. O saldo pode crescer com um aporte mesmo que os investimentos tenham caído.',null,['Mostrar a evolução do saldo']]
  if (/gráfico|saldo|evolu|patrimônio|seis meses/i.test(tema)) return ['O saldo cresceu no período, com um recuo em setembro. **Saldo e rentabilidade são medidas diferentes.** Depósitos e retiradas também mudam esse total.',grafico,['Como comparar com o CDI?']]
  return ['O maior impacto positivo veio de **AUPO11**. Já o Tesouro IPCA+ 2050 reduziu parte do ganho do dia.\n\nCada linha mostra quanto aquele investimento somou ou tirou do resultado da carteira.',tabela,['Por que o Tesouro caiu?', 'Mostrar a evolução do saldo']]
}

export function conversas() {
  return ['Como foi o último pregão?', 'Mostrar a evolução do saldo'].map((q,i)=>{
    const [content,peca]=resposta({message:q})
    return {id:'amostra-'+i, title:q, updatedAt:new Date(Date.now()-86400000*(i+1)).toISOString(),
      messages:[{id:'a',role:'user',content:q},{id:'b',role:'assistant',content,meta:{forma:{pecas:[{id:'exemplo',peca}]}}}]}
  })
}
