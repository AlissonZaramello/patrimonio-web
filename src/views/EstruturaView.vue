<template>

  <div class="estrutura-page">
    <section class="estrutura-card">
      <div class="barra-abas">
        <div class="abas" role="tablist" aria-label="Áreas de gerenciamento">
          <button role="tab" :aria-selected="aba === 'blocos'" :class="{ ativa: aba === 'blocos' }" @click="mudarAba('blocos')">Blocos</button>
          <button role="tab" :aria-selected="aba === 'salas'" :class="{ ativa: aba === 'salas' }" @click="mudarAba('salas')">Salas</button>
          <button role="tab" :aria-selected="aba === 'atribuicoes'" :class="{ ativa: aba === 'atribuicoes' }" @click="mudarAba('atribuicoes')">Atribuições</button>
        </div>
        <button type="button" class="btn-secundario btn-atualizar" :disabled="carregando" @click="carregar">
          {{ carregando ? 'Atualizando...' : 'Atualizar' }}
        </button>
      </div>

      <p v-if="erro" class="alerta erro" role="alert">{{ erro }}</p>
      <p v-if="sucesso" class="alerta sucesso" role="status">{{ sucesso }}</p>

      <template v-if="aba !== 'atribuicoes'">
        <div class="lista-topo">
          <input v-model="pesquisa" type="search" :placeholder="aba === 'blocos' ? 'Pesquisar blocos...' : 'Pesquisar salas ou blocos...'" aria-label="Pesquisar registros" />
          <button class="btn-primario" @click="abrirCadastro">{{ aba === 'blocos' ? '+ Novo bloco' : '+ Nova sala' }}</button>
        </div>
        <div class="tabela-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Nome</th>
                <th v-if="aba === 'salas'">Bloco</th>
                <th>Situação</th><th class="acoes-coluna">Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in registros" :key="item.id">
                <td>{{ item.codigo }}</td>
                <td>{{ item.nome }}</td>
                <td v-if="aba === 'salas'">{{ blocoDaSala(item)?.nome || 'Não informado' }}</td>
                <td><span class="situacao" :class="item.ativo === true ? 'ativo' : 'inativo'">{{ item.ativo === true ? 'Ativo' : 'Inativo' }}</span></td>
                <td class="acoes-coluna">
                  <button type="button" class="btn-menu-acoes":aria-expanded="menuEstruturaAberto === item.id":aria-label="`Ações de ${item.nome}`" @click.stop="alternarMenuEstrutura(item, $event)">
                    ⋮
                  </button>
                </td>
              </tr>
              <tr v-if="!carregando && !registros.length"><td :colspan="aba === 'salas' ? 5 : 4" class="sem-registros">Nenhum registro encontrado.</td></tr>
            </tbody>
          </table>
        </div>
        <p class="contador">{{ registros.length }} registro(s) exibido(s)</p>
      </template>

      <template v-else>
        <div class="lista-topo">
          <input v-model="pesquisa" type="search" placeholder="Pesquisar funcionário ou local..."/>
          <div class="grupo-filtro">
            <label for="ordenacao-atribuicoes">Ordenar por:</label>

            <select v-model="ordenacaoAtribuicoes" class="select-ordenacao" aria-label="Ordenar atribuições">
              <option value="nome-asc">Nome: A → Z</option>
              <option value="nome-desc">Nome: Z → A</option>
              <option value="local">Local: A → Z</option>
              <option value="situacao">Situação: ativas primeiro</option>
            </select>
          </div>
          <button type="button" class="btn-primario" @click="abrirCadastroAtribuicao"> + Nova atribuição </button>
        </div>

        <div class="tabela-scroll">
          <table>
            <thead>
              <tr>
                <th>Funcionário</th>
                <th>Tipo</th>
                <th>Local</th>
                <th>Situação</th>
                <th>Data de atribuição</th>
                <th class="acoes-coluna">Ações</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="atribuicao in atribuicoesFiltradas":key="atribuicao.id">

                <td>{{ atribuicao.nomeUsuario }}</td>
                <td>{{ atribuicao.salaId ? 'Sala' : 'Bloco' }}</td>
                <td>{{ atribuicao.salaId ? atribuicao.nomeSala : atribuicao.nomeBloco}}</td>
                <td>
                  <span class="situacao":class="atribuicao.ativo ? 'ativo' : 'inativo'"> {{ atribuicao.ativo ? 'Ativa' : 'Inativa' }} </span>
                </td>

                <td class="coluna-data"> {{ formatarDataAtribuicao(atribuicao.criadoEm) }} </td>
                
                <td class="acoes-coluna">
                  <button type="button" class="btn-menu-acoes":aria-expanded="menuAtribuicaoAberto === atribuicao.id" aria-label="Opções da atribuição" @click.stop="alternarMenuAtribuicao(atribuicao.id, $event)">
                    ⋮
                  </button>
                </td>

              </tr>

              <tr v-if="!carregando && !atribuicoesFiltradas.length">
                <td colspan="5" class="sem-registros">Nenhuma atribuição encontrada.</td>
              </tr>

            </tbody>
          </table>
        </div>

        <p class="contador"> {{ atribuicoesFiltradas.length }} atribuição(ões) exibida(s) </p>
      </template>
    </section>

    <div v-if="modalAberto" class="modal-fundo" @click.self="fecharModal">
      <section class="modal" role="dialog" aria-modal="true" :aria-label="modoEdicao ? 'Editar registro' : 'Cadastrar registro'">
        <h3>{{ modoEdicao ? 'Editar' : 'Cadastrar' }} {{ aba === 'blocos' ? 'bloco' : 'sala' }}</h3>
        <form @submit.prevent="salvar">
          <label for="estrutura-codigo">Código *</label>
          <input id="estrutura-codigo" v-model="formulario.codigo" maxlength="50" required />
          <label for="estrutura-nome">Nome *</label>
          <input id="estrutura-nome" v-model="formulario.nome" maxlength="150" required />
          <template v-if="aba === 'blocos'">
            <label for="estrutura-descricao">Descrição</label>
            <textarea id="estrutura-descricao" v-model="formulario.descricao" maxlength="500" rows="3"></textarea>
          </template>
          <template v-else>
            <label for="estrutura-bloco">Bloco *</label>
            <select id="estrutura-bloco" v-model="formulario.blocoId" :disabled="modoEdicao" required>
              <option value="">Selecione um bloco</option>
              <option v-for="bloco in blocosAtivos" :key="bloco.id" :value="bloco.id">{{ bloco.codigo }} — {{ bloco.nome }}</option>
            </select>
            <small v-if="modoEdicao">A transferência para outro bloco ainda não é permitida pelo backend.</small>
          </template>
          <div class="modal-acoes">
            <button type="button" class="btn-secundario" :disabled="salvando" @click="fecharModal">Cancelar</button>
            <button type="submit" class="btn-primario" :disabled="salvando">{{ salvando ? 'Salvando...' : 'Salvar' }}</button>
          </div>
        </form>
      </section>
    </div>

    <div v-if="modalAtribuicaoAberto" class="modal-fundo" @click.self="fecharModalAtribuicao">
      <section class="modal" role="dialog" aria-modal="true" aria-label="Nova atribuição de responsabilidade">
        <h3>Nova atribuição de responsabilidade</h3>

        <form @submit.prevent="salvarAtribuicao">
          <p v-if="erro" class="alerta erro"> {{ erro }} </p>

          <label for="atribuicao-funcionario"> Funcionário * </label>

          <select id="atribuicao-funcionario" v-model="formularioAtribuicao.usuarioId":disabled="carregandoFuncionarios" required>
            <option value="">Selecione um funcionário</option>

            <option v-for="funcionario in funcionarios" :key="funcionario.id" :value="funcionario.id">
              {{ funcionario.nome }}
            </option>
          </select>

          <label for="atribuicao-tipo"> Tipo de atribuição * </label>

          <select id="atribuicao-tipo" v-model="formularioAtribuicao.tipo" @change="formularioAtribuicao.blocoId = ''; formularioAtribuicao.salaId = '' ">
            <option value="bloco">Bloco inteiro</option>
            <option value="sala">Sala específica</option>
          </select>

          <template v-if="formularioAtribuicao.tipo === 'bloco'">
            <label for="atribuicao-bloco">Bloco *</label>

            <select id="atribuicao-bloco" v-model="formularioAtribuicao.blocoId" required>
              <option value="">Selecione um bloco</option>

              <option v-for="bloco in blocosAtivos":key="bloco.id":value="bloco.id"> {{ bloco.codigo }} — {{ bloco.nome }} </option>
            </select>
          </template>

          <template v-else>
            <label for="atribuicao-bloco-filtro"> Bloco * </label>

            <select id="atribuicao-bloco-filtro" v-model="formularioAtribuicao.blocoFiltroId" required @change="limparSalaSelecionada">
              <option value="">Selecione um bloco</option>

              <option v-for="bloco in blocosAtivos":key="bloco.id":value="bloco.id">
                {{ bloco.codigo }} — {{ bloco.nome }}
              </option>
            </select>

            <label for="atribuicao-sala"> Sala * </label>

            <select id="atribuicao-sala" v-model="formularioAtribuicao.salaId":disabled="!formularioAtribuicao.blocoFiltroId" required>
              <option value=""> {{formularioAtribuicao.blocoFiltroId ? 'Selecione uma sala' : 'Selecione primeiro o bloco'}} </option>

              <option v-for="sala in salasDoBlocoSelecionado":key="sala.id":value="sala.id"> {{ sala.codigo }} — {{ sala.nome }} </option>
            </select>

            <small v-if=" formularioAtribuicao.blocoFiltroId && !salasDoBlocoSelecionado.length"> Nenhuma sala ativa encontrada neste bloco. </small>
          </template>

          <div class="modal-acoes">
            <button type="button" class="btn-secundario":disabled="salvando" @click="fecharModalAtribuicao">Cancelar</button>

            <button type="submit" class="btn-primario":disabled="salvando || carregandoFuncionarios || !funcionarios.length"> {{ salvando ? 'Salvando...' : 'Cadastrar atribuição' }} </button>
          </div>
        </form>
      </section>
    </div>
    
    <div v-if="modalTransferenciaAberto" class="modal-fundo" @click.self="fecharModalTransferencia">
      <section class="modal" role="dialog" aria-modal="true" aria-label="Transferir responsabilidade">
        <h3>Transferir responsabilidade</h3>

        <form @submit.prevent="confirmarTransferencia">
          <p>
            <strong>Responsável atual:</strong>
            {{ atribuicaoTransferencia?.nomeUsuario }}
          </p>

          <p>
            <strong>Local:</strong>
            {{ atribuicaoTransferencia?.nomeSala || atribuicaoTransferencia?.nomeBloco }}
          </p>

          <p v-if="erroTransferencia" class="alerta erro">
            {{ erroTransferencia }}
          </p>

          <label for="novo-responsavel">
            Novo responsável *
          </label>

          <select id="novo-responsavel" v-model="novoResponsavelId" required>
            <option value="">Selecione um funcionário</option>

            <option v-for="funcionario in funcionarios.filter(f => f.id !== atribuicaoTransferencia?.usuarioId)":key="funcionario.id":value="funcionario.id">
              {{ funcionario.nome }}
            </option>
          </select>

          <div class="modal-acoes">
            <button type="button" class="btn-secundario":disabled="transferindoResponsabilidade" @click="fecharModalTransferencia">
              Cancelar
            </button>

            <button type="submit" class="btn-primario":disabled="transferindoResponsabilidade || !novoResponsavelId">
              {{ transferindoResponsabilidade ? 'Transferindo...' : 'Confirmar transferência' }}
            </button>
          </div>
        </form>
      </section>
    </div>

    <div v-if="modalDesativacaoAberto" class="modal-fundo" @click.self="fecharModalDesativacao">
      <section class="modal modal-confirmacao" role="alertdialog" aria-modal="true" aria-labelledby="titulo-desativacao">
        <div class="confirmacao-icone">
          <span>!</span>
        </div>

        <h3 id="titulo-desativacao">
          Desativar atribuição?
        </h3>

        <p class="confirmacao-descricao">
          Deseja realmente encerrar a responsabilidade de
          <strong>
            {{ atribuicaoParaDesativar?.nomeUsuario }}
          </strong>
          pelo local
          <strong>
            {{ atribuicaoParaDesativar?.nomeSala || atribuicaoParaDesativar?.nomeBloco }}
          </strong>?
        </p>

        <p class="confirmacao-aviso">
          A atribuição será desativada, mas permanecerá registrada no histórico.
        </p>

        <p v-if="erroDesativacao" class="alerta erro"> {{ erroDesativacao }} </p>

        <div class="modal-acoes">
          <button type="button" class="btn-secundario":disabled="desativandoAtribuicao" @click="fecharModalDesativacao">
            Cancelar
          </button>

          <button type="button" class="btn-confirmar-desativacao":disabled="desativandoAtribuicao" @click="confirmarDesativacao">
            {{ desativandoAtribuicao ? 'Desativando...' : 'Sim, desativar' }}
          </button>
        </div>
      </section>
    </div>

    <div v-if="modalSituacaoAberto" class="modal-fundo" @click.self="fecharModalSituacao">
      <section class="modal modal-confirmacao" role="alertdialog" aria-modal="true" aria-labelledby="titulo-situacao">
        <div class="confirmacao-icone":class="{'icone-reativar': !itemAlteracaoSituacao?.ativo}">
          <span>
            {{ itemAlteracaoSituacao?.ativo ? '!' : '✓' }}
          </span>
        </div>

        <h3 id="titulo-situacao">
          {{ itemAlteracaoSituacao?.ativo ? 'Desativar' : 'Reativar' }}
          {{ tipoAlteracaoSituacao === 'blocos' ? 'bloco' : 'sala' }}?
        </h3>

        <p class="confirmacao-descricao">
          Deseja realmente
          {{ itemAlteracaoSituacao?.ativo ? 'desativar' : 'reativar' }}
          <strong>{{ itemAlteracaoSituacao?.nome }}</strong>?
        </p>

        <p v-if="itemAlteracaoSituacao?.ativo" class="confirmacao-aviso">
          O registro permanecerá no histórico.
          A desativação poderá ser impedida caso existam vínculos que precisam ser resolvidos.
        </p>

        <p v-if="erroSituacao" class="alerta erro">
          {{ erroSituacao }}
        </p>

        <div class="modal-acoes">
          <button type="button" class="btn-secundario":disabled="alterandoSituacao" @click="fecharModalSituacao">
            Cancelar
          </button>

          <button type="button":class="itemAlteracaoSituacao?.ativo ? 'btn-confirmar-desativacao' : 'btn-primario' ":disabled="alterandoSituacao" @click="confirmarAlteracaoSituacao">
            {{ alterandoSituacao ? 'Processando...' : itemAlteracaoSituacao?.ativo ? 'Sim, desativar' : 'Sim, reativar' }}
          </button>
        </div>
      </section>
    </div>

  </div>

  <Teleport to="body">
    <template v-if="menuAtribuicaoAberto">
      <div class="menu-acoes-fundo" @click="fecharMenuAtribuicao"></div>

      <div class="menu-acoes-opcoes menu-flutuante":style="{top: `${posicaoMenuAtribuicao.top}px`, left: `${posicaoMenuAtribuicao.left}px`,}">
        <template v-if="atribuicoes.find(a => a.id === menuAtribuicaoAberto)?.ativo">
          <button type="button" @click="transferirPeloMenu(atribuicoes.find(a => a.id === menuAtribuicaoAberto))">
            Transferir responsável
          </button>

          <button type="button" class="opcao-perigo" @click="desativarPeloMenu(atribuicoes.find(a => a.id === menuAtribuicaoAberto))">
            Desativar atribuição
          </button>
        </template>

        <span v-else class="opcao-inativa">
          Atribuição encerrada
        </span>
      </div>
    </template>
  </Teleport>

  <Teleport to="body">
    <template v-if="menuEstruturaAberto">
      <div class="menu-acoes-fundo" @click="fecharMenuEstrutura"></div>

      <div class="menu-acoes-opcoes menu-flutuante":style="{top: `${posicaoMenuEstrutura.top}px`, left: `${posicaoMenuEstrutura.left}px`}">
        <template v-for="item in registros.filter(registro => registro.id === menuEstruturaAberto)":key="item.id">
          <button type="button" @click="editarPeloMenu(item)">
            Editar {{ aba === 'blocos' ? 'bloco' : 'sala' }}
          </button>

          <button type="button":class="item.ativo ? 'opcao-perigo' : 'opcao-positiva'" @click="abrirModalSituacao(item)">
            {{ item.ativo ? 'Desativar' : 'Reativar' }}
          </button>
        </template>
      </div>
    </template>
  </Teleport>

