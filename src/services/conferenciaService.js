
const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')

export async function requisicao(caminho, opcoes = {}) {
  const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')
  const token = localStorage.getItem('token')

  let resposta

  try {
    resposta = await fetch(`${apiUrl}${caminho}`, {
      ...opcoes,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(typeof opcoes.body === 'string'
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...opcoes.headers,
      },
    })
  } catch (erro) {
    console.error('Falha de conexão com a API:', erro)

    throw new Error(
      'Não foi possível conectar à API. Verifique sua conexão e tente novamente.'
    )
  }

  const texto = await resposta.text()

  let dados = null

  if (texto) {
    try {
      dados = JSON.parse(texto)
    } catch {
      dados = texto
    }
  }

  if (!resposta.ok) {
    console.error('Erro retornado pela API:', {
      status: resposta.status,
      dados,
    })

    const mensagem =
      (typeof dados === 'object' && dados !== null && (
        dados.detail ||
        dados.message ||
        dados.mensagem ||
        dados.error ||
        dados.erro ||
        dados.title
      )) ||
      (typeof dados === 'string' ? dados : null) ||
      `A operação falhou (HTTP ${resposta.status}).`

    const erro = new Error(mensagem)
    erro.status = resposta.status
    erro.dados = dados

    throw erro
  }

  return dados
}

export const conferenciaService = {

  listar() {
    return requisicao('/api/conferencias')
  },

  buscarPorId(id) {
    return requisicao(`/api/conferencias/${id}`)
  },

  listarItens(id) {
    return requisicao(`/api/conferencias/${id}/itens`)
  },

  gerarCodigo(id) {
    return requisicao(
      `/api/conferencias/${id}/codigo-vinculacao`,
      { method: 'POST' }
    )
  },

}
