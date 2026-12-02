import { requisicao } from './conferenciaService'

export const patrimonioService = {

    listar() {
        return requisicao('/api/patrimonios')
    },

    buscarPorId(id) {
        return requisicao(`/api/patrimonios/${id}`)
    },

    criar(dados) {
        return requisicao('/api/patrimonios', {
            method: 'POST',
            headers: {
            'Content-Type': 'application/json',
            },
            body: JSON.stringify(dados),
        })
    },

    atualizar(id, dados) {
        return requisicao(`/api/patrimonios/${id}`, {
            method: 'PUT',
            headers: {
            'Content-Type': 'application/json',
            },
            body: JSON.stringify(dados),
        })
    },
}