</template>

<script setup>

import { computed, onMounted, reactive, ref } from 'vue'
import { requisicao } from '@/services/conferenciaService'

const aba = ref('blocos')
const blocos = ref([])
const salas = ref([])
const atribuicoes = ref([])
const funcionarios = ref([])
const carregando = ref(false)
const salvando = ref(false)
const erro = ref('')
const sucesso = ref('')
const pesquisa = ref('')
const ordenacaoAtribuicoes = ref('nome-asc')
const modalAberto = ref(false)
const modoEdicao = ref(false)
const modalAtribuicaoAberto = ref(false)
const modalTransferenciaAberto = ref(false)
const menuAtribuicaoAberto = ref(null)
const modalDesativacaoAberto = ref(false)
const menuEstruturaAberto = ref(null)
const modalSituacaoAberto = ref(false)
const itemAlteracaoSituacao = ref(null)
const tipoAlteracaoSituacao = ref('')
const alterandoSituacao = ref(false)
const erroSituacao = ref('')
const atribuicaoParaDesativar = ref(null)
const desativandoAtribuicao = ref(false)
const erroDesativacao = ref('')
const atribuicaoTransferencia = ref(null)
const novoResponsavelId = ref('')
const transferindoResponsabilidade = ref(false)
const erroTransferencia = ref('')
const carregandoFuncionarios = ref(false)
const posicaoMenuAtribuicao = ref({ top: 0, left: 0})
const posicaoMenuEstrutura = ref({top: 0, left: 0})
const formulario = reactive({ id: null, codigo: '', nome: '', descricao: '', blocoId: '' })
const formularioAtribuicao = reactive({ usuarioId: '', tipo: 'bloco', blocoId: '', blocoFiltroId: '', salaId: ''})

