<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { fetchMe, type PublicUser } from "./api";

const route = useRoute();
const user = ref<PublicUser | null>(null);

async function refreshSession() {
  user.value = await fetchMe();
}

onMounted(refreshSession);
watch(() => route.fullPath, refreshSession);
</script>

<template>
  <main>
    <h1>Catraca</h1>
    <nav>
      <router-link to="/">Vitrine</router-link>
      <router-link v-if="!user" to="/login">Entrar</router-link>
      <router-link v-if="!user" to="/register">Cadastrar</router-link>
      <router-link v-if="user?.role === 'organizer'" to="/organizer/events">Meus eventos</router-link>
      <router-link v-if="user?.role === 'participant'" to="/me/tickets">Meus ingressos</router-link>
      <router-link v-if="user" to="/logout">Sair</router-link>
      <span v-if="user">{{ user.name }}</span>
    </nav>
    <router-view />
  </main>
</template>
