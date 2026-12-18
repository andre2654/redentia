/**
 * A tese que a tela mostra, sem nunca quebrar na troca de forma (revisão da leva 2c, M2).
 *
 * A chave do useAsyncData da tese muda quando a pessoa entra ou sai da conta sem recarregar
 * (utils/teseDoVisitante). Se a nova leitura falha (503, 404, rede), o Nuxt zera `data` da
 * chave nova; a página, que lia `data.value!`, quebrava no render. Aqui:
 *
 * - a tela fica com a última tese boa enquanto a nova não chega ou quando ela falha;
 * - entrou na conta e a leitura completa falhou: a tela continua na forma do visitante (a
 *   página só abre com a completa) e tenta de novo sozinha, com espera crescente e teto;
 * - saiu da conta: a forma completa sai da tela NA HORA (vira a do visitante, cortada aqui
 *   mesmo, sem esperar a rede) e `esquecerCompleta` a apaga da memória do Nuxt, mesmo que a
 *   releitura falhe.
 *
 * Só Vue (sem Nuxt), para o teste exercitar o comportamento.
 */
import { getCurrentScope, onScopeDispose, shallowRef, watch } from 'vue'
import type { Ref, ShallowRef } from 'vue'
import type { TesePayload } from '~/types/tese'
import { teseDoVisitante } from './teseDoVisitante.ts'

/**
 * O handler da leitura da tese (revisão da leva 2c, B1): a forma (completa ou do visitante)
 * é decidida no COMEÇO, junto da chave, e não pelo estado depois do `await`. Assim uma troca
 * de conta no meio da leitura nunca guarda uma forma sob a chave da outra.
 */
export function lerTeseNaForma(forma: () => 'completa' | 'visitante', carregar: () => Promise<TesePayload>) {
  return async (): Promise<TesePayload> => {
    const f = forma()
    const tese = await carregar()
    return f === 'completa' ? tese : teseDoVisitante(tese)
  }
}

/** esperas entre as novas tentativas da forma completa (crescentes; depois da última, para) */
export const ESPERAS_DA_TESE_COMPLETA_MS = [2_000, 4_000, 8_000, 16_000, 32_000] as const

export interface TeseNaTelaOpcoes {
  /** a tese da chave atual (undefined enquanto não há ou depois de uma falha) */
  fonte: Readonly<Ref<TesePayload | null | undefined>>
  /** a pessoa tem conta (a sessão) */
  comConta: Readonly<Ref<boolean>>
  /** o erro da leitura da chave atual */
  falha: Readonly<Ref<unknown>>
  /** lê de novo a chave atual */
  tentarDeNovo: () => unknown
  /** apaga a forma completa da memória do cliente (payload e entrada do useAsyncData) */
  esquecerCompleta: () => void
  esperas?: readonly number[]
  agendar?: (fn: () => unknown, ms: number) => () => void
}

const agendarPadrao = (fn: () => unknown, ms: number) => {
  const t = setTimeout(fn, ms)
  return () => clearTimeout(t)
}

export function teseNaTela(o: TeseNaTelaOpcoes): Readonly<ShallowRef<TesePayload | undefined>> {
  const esperas = o.esperas ?? ESPERAS_DA_TESE_COMPLETA_MS
  const agendar = o.agendar ?? agendarPadrao
  // sem conta, nunca a forma completa na tela (nem uma que chegue atrasada)
  const naForma = (t: TesePayload) => (!o.comConta.value && !t.paraVisitante ? teseDoVisitante(t) : t)

  const tela = shallowRef<TesePayload | undefined>(o.fonte.value ? naForma(o.fonte.value) : undefined)
  let tentativas = 0
  let cancelar: (() => void) | null = null
  const parar = () => {
    cancelar?.()
    cancelar = null
  }

  watch(o.fonte, (t) => {
    if (!t) return // falhou ou ainda não chegou: fica a última boa
    tela.value = naForma(t)
    if (!t.paraVisitante) {
      tentativas = 0
      parar()
    }
  }, { flush: 'sync' })

  watch(o.comConta, (c) => {
    parar()
    tentativas = 0
    if (c) return // a chave nova busca a forma completa
    if (tela.value && !tela.value.paraVisitante) tela.value = teseDoVisitante(tela.value)
    o.esquecerCompleta()
  }, { flush: 'sync' })

  // só quem tem conta e ficou na forma do visitante tenta de novo (a falha da leitura do
  // visitante não precisa: a forma dele já está na tela, cortada aqui)
  const proxima = () => {
    if (!o.falha.value || !o.comConta.value || !tela.value?.paraVisitante || cancelar) return
    if (tentativas >= esperas.length) return
    const ms = esperas[tentativas++]!
    cancelar = agendar(async () => {
      cancelar = null
      if (!o.comConta.value) return
      await o.tentarDeNovo()
      proxima() // o mesmo erro pode voltar no mesmo objeto: não depende do vigia
    }, ms)
  }
  watch(o.falha, proxima, { flush: 'sync' })

  if (getCurrentScope()) onScopeDispose(parar)
  return tela
}