const blocoPorId = computed(() => new Map(blocos.value.map(b => [b.id, b])))
const blocosAtivos = computed(() => blocos.value.filter(b => b.ativo === true))
const registros = computed(() => {
  const termo = pesquisa.value.trim().toLocaleLowerCase('pt-BR')
  const origem = aba.value === 'blocos' ? blocos.value : salas.value
  return origem.filter(item => {
    const bloco = blocoDaSala(item)
    return [item.codigo, item.nome, bloco?.nome, bloco?.codigo]
      .some(valor => String(valor ?? '').toLocaleLowerCase('pt-BR').includes(termo))
  })
})

const salasDisponiveis = computed(() => {
  return salas.value
    .filter(sala => sala.ativo === true)
    .sort((a, b) =>
      String(a.nome ?? '').localeCompare(
        String(b.nome ?? ''),
        'pt-BR',
        { sensitivity: 'base' }
      )
    )
})

const salasDoBlocoSelecionado = computed(() => {
  if (!formularioAtribuicao.blocoFiltroId) {
    return []
  }

  const blocoSelecionado = blocosAtivos.value.find(
    bloco => bloco.id === formularioAtribuicao.blocoFiltroId
  )

  if (!blocoSelecionado) {
    return []
  }

  return salasDisponiveis.value.filter(sala => {
    const idBloco = sala.blocoId ?? sala.bloco?.id

    return idBloco === blocoSelecionado.id
  })
})

