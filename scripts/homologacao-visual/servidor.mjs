// Homologação de interface em loopback. Nenhum envio é repassado.
import http from 'node:http'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {setTimeout as pausa} from 'node:timers/promises'
import {calcular, conversas, resposta, ativos, pares} from './amostras.mjs'
import {carteira} from './carteira.mjs'

const host='127.0.0.1'
const abas = new Map()
function aba(id) {
  if (!abas.has(id)) {
    if (abas.size>=30) abas.delete(abas.keys().next().value)
    abas.set(id,{historico:conversas()})
  }
  return abas.get(id)
}
async function ler(req) {
  let texto=''
  req.setEncoding('utf8')
  for await(const p of req){ texto+=p; if(texto.length>64000) throw Error('limite') }
  return JSON.parse(texto||'{}')
}
async function chat(req,res,dados,estado,modo) {
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8'})
  const enviar=(evento,obj)=>res.write('event: '+evento+'\ndata: '+JSON.stringify(obj)+'\n\n')
  const q=dados.message
  const s=estado.historico.find(h=>h.id===dados.sessionId) ?? {id:randomUUID(),title:q.slice(0,80),messages:[]}
  enviar('session.start',{sessionId:s.id})
  const [content,peca,sugestoes]=resposta(dados)
  await pausa(820)
  let texto=''
  for(const parte of content.match(/.{1,12}(?:\s|$)/gs) || [content]) {
    if(res.destroyed) return
    enviar('text.delta',{content:parte})
    texto+=parte
    if(modo==='interromper' && texto.length>60) return res.end()
    await pausa(95)
  }
  const bloco={id:randomUUID(),peca}
  if(peca) enviar('peca',bloco)
  enviar('followups',{suggestions:sugestoes})
  s.messages.push({id:randomUUID(),role:'user',content:q,meta:{attachments:dados.attachments}},
    {id:randomUUID(),role:'assistant',content,meta:peca?{forma:{pecas:[bloco]}}:{}})
  s.updatedAt=new Date().toISOString()
  estado.historico=[s,...estado.historico.filter(h=>h.id!==s.id)].slice(0,20)
  enviar('message.end',{})
  res.end()
}
async function atender(req,res,porta) {
  const origem='http://'+host+':'+porta
  const u=new URL(req.url,origem)
  const json=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
  if(req.headers.host!==host+':'+porta || u.origin!==origem || (req.method!=='GET' && req.headers.origin!==origem)) return json({},403)
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'self'; form-action 'self'; object-src 'none'")
  const banco=porta===3697
  const estado=aba(req.headers['x-aba-demo'] || 'inicial')
  const modo=req.headers['x-modo-demo']
  const path=u.pathname
  if(path==='/demo.js') {
    res.setHeader('Content-Type','text/javascript')
    return res.end(readFileSync(new URL('./controles.js',import.meta.url)))
  }
  if (path.startsWith('/api/')) {
    const p=path.replace(/^\/api(\/backend)?/,'')
    if (p==='/simulations/run' && req.method==='POST') {
      const body=await ler(req)
      await pausa(1750)
      if (modo==='falha') return json({},503)
      if (modo==='parcial') return json({series:{dates:[]}})
      return json(calcular(body))
    }
    if(p==='/chat/stream' && req.method==='POST') return chat(req,res,await ler(req),estado,modo)
    if(p.startsWith('/chat/sessions')) {
      await pausa(360)
      const id=p.split('/')[3]
      if(req.method==='DELETE') estado.historico=estado.historico.filter(s=>s.id!==id)
      const sessao=estado.historico.find(h=>h.id===id)
      return json(id?{session:{id},messages:sessao?.messages||[]}:{sessions:estado.historico.map(({messages,...h})=>h)})
    }
    if (p==='/pluggy/connections' && req.method==='POST' && banco) {
      const b=await ler(req)
      estado.conexao={inicio:Date.now(),nome:b.item_id,modo}
      return json({data:{id:1,status:'UPDATING'}})
    }
    if(p==='/me/carteira/ativos' && req.method==='POST') {
      const {grupo,tickers}=await ler(req)
      return json({data:grupo==='mundo'?{fundos:{},paises:{},receita:{}}:
        Object.fromEntries(tickers.map(t=>[t,grupo==='pl'?11.5:null]))})
    }
    if(p==='/me/notification-preferences/lote' && req.method==='PUT'){
      estado.preferencias={...estado.preferencias,...(await ler(req)).preferencias}
      return json(estado.preferencias)
    }
    if(p==='/me/verificar-whatsapp' && req.method==='POST'){
      const {id}=await ler(req)
      if(id!=='a'.repeat(48)||estado.confirmou) return json({},410)
      estado.confirmou=true
      return json({ok:true})
    }
    if(p==='/conexao-por-link/exemplo-expirado')return json({},410)
    if(p==='/conexao-por-link/exemplo-conectar'){
      if(estado.registrou) return json({},410)
      if(req.method==='POST') {estado.registrou=true;return json({ok:true,instituicao:'Nubank'})}
      return json({modo:'conectar',instituicao:null,logo:null,primeiro_nome:'Marina',accessToken:'demo',provider:'malvo',item_id:null})
    }
    if(req.method!=='GET') return json({},405)
    if(p==='/me/notification-preferences')return json(estado.preferencias??{})
    if(p==='/pluggy/connections'&&!banco)return json({data:[]})
    if(p==='/me/mcp')return json({has_key:false,enabled:false,permissions:{carteira:false,mercado:false,teses:false,news:false},key_masked:null,last_used_at:null})
    if(p==='/pluggy/falha-recente')return json({falha:null})
    if(p==='/ibov-do-dia')return json({ibov:null})
    if(p==='/pluggy/connect-token' && banco) return json({accessToken:'demo',provider:'malvo'})
    if(['/pluggy/connections','/pluggy/connections/1/estado'].includes(p) && banco) {
      const c=estado.conexao
      if(!c)return json({data:[]})
      const pronto=Date.now()-c.inicio>4200
      if(pronto && c.modo!=='vazio') estado.pronta=true
      const registro={id:1,status:pronto?'UPDATED':'UPDATING',institution_name:c.nome,positions_count:pronto?(estado.pronta?22:0):null,last_synced_at:pronto?new Date().toISOString():null}
      return json({data:p.endsWith('/estado')?registro:[registro]})
    }
    // Para comparar a API anterior com os três lotes sob as mesmas condições,
    // inclusive P/L disponível e cobertura vazia para cadeia e geografia.
    if(process.env.DEMO_FONTES==='1') {
      if(/^\/fundamentals\/[A-Z0-9]+\/overview$/.test(p))return json({data:{scrape_extras:{valuation:{price_to_earnings:11.5}}}})
      if(/^\/assets\/[A-Z0-9]+\/supply-chain$/.test(p))return json({compra_de:[],vende_para:[]})
      if(/^\/etfs\/[A-Z0-9]+\/xray$/.test(p))return json({data:{profile:null}})
      if(p==='/revenue-geography')return json({data:{}})
      if(p==='/watchlist')return json({data:[]})
      if(p==='/bolsa-do-dia')return json({ibov:null})
      if(p==='/market/snapshot')return json({indices_br:{},macro:{}})
      if(p==='/tickers/PETR4'||p==='/crypto/btc')return json({data:null})
    }
    if(p==='/macro/snapshot') return json({usd_brl:{value:5.15,as_of_date:'2026-08-24'},selic_meta:{value:13.9,as_of_date:'2026-08-24'}})
    if(p==='/tickers-full') return json({data:ativos})
    if(p==='/correlations') return json(pares(u.searchParams.get('symbols')))
    if(p==='/simulations/scenarios') return json({data:[]})
    const vazia = porta===3698 ? req.headers.authorization?.includes('vazia') : banco&&!estado.pronta
    const get=k=>carteira(k,vazia)
    if(p==='/me/carteira/abertura')return json({
      portfolio:get('/portfolio'),hoje:get('/portfolio/today'),curva:get('/portfolio/equity-curve'),
      renda:get('/portfolio/income'),negocios:get('/portfolio/trades'),visao:get('/me/carteira/visao'),ibov:[],cdi:{value:12},
    })
    if(p==='/me/carteira/inicio')return json({
      portfolio:get('/portfolio'),hoje:get('/portfolio/today'),renda:get('/portfolio/income'),
      acesso:get('/me/entitlements'),avisos:get('/me/carteira/visao')?.avisos,
    })
    if(p==='/me/carteira/futuro'){
      const r=get(p)
      r.versao='versao-demo'
      if(u.searchParams.get('parte')==='caminhos'){
        if(req.headers['x-projecao']!==r.versao)return json({},409)
        r.data.paths_encoding='permil-delta'
        r.data.paths_data=Array.from({length:2000},(_,i)=>Array.from({length:61},(_,j)=>j?Math.floor(i/100)-5:1000))
      }
      return json(r)
    }
    const data=carteira(p,vazia)
    return json(data??{},data?200:404)
  }
  if(req.method!=='GET' || porta===3698) return json({},405)
  if(!['/','/carteira','/simulacao','/conta','/avisos','/verificar-whatsapp','/conectar/exemplo-conectar','/conectar/exemplo-expirado'].includes(path) && !/^\/(?:_nuxt|icons|fonts|images|logos|assets)\//.test(path) && !/\.(?:ico|woff2|svg|webp|png|jpg)$/.test(path))return json({demo:'Rota fora desta demonstração.'},404)
  const cookie='nu:token=teste-'+(banco?'vazia':'normal')+'; nu:name=Marina; redentia_consent=1.denied'
  const alvo=Number(process.env.PORTA_ARQUIVO?readFileSync(process.env.PORTA_ARQUIVO,'utf8'):process.env.PORTA_NUXT)
  const r=await fetch('http://127.0.0.1:'+alvo+path+u.search,{headers:{cookie},redirect:'manual'})
  const mime=r.headers.get('content-type')||'application/octet-stream'
  res.setHeader('Content-Type',mime)
  res.statusCode=r.status
  if(!mime.includes('text/html'))return res.end(Buffer.from(await r.arrayBuffer()))
  const html=await r.text()
  res.end(html.replace('<head>','<head><script>Object.defineProperty(document,"cookie",{value:'+JSON.stringify(cookie)+',writable:true})</script><script src="/demo.js"></script>'))
}
for(const port of [3696,3697,3698]) http.createServer((req,res)=>atender(req,res,port).catch(e=>{
  console.warn(e.name,e.message.slice(0,120))
  res.statusCode=500
  res.end()
})).listen(port,host)
