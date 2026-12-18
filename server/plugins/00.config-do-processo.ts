/**
 * O `useRuntimeConfig(event)` do Nitro 2 clona a configuração inteira e
 * reaplica as variáveis de ambiente a CADA evento (cada página e cada
 * `$fetch('/api/...')` interno do SSR): para cada chave, converte o nome em
 * SNAKE_CASE caractere a caractere e lê `process.env` duas vezes. No perfil de
 * CPU isso foi 8,6 % do tempo ativo do servidor.
 *
 * O ambiente não muda depois da partida do processo. A configuração com o
 * ambiente aplicado já existe (`useRuntimeConfig()` sem evento, a cópia
 * congelada que o Nitro monta uma vez). Cada evento continua recebendo uma
 * cópia própria e mutável, como antes, só que sem refazer a conversão.
 */
export default defineNitroPlugin((nitroApp) => {
  const comAmbiente = JSON.stringify(useRuntimeConfig())
  nitroApp.hooks.hook('request', (event) => {
    const nitro = (event.context.nitro ||= { errors: [] })
    nitro.runtimeConfig ||= JSON.parse(comAmbiente)
  })
})
