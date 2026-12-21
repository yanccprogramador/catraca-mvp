import { createApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import App from "./App.vue";
import HomeView from "./views/HomeView.vue";
import LoginView from "./views/LoginView.vue";
import OrganizerEventManageView from "./views/OrganizerEventManageView.vue";
import OrganizerEventsView from "./views/OrganizerEventsView.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: HomeView },
    { path: "/login", component: LoginView },
    { path: "/organizer/events", component: OrganizerEventsView },
    { path: "/organizer/events/:id", component: OrganizerEventManageView },
  ],
});

createApp(App).use(router).mount("#app");
