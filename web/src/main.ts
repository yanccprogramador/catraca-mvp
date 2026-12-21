import { createApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import App from "./App.vue";
import HomeView from "./views/HomeView.vue";
import LoginView from "./views/LoginView.vue";
import LogoutView from "./views/LogoutView.vue";
import OrganizerEventManageView from "./views/OrganizerEventManageView.vue";
import OrganizerEventsView from "./views/OrganizerEventsView.vue";
import MyTicketsView from "./views/MyTicketsView.vue";
import RegisterView from "./views/RegisterView.vue";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: HomeView },
    { path: "/login", component: LoginView },
    { path: "/register", component: RegisterView },
    { path: "/logout", component: LogoutView },
    { path: "/me/tickets", component: MyTicketsView },
    { path: "/organizer/events", component: OrganizerEventsView },
    { path: "/organizer/events/:id", component: OrganizerEventManageView },
  ],
});

createApp(App).use(router).mount("#app");