function limparSalaSelecionada() {
  formularioAtribuicao.salaId = ''
}

const atribuicoesFiltradas = computed(() => {
  const termo = pesquisa.value.trim().toLocaleLowerCase('pt-BR')

  const lista = atribuicoes.value.filter(atribuicao => {
    const valores = [
      atribuicao.nomeUsuario,
      atribuicao.nomeBloco,
      atribuicao.nomeSala,
    ]

    return valores.some(valor =>
      String(valor ?? '')
        .toLocaleLowerCase('pt-BR')
        .includes(termo)
    )
  })

  const comparar = (a, b) =>
    String(a ?? '').localeCompare(
      String(b ?? ''),
      'pt-BR',
      { sensitivity: 'base' }
    )

  return lista.sort((a, b) => {
    switch (ordenacaoAtribuicoes.value) {
      case 'nome-desc':
        return comparar(b.nomeUsuario, a.nomeUsuario)

      case 'local':
        return comparar(a.nomeSala || a.nomeBloco, b.nomeSala || b.nomeBloco)

      case 'situacao':
        return Number(b.ativo === true) - Number(a.ativo === true)

      case 'nome-asc':
      default:
        return comparar(a.nomeUsuario, b.nomeUsuario)
    }
  })
})

function blocoDaSala(sala) {
  const id = sala.blocoId ?? sala.bloco?.id
  if (id) return blocoPorId.value.get(id) ?? sala.bloco ?? null
  if (sala.nomeBloco) return { nome: sala.nomeBloco, codigo: sala.codigoBloco }
  return null
}

