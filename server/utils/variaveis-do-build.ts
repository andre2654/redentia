/**
 * Variáveis que valem do BUILD (revisão final do front, B4 e B7): o que elas ligam sai no
 * bundle do cliente (vite.define) ou nas rotas da Vercel, então o servidor lê o MESMO valor,
 * gravado no build por `nitro.replace`, e nunca o ambiente da função. Se o ambiente da função
 * disser outra coisa, o boot avisa em voz alta (server/plugins/01.variaveis-do-build.ts).
 */
declare const __APORTOU_HOME_NA_BORDA__: boolean | undefined
declare const __APORTOU_LOGOS_PELO_DOMINIO__: boolean | undefined

export interface ValoresDoBuild { APORTOU_HOME_NA_BORDA: boolean; APORTOU_LOGOS_PELO_DOMINIO: boolean }

/** Os valores do build; fora do bundle (teste), desligados. */
export function valoresDoBuild(): ValoresDoBuild {
  return {
    APORTOU_HOME_NA_BORDA: typeof __APORTOU_HOME_NA_BORDA__ !== 'undefined' && __APORTOU_HOME_NA_BORDA__ === true,
    APORTOU_LOGOS_PELO_DOMINIO: typeof __APORTOU_LOGOS_PELO_DOMINIO__ !== 'undefined' && __APORTOU_LOGOS_PELO_DOMINIO__ === true,
  }
}

/** As variáveis presentes no ambiente da função que dizem outra coisa que o build. */
export function divergenciasDoBuild(env: Record<string, string | undefined>, doBuild: Partial<ValoresDoBuild> = valoresDoBuild()): string[] {
  return Object.entries(doBuild)
    .filter(([nome, valor]) => env[nome] !== undefined && (env[nome] === '1') !== valor)
    .map(([nome, valor]) => `${nome}: build=${valor ? '1' : 'desligada'}, função=${JSON.stringify(env[nome])}`)
}
