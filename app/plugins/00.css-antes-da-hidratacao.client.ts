/**
 * A hidratação espera os .css da página (auditoria 17/12/2026, N2, risco R7).
 *
 * O CSS embutido em cada resposta é podado (server/plugins/css-embutido-podado.ts):
 * sai do <style> a regra que não casa com o HTML servido (menu aberto, painel,
 * passo seguinte). Ela continua no .css do componente, que o HTML pede sem
 * bloquear a pintura (`media="print"` + `onload`, server/utils/css-sem-bloquear.ts).
 * O Vite não espera esses arquivos ao carregar o chunk, porque o <link> já está
 * no documento. Sem esta espera, a página podia hidratar, a pessoa abrir um menu
 * e o menu aparecer sem estilo até o .css chegar.
 *
 * Os .css saem no <head>, antes do JS, e são pequenos: na carga normal já
 * chegaram quando a hidratação começa e a espera é zero. A pintura não espera
 * nada (o CSS embutido cobre a primeira dobra). Arquivo que falha libera.
 */
import { esperarFolhas, folhasPendentes, TETO_DA_ESPERA_MS } from '~/utils/folhasDeEstilo'

export default defineNuxtPlugin({
  name: 'css-antes-da-hidratacao',
  enforce: 'pre',
  async setup(nuxtApp) {
    if (!nuxtApp.isHydrating) return
    // Só as folhas com regras podadas nesta resposta (data-espera), teto de 3 s.
    const pendentes = folhasPendentes(document)
    if (pendentes.length) await esperarFolhas(pendentes, Number(useRuntimeConfig().public.cssEsperaMs) || TETO_DA_ESPERA_MS)
  },
})