async function carregar() {
  carregando.value = true
  erro.value = ''
  try {
    const [resBlocos, resSalas, resAtribuicoes] = await Promise.all([
      requisicao('/api/blocos'),
      requisicao('/api/salas'),
      requisicao('/api/atribuicoes-responsabilidade'),
    ])
    if (!Array.isArray(resBlocos) || !Array.isArray(resSalas) || !Array.isArray(resAtribuicoes)) {

      throw new Error('Formato de resposta inesperado na API.')
    }
    blocos.value = resBlocos
    salas.value = resSalas
    atribuicoes.value = resAtribuicoes
  } catch (e) {
    erro.value = e.message || 'Não foi possível carregar a estrutura.'
  } finally {
    carregando.value = false
  }
}

function mudarAba(valor) {
  aba.value = valor
  pesquisa.value = ''
  erro.value = ''
  sucesso.value = ''
  modalAberto.value = false
  fecharMenuEstrutura()
  fecharMenuAtribuicao()
}

function abrirCadastro() {
  modoEdicao.value = false
  Object.assign(formulario, { id: null, codigo: '', nome: '', descricao: '', blocoId: '' })
  erro.value = ''
  modalAberto.value = true
}

function abrirEdicao(item) {
  modoEdicao.value = true
  Object.assign(formulario, {
    id: item.id,
    codigo: item.codigo ?? '',
    nome: item.nome ?? '',
    descricao: item.descricao ?? '',
    blocoId: item.blocoId ?? item.bloco?.id ?? '',
  })
  erro.value = ''
  modalAberto.value = true
}

function fecharModal() {
  if (!salvando.value) modalAberto.value = false
}

async function salvar() {
  if (salvando.value) return
  erro.value = ''
  sucesso.value = ''
  const tipo = aba.value
  const dados = {
    codigo: formulario.codigo.trim(),
    nome: formulario.nome.trim(),
    ...(tipo === 'blocos'
      ? { descricao: formulario.descricao.trim() || null }
      : { blocoId: formulario.blocoId }),
  }
  if (!dados.codigo || !dados.nome || (tipo === 'salas' && !dados.blocoId)) {
    erro.value = 'Preencha todos os campos obrigatórios.'
    return
  }
  salvando.value = true
  try {
    const caminho = tipo === 'blocos' ? '/api/blocos' : '/api/salas'
    await requisicao(modoEdicao.value ? `${caminho}/${formulario.id}` : caminho, {
      method: modoEdicao.value ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    })
    modalAberto.value = false
    sucesso.value = `${tipo === 'blocos' ? 'Bloco' : 'Sala'} ${modoEdicao.value ? 'atualizado(a)' : 'cadastrado(a)'} com sucesso.`
    await carregar()
  } catch (e) {
    erro.value = e.message || 'Não foi possível salvar.'
  } finally {
    salvando.value = false
  }
}

async function abrirCadastroAtribuicao() {
  Object.assign(formularioAtribuicao, { usuarioId: '', tipo: 'bloco', blocoId: '', blocoFiltroId: '', salaId: '',})

  erro.value = ''
  carregandoFuncionarios.value = true
  modalAtribuicaoAberto.value = true

  try {
    const dados = await requisicao('/api/usuarios')

    if (!Array.isArray(dados)) {
      throw new Error('Resposta inválida da API de usuários.')
    }

    funcionarios.value = dados.filter(usuario =>
      usuario.ativo === true &&
      String(usuario.role).toLowerCase() === 'funcionario'
    )
  } catch (e) {
    erro.value = e.message || 'Não foi possível carregar os funcionários.'
    funcionarios.value = []
  } finally {
    carregandoFuncionarios.value = false
  }
}

async function abrirTransferencia(atribuicao) {
  atribuicaoTransferencia.value = atribuicao
  novoResponsavelId.value = ''
  erroTransferencia.value = ''
  modalTransferenciaAberto.value = true

  // Atualiza a lista de funcionários ativos.
  try {
    const dados = await requisicao('/api/usuarios')

    if (!Array.isArray(dados)) {
      throw new Error('Resposta inválida da API de usuários.')
    }

    funcionarios.value = dados.filter(usuario => usuario.ativo === true && String(usuario.role).toLowerCase() === 'funcionario')
  } catch (e) {
    funcionarios.value = []
    erroTransferencia.value = e.message || 'Não foi possível carregar os funcionários.'
  }
}

function fecharModalTransferencia() {
  if (transferindoResponsabilidade.value) return

  modalTransferenciaAberto.value = false
  atribuicaoTransferencia.value = null
  novoResponsavelId.value = ''
  erroTransferencia.value = ''
}

