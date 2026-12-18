import type { GuideDoc, GuideMeta, GuideTag } from '~/types/guias'
import { GUIDES as cards, FEATURED_GUIDE as destaque } from '#build/biblioteca/guias-cartoes'

export const GUIDES = cards as GuideMeta[]
export const FEATURED_GUIDE = destaque as Pick<GuideDoc, 'slug' | 'title' | 'tag' | 'minutes'>

/** Destino real de um card do hub (null = sem página → "Em breve"). */
export function guideCardTo(meta: GuideMeta): string | null {
  if (meta.slug) return `/guias/${meta.slug}`
  return meta.href ?? null
}

/**
 * Resolve os cards de "Continue lendo." de um doc. Guia sem página aponta pro
 * hub (comportamento exato do mock, que linka os relacionados pra listagem).
 */
export function relatedGuideCards(doc: GuideDoc): { title: string; tag: GuideTag; minutes: number; to: string }[] {
  const byTitle = new Map(GUIDES.map((g) => [g.title, g]))
  return doc.related
    .map((title) => byTitle.get(title))
    .filter((g): g is GuideMeta => !!g)
    .map((g) => ({ title: g.title, tag: g.tag, minutes: g.minutes, to: guideCardTo(g) ?? '/guias' }))
}
