// Antes de iniciar o roteador e os scripts de medição, retire o segredo do endereço.
// Só a página de destino pode pegar o fragmento, uma vez, na própria aba.
export default defineNuxtPlugin({
  name: 'link-whatsapp',
  order: -30,
  setup() {
    const rota = location.pathname
    let chave = ''
    if (/^\/(verificar|checkout)-whatsapp$/.test(rota) && location.hash) {
      chave = location.hash.slice(1)
      history.replaceState(history.state, '', rota)
    }
    return { provide: { retirarLinkWhatsapp(destino: string) {
      const valor = destino === rota ? chave : ''
      chave = ''
      return valor
    } } }
  },
})