async function confirmarTransferencia() {
  if (
    transferindoResponsabilidade.value ||
    !atribuicaoTransferencia.value ||
    !novoResponsavelId.value
  ) return

  if (novoResponsavelId.value === atribuicaoTransferencia.value.usuarioId) {

    erroTransferencia.value = 'Selecione um funcionário diferente do responsável atual.'
    return
  }

  transferindoResponsabilidade.value = true
  erroTransferencia.value = ''

  try {
    await requisicao(
      `/api/atribuicoes-responsabilidade/${atribuicaoTransferencia.value.id}/transferir`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          novoUsuarioId: novoResponsavelId.value,
        }),
      }
    )

    modalTransferenciaAberto.value = false
    atribuicaoTransferencia.value = null
    novoResponsavelId.value = ''
    await carregar()

    sucesso.value = 'Responsabilidade transferida com sucesso.'
  } catch (e) {
    erroTransferencia.value = e.message || 'Não foi possível transferir a responsabilidade.'
  } finally {
    transferindoResponsabilidade.value = false
  }
}


function desativarAtribuicao(atribuicao) {
  if (!atribuicao.ativo) return

  atribuicaoParaDesativar.value = atribuicao
  erroDesativacao.value = ''
  modalDesativacaoAberto.value = true
}

function fecharModalDesativacao() {
  if (desativandoAtribuicao.value) return

  modalDesativacaoAberto.value = false
  atribuicaoParaDesativar.value = null
  erroDesativacao.value = ''
}

async function confirmarDesativacao() {

  if (desativandoAtribuicao.value || !atribuicaoParaDesativar.value) return

  desativandoAtribuicao.value = true
  erroDesativacao.value = ''
  erro.value = ''
  sucesso.value = ''

  try {
    await requisicao(
      `/api/atribuicoes-responsabilidade/${atribuicaoParaDesativar.value.id}/desativar`,
      { method: 'PATCH' }
    )

    modalDesativacaoAberto.value = false
    atribuicaoParaDesativar.value = null

    await carregar()

    sucesso.value = 'Atribuição desativada com sucesso.'
  } catch (e) {
    erroDesativacao.value =
      e.message || 'Não foi possível desativar a atribuição.'
  } finally {
    desativandoAtribuicao.value = false
  }
}


async function salvarAtribuicao() {
  if (salvando.value) return

  erro.value = ''
  sucesso.value = ''

  const dados = {
    usuarioId: formularioAtribuicao.usuarioId,
    blocoId: formularioAtribuicao.tipo === 'bloco' ? formularioAtribuicao.blocoId : null,
    salaId: formularioAtribuicao.tipo === 'sala' ? formularioAtribuicao.salaId : null,
  }

  if (!dados.usuarioId || (!dados.blocoId && !dados.salaId)) {
    erro.value = 'Selecione um funcionário e um local.'
    return
  }

  salvando.value = true

  try {
    await requisicao('/api/atribuicoes-responsabilidade', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(dados),
    })

    modalAtribuicaoAberto.value = false

    await carregar()

    sucesso.value = 'Atribuição cadastrada com sucesso.'
  } catch (e) {
    erro.value = e.message || 'Não foi possível cadastrar a atribuição.'
  } finally {
    salvando.value = false
  }
}

function fecharModalAtribuicao() {
  if (!salvando.value) {
    modalAtribuicaoAberto.value = false
  }
}


function alternarMenuAtribuicao(id, evento) {
  if (menuAtribuicaoAberto.value === id) {
    fecharMenuAtribuicao()
    return
  }

  const botao = evento.currentTarget
  const rect = botao.getBoundingClientRect()

  const larguraMenu = 220
  const alturaMenu = 100
  const margem = 8

  const abrirParaCima = window.innerHeight - rect.bottom < alturaMenu + margem

  posicaoMenuAtribuicao.value = {
    top: abrirParaCima ? Math.max(margem, rect.top - alturaMenu - 5) : rect.bottom + 5,

    left: Math.max(
      margem,
      Math.min(
        rect.right - larguraMenu,
        window.innerWidth - larguraMenu - margem
      )
    ),
  }

  menuAtribuicaoAberto.value = id
}

function fecharMenuAtribuicao() {
  menuAtribuicaoAberto.value = null
}

function transferirPeloMenu(atribuicao) {
  fecharMenuAtribuicao()
  abrirTransferencia(atribuicao)
}

function desativarPeloMenu(atribuicao) {
  fecharMenuAtribuicao()
  desativarAtribuicao(atribuicao)
}


async function confirmarAlteracaoSituacao() {
  if (alterandoSituacao.value || !itemAlteracaoSituacao.value) {
    return
  }

  const item = itemAlteracaoSituacao.value
  const caminho = tipoAlteracaoSituacao.value === 'blocos' ? 'blocos' : 'salas'

  const tipo = caminho === 'blocos' ? 'Bloco' : 'Sala'
  const desativar = item.ativo === true
  const operacao = desativar ? 'desativar' : 'reativar'

  alterandoSituacao.value = true
  erroSituacao.value = ''
  erro.value = ''
  sucesso.value = ''

  try {
    await requisicao(
      `/api/${caminho}/${item.id}/${operacao}`,
      { method: 'PATCH' }
    )

    modalSituacaoAberto.value = false
    itemAlteracaoSituacao.value = null

    await carregar()

    sucesso.value = `${tipo} ${
      desativar ? 'desativado(a)' : 'reativado(a)'
    } com sucesso.`
  } catch (e) {
    erroSituacao.value = e.message || `Não foi possível ${operacao} o registro.`
  } finally {
    alterandoSituacao.value = false
  }
}


