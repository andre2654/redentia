import {visaoMock,relatorioMock} from '../../app/dev/carteiraVisaoMock.ts'
export function carteira(u, vazia) {
const ativo=true
const v=structuredClone(visaoMock('normal'))
const positions=vazia?[]:v.posicoes.map((p,i)=>({ticker:p.ticker,name:p.nome,asset_class:p.classe,quantity:100,average_price:p.valor/112,current_price:p.valor/100,current_value:p.valor,institution_name:["Nubank","Banco Itaú","Inter","Bradesco"][i%4],connection_status:'UPDATED',dividend_yield:null,day_change_amount:([427,-246,193,121,-72,48,36,26,11,12,10,10,10,10,10,10,10,10,10,10,10,10][i]??0),day_change_pct:i%2===0?1.25:-0.56,flags:[],value_now:p.valor}))
const total=vazia?0:v.patrimonio
const mult=1.0013
const delta=total-total/mult
const resto=positions.slice(3).reduce((a,i)=>a+i.current_value,0)
const fixo=[427,-246,193]
positions.forEach((p,i)=>{
p.day_change_amount=(i<3 ? fixo[i] : (Math.abs(delta)-374)*p.current_value/resto)*Math.sign(delta)
p.day_change_pct=p.day_change_amount/(p.current_value-p.day_change_amount)*100
})
const dias=Array.from({length:365},(_,i)=>({date:new Date(Date.UTC(2026,11,15-364+i)).toISOString().slice(0,10),equity:20*i,position_value:total*(.76+i*.00065+Math.sin(i/15)*.05+Math.sin(i/6)*.018+Math.sin(i*8)*.012),realized:0,unrealized:20*i,income:0}))
dias[dias.length-1].position_value=total
dias[dias.length-2].position_value=total/mult
if (!vazia && v.conexoes[0]) v.conexoes = ['Nubank','Banco Itaú','Inter','Bradesco'].map((instituicao,i)=>({...v.conexoes[0],instituicao,id:'demo-'+i}))
const series=Array.from({length:61},(_,month)=>{
  const year=month/12
  const f=(q)=>Math.round(total*Math.exp(.055*year+q*.11*Math.sqrt(year)))
  return {month,year,p10:f(-1.2816),p25:f(-.6745),p50:f(0),p75:f(.6745),p90:f(1.2816)}
})
return ({
'/me/carteira/futuro':{data:{horizon_years:5,paths:2000,engine_version:'demo',as_of:'2026-12-15',today_value:total,end:series[60],series,sample_paths:null,covered_value:total,excluded:[],disclaimer:'Cenário ilustrativo com dados simulados.'}},
'/auth/me':{user:{id:555,name:'Marina',email:'teste@example.invalid',celular:'5500000000000'}},
'/me/entitlements':{subscription:ativo?{status:'active'}:null,plan:ativo?{slug:'redentia'}:null,tenant:{slug:'redentia',billing_enabled:true},has_active_subscription:ativo,whatsapp_conversa:false,precisa_celular:false},
'/portfolio':{positions},
'/portfolio/trades':{data:[
{id:'income-3',ticker:'ITSA4',quantity:100,openedAt:'2026-12-11',side:'DIVIDEND',resultAmount:32},
{id:'round-1',ticker:'PETR4',quantity:10,closedAt:'2026-12-03',closePrice:28},
{id:'open-2',ticker:'ITSA4',quantity:100,openedAt:'2026-12-01',openPrice:9.50},
{id:'income-1',ticker:'GARE11',quantity:100,openedAt:'2026-11-10',side:'DIVIDEND',resultAmount:58}
]},
'/portfolio/today':{as_of:'2026-12-15T17:30:00-03:00',price_dates:{today:'2026-12-15',previous:'2026-12-14'},totals:{value_now:total,value_d1:total/mult,day_change_amount:total-total/mult,day_change_pct:.13},positions,flags:[]},
'/portfolio/equity-curve':{data:dias,meta:{points:365}},
'/portfolio/income':{months:[],summary:{totalAll:12467.21}},
'/me/carteira/relatorio':relatorioMock(),
'/me/carteira/visao':vazia?null:v,
'/pluggy/connections':{connections:[]}
})[u]
}