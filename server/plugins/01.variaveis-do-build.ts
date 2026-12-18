/**
 * Boot: variável que vale do build e chegou diferente no ambiente da função (revisão final do
 * front, B4/B7). O servidor segue o build (server/utils/variaveis-do-build.ts); o aviso é para
 * ninguém achar que ligou ou desligou alguma coisa só mudando o ambiente.
 */
import { divergenciasDoBuild } from '../utils/variaveis-do-build'

export default defineNitroPlugin(() => {
  const d = divergenciasDoBuild(process.env)
  if (d.length) console.error(`[aportou] variável de build diferente no runtime; vale a do build (refaça o deploy para mudar): ${d.join('; ')}`)
})