function formatarDataAtribuicao(data) {
  if (!data) return 'Não informada'

  const valor = new Date(data)

  if (Number.isNaN(valor.getTime())) {
    return 'Data inválida'
  }

  return valor.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}


function alternarMenuEstrutura(item, evento) {
  if (menuEstruturaAberto.value === item.id) {
    menuEstruturaAberto.value = null
    return
  }

  // Fecha um possível menu aberto na aba Atribuições.
  fecharMenuAtribuicao()

  const rect = evento.currentTarget.getBoundingClientRect()

  const largura = 220
  const altura = 105
  const margem = 8

  const abrirParaCima =
    window.innerHeight - rect.bottom < altura + margem

  posicaoMenuEstrutura.value = {
    top: abrirParaCima ? Math.max(margem, rect.top - altura - 5) : rect.bottom + 5,

    left: Math.max(
      margem,
      Math.min(
        rect.right - largura,
        window.innerWidth - largura - margem
      )
    ),
  }

  menuEstruturaAberto.value = item.id
}

function fecharMenuEstrutura() {
  menuEstruturaAberto.value = null
}

function editarPeloMenu(item) {
  fecharMenuEstrutura()
  abrirEdicao(item)
}

function abrirModalSituacao(item) {
  fecharMenuEstrutura()

  itemAlteracaoSituacao.value = item
  tipoAlteracaoSituacao.value = aba.value
  erroSituacao.value = ''
  modalSituacaoAberto.value = true
}

function fecharModalSituacao() {
  if (alterandoSituacao.value) return

  modalSituacaoAberto.value = false
  itemAlteracaoSituacao.value = null
  erroSituacao.value = ''
}


onMounted(carregar)

</script>

<style scoped>

.estrutura-page { 
  padding: 24px 32px; 
  min-height: 100%; 
  color: #152238; 
}

.estrutura-card { 
  background: #fff; 
  border-radius: 14px; 
  padding: 24px; 
  box-shadow: 0 2px 8px #1522380b; 
}

.estrutura-topo, .lista-topo, .modal-acoes { 
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
  flex-wrap: wrap;
  gap: 12px; 
}

.estrutura-topo h2 { 
  margin: 0 0 5px; 
  font-size: 21px; 
}

.estrutura-topo p, .contador { 
  color: #64748b; 
  font-size: 13px; 
  margin: 0; 
}

.barra-abas { 
  display: flex; 
  align-items: center; 
  justify-content: space-between; 
  gap: 16px; 
  border-bottom: 1px solid #e2e8f0; 
  margin-bottom: 24px; 
}

.abas { 
  display: flex; 
  gap: 8px; 
  margin: 0; 
}

.btn-atualizar { 
  flex-shrink: 0; 
  padding: 8px 14px; 
}

.abas button { 
  cursor: pointer; 
  border: 0; 
  background: transparent; 
  padding: 12px 16px; 
  color: #64748b; 
  font: inherit; 
  font-weight: 600; 
  border-bottom: 3px solid transparent; 
}

.abas button.ativa { 
  border-bottom-color: #094794; 
  color: #094794; 
}

.lista-topo { 
  margin-bottom: 18px; 
}

.lista-topo input { 
  width: min(390px, 100%); 
}

input, select, textarea { 
  padding: 11px 12px; 
  border: 1px solid #cbd5e1; 
  border-radius: 8px; font: inherit; 
  background: white; 
  color: #152238; 
}

.btn-primario, .btn-secundario { 
  border-radius: 8px; 
  padding: 11px 15px; 
  cursor: pointer; 
  font: inherit; 
  font-weight: 600; 
}

.btn-primario { 
  background: #152436; 
  border: 1px solid #152436; 
  color: white; 
}

.btn-secundario { 
  background: white; 
  border: 1px solid #cbd5e1; 
  color: #334155; 
}

button:disabled { 
  opacity: .6; 
  cursor: not-allowed; 
}

.tabela-scroll { 
  width: 100%; 
  overflow-x: auto; 
}

table { 
  width: 100%; 
  border-collapse: collapse; 
  text-align: left; 
}

th, td { 
  padding: 14px 12px; 
  border-bottom: 1px solid #edf2f7; 
  font-size: 14px; 
}

th { 
  color: #475569; 
  background: #f8fafc; 
  font-size: 13px; 
}

.acoes-coluna { 
  text-align: center; 
  white-space: nowrap; 
  vertical-align: middle; 
}

.acao { 
  border: 0; 
  background: transparent; 
  color: #094794; 
  font-weight: 600; 
  cursor: pointer; 
  padding: 7px; 
}

.acao.perigo { 
  color: #b91c1c; 
}

.acao.positivo { 
  color: #15803d; 
}

.situacao { 
  display: inline-block; 
  border-radius: 40px; 
  padding: 5px 10px; 
  font-size: 12px; 
  font-weight: 650; 
}

.situacao.ativo { 
  color: #166534; 
  background: #dcfce7; 
}

.situacao.inativo { 
  color: #991b1b; 
  background: #fee2e2; 
}

.sem-registros { 
  padding: 30px; 
  color: #64748b; 
  text-align: center; 
}
  
