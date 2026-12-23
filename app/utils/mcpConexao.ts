/** O endereço do servidor MCP da Aportou: o mesmo da /mcp e do llms.txt. */
export const MCP_ENDPOINT = 'https://redentia-api.saraivada.com/mcp'

/**
 * O link oficial do Claude que abre a janela de conector com o nome e o
 * endereço preenchidos; a pessoa confere e confirma lá dentro. Conferido em
 * 23/12/2026: claude.com/docs/connectors/building/directory-vs-custom.
 * A chave nunca entra aqui: ela só é colada na página de autorização.
 */
export function linkConectorClaude(nome: string): string {
  const campos = new URLSearchParams({ modal: 'add-custom-connector', connectorName: nome, connectorUrl: MCP_ENDPOINT })
  return `https://claude.ai/customize/connectors?${campos}`
}
