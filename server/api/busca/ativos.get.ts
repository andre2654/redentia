/** GET /api/busca/ativos — o /tickers-full projetado para a busca (server/utils/busca-catalogo.ts). */
import { projetarAtivos } from '../../utils/busca-catalogo.ts'
import { lerDoBackendParaBusca } from '../../utils/busca-catalogo-ler.ts'

export default defineEventHandler(event => lerDoBackendParaBusca(event, '/tickers-full', projetarAtivos))
