<template>

  <div class="gerenciamento-patrimonios">
    <nav class="abas-patrimonios" aria-label="Gerenciamento patrimonial">
      <RouterLink to="/patrimonios" class="aba" exact-active-class="aba-ativa">
        Patrimônios
      </RouterLink>

      <RouterLink v-if="ehAdministrador" to="/patrimonios/categorias" class="aba" exact-active-class="aba-ativa"> 
        Categorias 
      </RouterLink>
    </nav>

    <RouterView />
  </div>

</template>

<script setup>

import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const ehAdministrador = computed(() =>
  ['admin', 'administrador'].includes(
    String(authStore.usuario?.role ?? '').toLowerCase())
)

</script>

<style scoped>

.gerenciamento-patrimonios {
  width: 100%;
  min-height: 100%;
  background: #dcdfe4;
}

.abas-patrimonios {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 20px 32px 0;
  background: #dcdfe4;
}

.aba {
  display: inline-flex;
  align-items: center;
  padding: 12px 20px;
  border-radius: 9px 9px 0 0;
  color: #475569;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.2s;
}

.aba:hover {
  background: #e2e8f0;
}

.aba-ativa {
  background: white;
  color: #2563eb;
  box-shadow: inset 0 -3px 0 #2563eb;
}

@media (max-width: 700px) {
  .abas-patrimonios {
    padding: 12px 12px 0;
    overflow-x: auto;
  }
}

</style>
