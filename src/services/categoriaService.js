
import { requisicao } from './conferenciaService'

const caminho = '/api/categorias-patrimonio'

export const categoriaService = {
  listar() {
    return requisicao(caminho)
  },

  criar(dados) {
    return requisicao(caminho, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    })
  },

  atualizar(id, dados) {
    return requisicao(`${caminho}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    })
  },

  desativar(id) {
    return requisicao(`${caminho}/${id}/desativar`, {
      method: 'PATCH',
    })
  },

  reativar(id) {
    return requisicao(`${caminho}/${id}/reativar`, {
      method: 'PATCH',
    })
  },
}
