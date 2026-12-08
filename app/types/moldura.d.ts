// O que uma página declara para a moldura nova (07/12/2026; layouts/default.vue
// e docs/aportou/moldura-nova.md): definePageMeta({ azul: true }). O que ela
// oferece à conversa vai no cliente, por useChatDaPagina (08/12/2026).
declare module '#app' {
  interface PageMeta {
    /** a página abre com o NuAzul: no celular o topo fino vai por cima dele, em branco */
    azul?: boolean
    /** o rodapé (08/12/2026): 'enxuto' só a linha legal; false nenhum; sem declarar, vale a rota (utils/rodape.ts) */
    rodape?: 'completo' | 'enxuto' | false
  }
}
declare module 'vue-router' {
  interface RouteMeta {
    azul?: boolean
    rodape?: 'completo' | 'enxuto' | false
  }
}
export {}
