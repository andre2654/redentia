/** GET /api/busca/cripto — o /crypto?limit=100 projetado para a busca (server/utils/busca-catalogo.ts). */
import { projetarCripto } from '../../utils/busca-catalogo.ts'
import { lerDoBackendParaBusca } from '../../utils/busca-catalogo-ler.ts'

export default defineEventHandler(event => lerDoBackendParaBusca(event, '/crypto?limit=100', projetarCripto))
