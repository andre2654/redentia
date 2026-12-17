// Inserido só pelo servidor de homologação. Nenhum dado de conta ou chave real.
(() => {
  const banco = location.port === '3697'
  const aba = crypto.randomUUID()
  localStorage.setItem('nu:converse:visto', Date.now())
  if (!sessionStorage.getItem('redentia:valores-visiveis')) sessionStorage.setItem('redentia:valores-visiveis','1')
  const original = window.fetch.bind(window)
  let modo = ''
  window.fetch = (arg, opts={}) => {
    const url = new URL(arg.url || arg, location.href)
    if (url.origin !== location.origin) return Promise.reject(new Error('Demonstração local'))
    if (!url.pathname.startsWith('/api/')) return original(arg, opts)
    const headers = new Headers(opts.headers || arg.headers)
    headers.set('X-Aba-Demo',aba)
    if (modo && /\/(stream|run|connections)$/.test(url.pathname) && opts.method?.toUpperCase()==='POST') {
      headers.set('X-Modo-Demo',modo)
      modo=''
      atualizar()
    }
    return original(arg,{...opts,headers})
  }
  const painel=document.createElement('dialog')
  const selo=document.createElement('button')
  function atualizar(){ selo.textContent=modo?'Demo · '+modo:'Demonstração' }
  function fechar(){painel.close()}
  function exibir(conteudo){
    painel.innerHTML='<div class="demo-folha"><header>Dados simulados<button aria-label="Fechar demonstração" type="button">×</button></header>'+conteudo+'</div>'
    painel.querySelector('header button').onclick=fechar
    if (!painel.open) painel.showModal()
    painel.scrollTop=0
  }
  const opcoes=banco?[['vazio','Conta sem investimentos']]:[['falha','Falha no cálculo'],['parcial','Resultado incompleto'],['interromper','Resposta interrompida']]
  selo.onclick=()=>{
    exibir('<h2>Homologação visual</h2><p>Ambiente local. Respostas pré-escritas e instituições de exemplo. Use apenas dados fictícios.</p><nav><a href="http://127.0.0.1:3696/simulacao">Simulação</a><a href="http://127.0.0.1:3696/carteira?chat=1">Conversa</a><a href="http://127.0.0.1:3697/carteira">Primeira conexão</a></nav><p>Na próxima tentativa</p>'+[...opcoes,['','Fluxo normal']].map(([v,t])=>'<button data-modo="'+v+'">'+t+(modo===v?' ✓':'')+'</button>').join(''))
    painel.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>{modo=b.dataset.modo;atualizar();fechar()})
  }
  addEventListener('DOMContentLoaded',()=>{
    const css=document.createElement('style')
    css.textContent=`
    #selo-demo {position:fixed;z-index:2147483646;top:0;left:0;font:600 10px/14px var(--nu-font);letter-spacing:.01em;background:#213c86;color:white;border:0;padding:1px 9px;border-radius:0 0 8px;cursor:pointer}
    #demo-local {padding:0;color:#121725;background:#f8f6f2;width:min(430px,calc(100vw - 24px));max-height:92dvh;margin:auto;border:0;border-radius:20px;font:400 16px/1.5 var(--nu-font);overscroll-behavior:contain}
    #demo-local::backdrop {background:#07133170;backdrop-filter:blur(6px)}
    #demo-local .demo-folha{padding:16px 24px 24px}
    #demo-local header{display:flex;align-items:center;justify-content:space-between;font-size:14px;color:#555d69}
    #demo-local h2{font:300 38px/1.04 var(--nu-hn-serifa);letter-spacing:-.04em;margin:16px 0}
    #demo-local p{margin:12px 0;color:#50525c}
    #demo-local :is(a,button){display:flex;align-items:center;gap:14px;min-height:49px;text-decoration:none;background:transparent;color:inherit;border:none;border-bottom:1px solid #1417241a;font:500 16px var(--nu-font);text-align:left;width:100%;cursor:pointer}
    #demo-local header button{width:44px;justify-content:center;font-size:26px;border:0}
    #demo-local :is(a,button):hover{color:#244cd3}
    #demo-local :is(a,button):not(header button)::after{content:'→';margin-left:auto}
    #demo-local img{border-radius:50%;width:32px}
    #demo-local .demo-avancar {background:#1f49df;color:white;border-radius:32px;padding:0 20px;margin:24px 0 6px}
    @media print{#selo-demo,#demo-local{display:none!important}}
    `
    document.head.append(css)
    painel.id='demo-local'
    painel.setAttribute('aria-label','Demonstração local')
    selo.id='selo-demo'
    atualizar()
    document.body.append(selo,painel)
    document.addEventListener('click',e=>{
      const a=e.target.closest('a')
      if (a && a.origin!==location.origin && !painel.contains(a)) {e.preventDefault(); e.stopImmediatePropagation();selo.click()}
    },true)
  })
  if (!banco) return
  window.MalvoConnect={init(o){
    const bancos=['Nubank','Banco Itaú','Inter','Bradesco']
    let terminou=false
    painel.onclose=()=>{if(!terminou)o.onClose(); painel.onclose=null}
    function escolher(){
      exibir('<h2>Escolha a instituição</h2><p>Esta é uma simulação. Nenhum banco será acessado.</p>'+bancos.map((nome,i)=>'<button data-banco="'+i+'"><img alt="" src="/icons/logo-'+['nubank','itau','inter','bradesco'][i]+'.webp">'+nome+'</button>').join(''))
      painel.querySelectorAll('[data-banco]').forEach(b=>b.onclick=()=>{
        const nome=bancos[Number(b.dataset.banco)]
        exibir('<h2>De volta do banco</h2><p>Na conexão real, você autoriza a consulta no app da instituição. Escolha o retorno que deseja visualizar para '+nome+'.</p><button class="demo-avancar">Simular autorização</button><button data-erro>Simular recusa</button><button data-voltar>Outra instituição</button>')
        painel.querySelector('[data-voltar]').onclick=escolher
        painel.querySelector('[data-erro]').onclick=()=>{o.onError();fechar()}
        painel.querySelector('.demo-avancar').onclick=()=>{terminou=true;fechar();o.onSuccess({item:{id:nome,status:'UPDATED'}})}
      })
    }
    escolher()
  }}
})()
