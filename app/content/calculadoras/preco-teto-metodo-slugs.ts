/**
 * Só os slugs das páginas /calculadora/preco-teto/{metodo}. O middleware do
 * definePageMeta de [metodo].vue sobe para o routes.mjs, que vive no chunk de
 * entrada de TODAS as páginas: importar o conteúdo inteiro (preco-teto-metodos.ts)
 * dali punha o texto dos cinco métodos no JS inicial do site todo.
 * A lista tem de bater com Object.keys(PRECO_TETO_METODOS), na mesma ordem
 * (tests/preco-teto-metodo-slugs.test.ts). Auditoria #85.
 */
export const PRECO_TETO_METODO_SLUGS: readonly string[] = ['bazin', 'graham', 'pl-setorial', 'valor-patrimonial', 'projetivo']
