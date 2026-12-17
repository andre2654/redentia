export function marcaInstituicao(nome: string) {
  const banco = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return banco.match(/\b(nubank|itau|bradesco|santander|inter)\b/)?.[1]
}
