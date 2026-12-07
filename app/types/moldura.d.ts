// O que uma página declara para a moldura nova (07/12/2026; layouts/default.vue
// e docs/aportou/moldura-nova.md): definePageMeta({ azul: true, conversaPropria: true }).
declare module '#app' {
  interface PageMeta {
    /** a página abre com o NuAzul: no celular o topo fino vai por cima dele, em branco */
    azul?: boolean
    /** a página põe a própria NuConversa; sem isso a moldura põe uma de reserva antes do rodapé */
    conversaPropria?: boolean
  }
}
declare module 'vue-router' {
  interface RouteMeta {
    azul?: boolean
    conversaPropria?: boolean
  }
}
export {}
