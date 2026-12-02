<template>
  <nav class="breadcrumb">
      <RouterLink to="/dashboard">Dashboard</RouterLink>
    <span class="breadcrumb-separator">›</span>
    <span class="breadcrumb-current">Categorias</span>
  </nav>
  <section class="stats-grid">
    <div class="stat-card">
      <span class="stat-icon blue">🏷️</span>

      <div class="stat-data">
        <span class="stat-title">Total de Categorias</span>

        <strong class="stat-value blue">{{ totalCategorias }}</strong>

        <small>Total registrado no sistema</small>
      </div>
    </div>

    <div class="stat-card">
      <span class="stat-icon green">✅</span>

      <div class="stat-data">
        <span class="stat-title">Ativas</span>

        <strong class="stat-value green">{{ categoriasAtivas }}</strong>

        <small>Categorias ativas</small>
      </div>
    </div>

    <div class="stat-card">
      <span class="stat-icon cyan">❌</span>

      <div class="stat-data">
        <span class="stat-title">Inativas</span>

        <strong class="stat-value cyan">{{ categoriasInativas }}</strong>

        <small>Categorias inativas</small>
      </div>
    </div>
  </section>
  <section class="categorias-conteudo">
    <div class="barra-ferramentas">
      <input v-model="pesquisa" type="search" placeholder="Pesquisar código, nome ou descrição..."/>

      <label for="ordenacao-categorias">Ordenar por:</label>

      <select id="ordenacao-categorias" v-model="ordenacao">
        <option value="nome-asc">Nome: A → Z</option>
        <option value="nome-desc">Nome: Z → A</option>
        <option value="periodicidade">Periodicidade</option>
      </select>

      <button type="button":disabled="carregando" @click="carregarCategorias">
        {{ carregando ? 'Atualizando...' : 'Atualizar' }}
      </button>

      <button type="button" class="btn-nova-categoria" @click="abrirCadastro">
        + Nova categoria
      </button>
    </div>

    <p v-if="sucesso" class="mensagem-sucesso"> {{ sucesso }} </p>

    <p v-if="erro" class="mensagem-erro"> {{ erro }} </p>

    <div class="tabela-container">
      <table>
        <thead>
          <tr>
            <th>Código</th>
            <th>Categoria</th>
            <th>Descrição</th>
            <th>Periodicidade</th>
            <th>Situação</th>
            <th class="acoes-coluna">Ações</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="categoria in categoriasFiltradas":key="categoria.id">
            <td>{{ categoria.codigo }}</td>
            <td><strong>{{ categoria.nome }}</strong></td>
            <td>{{ categoria.descricao || '—' }}</td>
            <td>
              {{ formatarPeriodicidade(categoria.periodicidadeMeses) }}
            </td>
            <td>
              <span class="situacao":class="categoria.ativo ? 'ativo' : 'inativo'">
                {{ categoria.ativo ? 'Ativa' : 'Inativa' }}
              </span>
            </td>
            <td class="acoes-coluna">
              <button type="button" class="btn-menu-acoes":aria-expanded="menuCategoriaAberto === categoria.id":aria-label="`Ações da categoria ${categoria.nome}`" @click.stop="alternarMenuCategoria(categoria, $event)">
                ⋮
              </button>
            </td>
          </tr>

          <tr v-if="!carregando && !categoriasFiltradas.length">
            <td colspan="6" class="sem-registros">
              Nenhuma categoria encontrada.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p class="contador">
      {{ categoriasFiltradas.length }} categoria(s) exibida(s)
    </p>
  </section>

  <Teleport to="body">
    <div v-if="modalCadastroAberto" class="modal-fundo" @click.self="fecharCadastro">
      <section class="modal-categoria" role="dialog" aria-modal="true" aria-labelledby="titulo-cadastro-categoria">
        
        <h3 id="titulo-cadastro-categoria"> {{ categoriaEmEdicao ? 'Editar categoria' : 'Nova categoria' }} </h3>

        <p class="modal-subtitulo">
          {{ categoriaEmEdicao ? 'Edite as informações que deseja dessa categoria' : 'Cadastre uma categoria para organizar os patrimônios e definir sua frequência recomendada de conferência.'}}
        </p>

        <p v-if="erroCadastro" class="mensagem-erro"> {{ erroCadastro }} </p>

        <form @submit.prevent="salvarCategoria">
          <div class="campo">
            <label for="categoria-codigo">Código *</label>
            <input id="categoria-codigo" v-model="formulario.codigo" maxlength="50" placeholder="Ex.: PERIF" required/>
          </div>

          <div class="campo">
            <label for="categoria-nome">Nome *</label>
            <input id="categoria-nome" v-model="formulario.nome" maxlength="150" placeholder="Ex.: Periféricos" required/>
          </div>

          <div class="campo">
            <label for="categoria-descricao">Descrição</label>
            <textarea id="categoria-descricao" v-model="formulario.descricao" maxlength="500" rows="3" placeholder="Descreva os patrimônios desta categoria..."></textarea>
          </div>

          <div class="campo">
            <label for="categoria-periodicidade"> Periodicidade recomendada </label>

            <select id="categoria-periodicidade" v-model="formulario.periodicidadeMeses">
              <option :value="1">Mensal</option>
              <option :value="2">Bimestral</option>
              <option :value="3">Trimestral</option>
              <option :value="6">Semestral</option>
              <option :value="12">Anual</option>
              <option value="">Não definida</option>
            </select>

            <small>
              A periodicidade é uma recomendação.
              O sistema continuará podendo criar
              conferências em outros períodos.
            </small>
          </div>

          <div class="modal-acoes">
            <button type="button" class="btn-cancelar":disabled="salvando" @click="fecharCadastro">
              Cancelar
            </button>

            <button type="submit" class="btn-salvar":disabled="salvando">
              {{salvando ? 'Salvando...' : categoriaEmEdicao ? 'Salvar alterações' : 'Cadastrar categoria'}}
            </button>
          </div>
        </form>
      </section>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="modalSituacaoAberto" class="modal-fundo" @click.self="fecharConfirmacaoSituacao">
      <section class="modal-categoria modal-confirmacao" role="alertdialog" aria-modal="true" aria-labelledby="titulo-confirmacao-categoria">
        <div class="confirmacao-icone":class="{ 'icone-reativar': !categoriaParaAlterar?.ativo }">
          {{ categoriaParaAlterar?.ativo ? '!' : '✓' }}
        </div>

        <h3 id="titulo-confirmacao-categoria">
          {{ categoriaParaAlterar?.ativo ? 'Desativar categoria?' : 'Reativar categoria?' }}
        </h3>

        <p class="confirmacao-descricao">
          Deseja realmente {{ categoriaParaAlterar?.ativo ? 'desativar' : 'reativar' }}
          <strong>{{ categoriaParaAlterar?.nome }}</strong>?
        </p>

        <p v-if="categoriaParaAlterar?.ativo" class="confirmacao-aviso">
          A categoria permanecerá registrada no histórico,
          mas deixará de estar disponível para novas
          associações com patrimônios.
        </p>

        <p v-if="erroSituacao" class="mensagem-erro"> {{ erroSituacao }} </p>

        <div class="modal-acoes">
          <button type="button" class="btn-cancelar":disabled="alterandoSituacao" @click="fecharConfirmacaoSituacao">
            Cancelar
          </button>

          <button type="button" :class="categoriaParaAlterar?.ativo ? 'btn-desativar' : 'btn-salvar' ":disabled="alterandoSituacao" @click="confirmarAlteracaoSituacao">
            {{ alterandoSituacao ? 'Processando...' : categoriaParaAlterar?.ativo ? 'Sim, desativar' : 'Sim, reativar' }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>

  <Teleport to="body">
  <template v-if="menuCategoriaAberto">
    <div class="menu-acoes-fundo" @click="fecharMenuCategoria"></div>

    <div class="menu-acoes-opcoes menu-flutuante":style="{top: `${posicaoMenuCategoria.top}px`, left: `${posicaoMenuCategoria.left}px`}">
      <template v-for="categoria in categorias.filter(c => c.id === menuCategoriaAberto)":key="categoria.id">

        <button type="button" @click="editarPeloMenu(categoria)"> Editar categoria </button>

        <button type="button":class="categoria.ativo ? 'opcao-perigo' : 'opcao-positiva' " @click="abrirConfirmacaoSituacao(categoria)">
          {{ categoria.ativo ? 'Desativar categoria' : 'Reativar categoria' }}
        </button>

      </template>
    </div>
  </template>
</Teleport>

</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { categoriaService } from '@/services/categoriaService'

const categorias = ref([])
const pesquisa = ref('')
const ordenacao = ref('nome-asc')
const carregando = ref(false)
const erro = ref('')
const modalCadastroAberto = ref(false)
const salvando = ref(false)
const erroCadastro = ref('')
const sucesso = ref('')
const categoriaEmEdicao = ref(null)
const menuCategoriaAberto = ref(null)
const posicaoMenuCategoria = ref({ top: 0, left: 0 })

const modalSituacaoAberto = ref(false)
const categoriaParaAlterar = ref(null)
const alterandoSituacao = ref(false)
const erroSituacao = ref('')

const formulario = reactive({
  codigo: '',
  nome: '',
  descricao: '',
  periodicidadeMeses: 1,
})

const totalCategorias = computed(() => categorias.value.length)

const categoriasAtivas = computed(() =>
  categorias.value.filter(c => c.ativo === true).length
)

const categoriasInativas = computed(() =>
  categorias.value.filter(c => c.ativo === false).length
)

const categoriasFiltradas = computed(() => {
  const termo = pesquisa.value.trim().toLocaleLowerCase('pt-BR')

  const lista = categorias.value.filter(categoria =>
    [categoria.codigo, categoria.nome, categoria.descricao]
      .some(valor => String(valor ?? '').toLocaleLowerCase('pt-BR').includes(termo))
  )

  const comparar = (a, b) =>
    String(a ?? '').localeCompare(
      String(b ?? ''),
      'pt-BR',
      { sensitivity: 'base' }
    )

  return lista.sort((a, b) => {
    switch (ordenacao.value) {
      case 'nome-desc':
        return comparar(b.nome, a.nome)

      case 'periodicidade':
        return (
          (a.periodicidadeMeses ?? Infinity) -
          (b.periodicidadeMeses ?? Infinity)
        ) || comparar(a.nome, b.nome)

      default:
        return comparar(a.nome, b.nome)
    }
  })
})

function formatarPeriodicidade(meses) {
  if (meses == null) return 'Não definida'

  const nomes = {
    1: 'Mensal',
    3: 'Trimestral',
    6: 'Semestral',
    12: 'Anual',
  }

  return nomes[meses] || `A cada ${meses} meses`
}

async function carregarCategorias() {
  carregando.value = true
  erro.value = ''

  try {
    const dados = await categoriaService.listar()

    if (!Array.isArray(dados)) {
      throw new Error('Resposta inválida da API.')
    }

    categorias.value = dados
  } catch (e) {
    erro.value = e.message || 'Erro ao carregar categorias.'
    categorias.value = []
  } finally {
    carregando.value = false
  }
}

function abrirCadastro() {
  categoriaEmEdicao.value = null
  Object.assign(formulario, {
    codigo: '',
    nome: '',
    descricao: '',
    periodicidadeMeses: 1,
  })

  erroCadastro.value = ''
  sucesso.value = ''
  modalCadastroAberto.value = true
}

function fecharCadastro() {
  if (salvando.value) return

  modalCadastroAberto.value = false
  erroCadastro.value = ''
}

async function salvarCategoria() {
  if (salvando.value) return

  erroCadastro.value = ''

  const dados = {
    codigo: formulario.codigo.trim(),
    nome: formulario.nome.trim(),
    descricao: formulario.descricao.trim() || null,
    periodicidadeMeses: formulario.periodicidadeMeses === '' ? null : Number(formulario.periodicidadeMeses),
  }

  if (!dados.codigo || !dados.nome) {

    erroCadastro.value = 'Informe o código e o nome da categoria.'
    return
  }

  if (dados.periodicidadeMeses !== null && (!Number.isInteger(dados.periodicidadeMeses) || dados.periodicidadeMeses < 1)) {

    erroCadastro.value = 'A periodicidade deve ser um número inteiro maior que zero.'
    return
  }

  salvando.value = true

  try {
    if(categoriaEmEdicao.value){

      await categoriaService.atualizar(categoriaEmEdicao.value.id, dados)
    } else{

      await categoriaService.criar(dados)
    }
    
    modalCadastroAberto.value = false

    await carregarCategorias()

    sucesso.value = categoriaEmEdicao.value ? 'Categoria atualizada com sucesso.' : 'Categoria cadastrada com sucesso.'
    categoriaEmEdicao.value = false
  } catch (e) {
    erroCadastro.value = e.message || 'Não foi possível cadastrar a categoria.'
  } finally {
    salvando.value = false
  }
}

function abrirEdicao(categoria) {
  categoriaEmEdicao.value = categoria

  Object.assign(formulario, {
    codigo: categoria.codigo,
    nome: categoria.nome,
    descricao: categoria.descricao || '',
    periodicidadeMeses: categoria.periodicidadeMeses ?? '',
  })

  erroCadastro.value = ''
  sucesso.value = ''
  modalCadastroAberto.value = true
}

function fecharMenuCategoria() {
  menuCategoriaAberto.value = null
}

function alternarMenuCategoria(categoria, evento) {
  if (menuCategoriaAberto.value === categoria.id) {
    fecharMenuCategoria()
    return
  }

  const rect = evento.currentTarget.getBoundingClientRect()

  const largura = 220
  const altura = 110
  const margem = 8

  const abrirParaCima =
    window.innerHeight - rect.bottom < altura + margem

  posicaoMenuCategoria.value = {
    top: abrirParaCima
      ? Math.max(margem, rect.top - altura - 5)
      : rect.bottom + 5,

    left: Math.max(
      margem,
      Math.min(
        rect.right - largura,
        window.innerWidth - largura - margem
      )
    ),
  }

  menuCategoriaAberto.value = categoria.id
}

function editarPeloMenu(categoria) {
  fecharMenuCategoria()
  abrirEdicao(categoria)
}

function abrirConfirmacaoSituacao(categoria) {
  fecharMenuCategoria()
  categoriaParaAlterar.value = categoria
  erroSituacao.value = ''
  modalSituacaoAberto.value = true
}

function fecharConfirmacaoSituacao() {
  if (alterandoSituacao.value) return

  modalSituacaoAberto.value = false
  categoriaParaAlterar.value = null
  erroSituacao.value = ''
}

async function confirmarAlteracaoSituacao() {
  if (alterandoSituacao.value || !categoriaParaAlterar.value) return

  const categoria = categoriaParaAlterar.value
  const desativar = categoria.ativo === true

  alterandoSituacao.value = true
  erroSituacao.value = ''
  sucesso.value = ''

  try {
    if (desativar) {
      await categoriaService.desativar(categoria.id)
    } else {
      await categoriaService.reativar(categoria.id)
    }

    modalSituacaoAberto.value = false
    categoriaParaAlterar.value = null

    await carregarCategorias()

    sucesso.value = desativar ? 'Categoria desativada com sucesso.' : 'Categoria reativada com sucesso.'
  } catch (e) {
    erroSituacao.value =
      e.message || 'Não foi possível alterar a situação da categoria.'
  } finally {
    alterandoSituacao.value = false
  }
}

onMounted(carregarCategorias)
</script>

<style scoped>

/* Breadcrumb */
.breadcrumb {
  display: flex;
  align-items: center;

  gap: 8px;
  padding: 28px 0 0 32px;
  color: #718096;

  font-size: 13px;
}

.breadcrumb a {
  color: #2563eb;

  text-decoration: none;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.breadcrumb-current {
  color: #152238;

  font-weight: 600;
}

/* Cards indicadores */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding: 20px 32px;
  gap: 20px;
}

.stat-card {
  display: flex;

  gap: 14px;

  padding: 20px;

  border: 1px solid #e2e8f0;
  border-radius: 14px;

  background: #ffffff;

  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.stat-icon {
  width: 48px;
  height: 48px;

  display: flex;
  justify-content: center;
  align-items: center;

  flex-shrink: 0;

  border-radius: 12px;

  font-size: 22px;
}

.stat-icon.blue {
  background: rgba(37, 99, 235, 0.12);
}

.stat-icon.green {
  background: rgba(22, 163, 74, 0.12);
}

.stat-icon.cyan {
  background: rgba(6, 182, 212, 0.12);
}

.stat-data {
  display: flex;
  flex-direction: column;

  gap: 2px;
}

.stat-title {
  color: #64748b;

  font-size: 13px;
  font-weight: 600;
}

.stat-value {
  font-size: 26px;
  font-weight: 700;
}

.stat-value.blue {
  color: #2563eb;
}

.stat-value.green {
  color: #16a34a;
}

.stat-value.cyan {
  color: #0891b2;
}

.stat-data small {
  color: #94a3b8;

  font-size: 11px;
}

.categorias-conteudo {
  margin: 0 32px 24px;
  padding: 24px;
  background: #fff;
  border-radius: 12px;
}

.barra-ferramentas {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 24px;
}

.barra-ferramentas input {
  flex: 1;
  min-width: 200px;
}

.barra-ferramentas input,
.barra-ferramentas select {
  padding: 10px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  color: #334155;
  background: #fff;
}

.barra-ferramentas label {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
}

.barra-ferramentas button {
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  background: #2563eb;
  color: #fff;
  cursor: pointer;
}

.barra-ferramentas button:disabled {
  opacity: 0.6;
}

.indicadores {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  padding: 20px 36px;
}

.indicador {
  border-left: 4px solid transparent;
  transition: transform 0.2s, box-shadow 0.2s;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.indicador span {
  font-size: 13px;
  color: #64748b;
}

.indicador strong {
  font-size: 28px;
  color: #152238;
}

.tabela-container {
  overflow-x: auto;
}


table {
  width: 100%;
  border-collapse: collapse;
}

th, td {
  padding: 14px;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}

th {
  color: #475569;
  font-size: 13px;
}

td {
  font-size: 14px;
  color: #334155;
}

.situacao {
  display: inline-block;
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.situacao.ativo {
  background: #dcfce7;
  color: #15803d;
}

.situacao.inativo {
  background: #fee2e2;
  color: #b91c1c;
}

.mensagem-erro {
  color: #b91c1c;
  margin-bottom: 16px;
}

.sem-registros {
  text-align: center;
  color: #64748b;
}

.contador {
  margin: 16px 0 0;
  font-size: 12px;
  color: #64748b;
}

.mensagem-sucesso {
  padding: 12px 16px;
  margin-bottom: 16px;
  border-radius: 8px;
  color: #166534;
  background: #dcfce7;
}

.barra-ferramentas .btn-nova-categoria, .btn-salvar {
  background: #16a34a;
  color: white;
}

.modal-fundo {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.55);
}

.modal-categoria {
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 28px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.2);
}

.modal-categoria h3 {
  margin: 0 0 8px;
  font-size: 22px;
  color: #152238;
}

.modal-subtitulo {
  margin: 0 0 22px;
  color: #64748b;
  font-size: 13px;
  line-height: 1.5;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-bottom: 17px;
}

.campo label {
  color: #334155;
  font-size: 13px;
  font-weight: 600;
}

.campo input, .campo select, .campo textarea {
  width: 100%;
  padding: 11px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: white;
  color: #152238;
  font: inherit;
  box-sizing: border-box;
}

.campo small {
  color: #64748b;
  font-size: 12px;
  line-height: 1.5;
}

.modal-acoes {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
}

.btn-cancelar, .btn-salvar {
  padding: 11px 17px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn-cancelar {
  background: #e2e8f0;
  color: #334155;
}

.btn-salvar:hover {
  background: #15803d;
}

.btn-cancelar:disabled, .btn-salvar:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Botão de ações e modais de confirmação */

.acoes-coluna {
  text-align: center;
  white-space: nowrap;
}

.btn-menu-acoes {
  width: 36px;
  height: 36px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: white;
  color: #334155;
  font-size: 24px;
  cursor: pointer;
}

.btn-menu-acoes:hover {
  background: #f1f5f9;
}

.menu-acoes-fundo {
  position: fixed;
  inset: 0;
  z-index: 9998;
  background: transparent;
}

.menu-flutuante {
  position: fixed;
  z-index: 9999;
  width: 220px;
}

.menu-acoes-opcoes {
  padding: 5px;
  border: 1px solid #e2e8f0;
  border-radius: 9px;
  background: white;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.13);
}

.menu-acoes-opcoes button {
  display: block;
  width: 100%;
  padding: 10px 12px;
  border: 0;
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

.menu-acoes-opcoes .opcao-positiva {
  color: #15803d;
}

.menu-acoes-opcoes .opcao-positiva:hover {
  background: #f0fdf4;
}

.modal-confirmacao {
  max-width: 440px;
  text-align: center;
}

.confirmacao-icone {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  margin: 0 auto 16px;
  border-radius: 50%;
  background: #fef2f2;
  color: #dc2626;
  font-size: 26px;
  font-weight: 700;
}

.confirmacao-icone.icone-reativar {
  background: #ecfdf5;
  color: #16a34a;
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

.btn-desativar {
  padding: 11px 17px;
  border: 0;
  border-radius: 8px;
  background: #dc2626;
  color: white;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.btn-desativar:hover {
  background: #b91c1c;
}

.btn-desativar:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

}

@media (max-width: 750px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 550px) {
  .modal-categoria {
    padding: 20px;
  }

  .modal-acoes {
    flex-direction: column;
  }
}
</style>