.contador { 
  margin-top: 15px; 
}

.alerta { 
  border-radius: 8px; 
  padding: 12px; 
  font-size: 14px; 
  margin-bottom: 16px; 
}

.alerta.erro { 
  background: #fef2f2; 
  color: #991b1b; 
}

.alerta.sucesso { 
  background: #f0fdf4; 
  color: #166534; 
}

.em-breve { 
  padding: 35px 15px; 
  text-align: center; 
  background: #f8fafc; 
  border-radius: 10px; 
}

.em-breve h3 { 
  margin: 0 0 8px; 
}
  
.em-breve p { 
  color: #64748b; 
}

.modal-fundo { 
  position: fixed; 
  inset: 0; 
  z-index: 1100; 
  display: flex; 
  justify-content: center; 
  align-items: center; 
  padding: 20px; 
  background: #0f172a99; 
}

.modal { 
  background: white; 
  padding: 26px; 
  border-radius: 14px; 
  width: min(460px, 100%); 
  max-height: 90vh; 
  overflow-y: auto; 
}

.modal h3 { 
  margin: 0 0 20px; 
  font-size: 20px; 
}

.modal form { 
  display: flex; 
  flex-direction: column; 
  gap: 9px; 
}

.modal label { 
  font-size: 13px; 
  font-weight: 600; 
  margin-top: 5px; 
}

.modal small { 
  color: #64748b; 
}

.modal-acoes { 
  justify-content: flex-end;
  margin-top: 20px; 
}

.select-ordenacao {
  min-width: 220px;
  padding: 11px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  color: #152238;
  font-size: 14px;
}

.grupo-filtro {
  display: flex;
  align-items: center;
  gap: 10px;
}

.grupo-filtro label {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  white-space: nowrap;
}

.coluna-data {
  white-space: nowrap;
  color: #475569;
  font-size: 13px;
}

.menu-acoes {
  position: relative;
  display: inline-block;
}

.btn-menu-acoes {
  width: 36px;
  height: 36px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #fff;
  color: #334155;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
}

.btn-menu-acoes:hover {
  background: #f1f5f9;
}

.menu-acoes-opcoes {
  position: absolute;
  right: 0;
  top: calc(100% + 5px);
  z-index: 20;
  min-width: 210px;
  padding: 5px;
  border: 1px solid #e2e8f0;
  border-radius: 9px;
  background: white;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.13);
  text-align: left;
}

.menu-acoes-fundo {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: transparent;
}

.menu-flutuante {
  position: fixed;
  width: 220px;
  min-width: 220px;
  z-index: 9999;
}

.menu-acoes-opcoes button {
  display: block;
  width: 100%;
  padding: 10px 12px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #334155;
  text-align: left;
  font-size: 13px;
  cursor: pointer;
}

.menu-acoes-opcoes button:hover {
  background: #f1f5f9;
}

.menu-acoes-opcoes .opcao-perigo {
  color: #dc2626;
}

.menu-acoes-opcoes .opcao-perigo:hover {
  background: #fef2f2;
}

.opcao-inativa {
  display: block;
  padding: 10px 12px;
  color: #94a3b8;
  font-size: 13px;
}

.modal-confirmacao {
  max-width: 440px;
  text-align: center;
}

.confirmacao-icone {
  width: 52px;
  height: 52px;
  margin: 0 auto 16px;
  border-radius: 50%;
  background: #fef2f2;
  color: #dc2626;
  display: flex;
  align-items: center;
  justify-content: center;
}

.confirmacao-icone span {
  font-size: 26px;
  font-weight: 700;
}

.modal-confirmacao h3 {
  margin-bottom: 12px;
  color: #152238;
}

.confirmacao-descricao {
  color: #475569;
  font-size: 14px;
  line-height: 1.6;
}

.confirmacao-aviso {
  margin-top: 12px;
  color: #64748b;
  font-size: 12px;
}

.btn-confirmar-desativacao {
  padding: 11px 18px;
  border: 0;
  border-radius: 8px;
  background: #dc2626;
  color: white;
  font-weight: 600;
  cursor: pointer;
}

.btn-confirmar-desativacao:hover {
  background: #b91c1c;
}

.btn-confirmar-desativacao:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.icone-reativar {
  background: #ecfdf5;
  color: #16a34a;
}

.menu-acoes-opcoes .opcao-positiva {
  color: #15803d;
}

.menu-acoes-opcoes .opcao-positiva:hover {
  background: #f0fdf4;
}

@media (max-width: 650px) {
  .grupo-filtro {
    width: 100%;
  }

  .grupo-filtro select {
    flex: 1;
    min-width: 0;
  }
}

@media (max-width: 650px) {
  .select-ordenacao {
    width: 100%;
  }
}

@media (max-width: 700px) { 
  .barra-abas { 
    flex-wrap: wrap; 
    padding-bottom: 10px; 
  }
  
  .btn-atualizar { 
    margin-left: auto; 
  }
  
  .estrutura-page { 
    padding: 15px; 
  }
  
  .estrutura-card { 
    padding: 16px; 
  }
  
  .estrutura-topo, .lista-topo { 
    align-items: stretch; 
    flex-direction: column; 
  }
  
  .lista-topo input { 
    width: 100%; 
  }
    
  .abas button { 
    padding: 10px 8px; 
    font-size: 13px; 
  } 

}

</style>
