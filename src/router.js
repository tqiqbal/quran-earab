import { createRouter, createWebHashHistory } from 'vue-router';

// Hash routes work on any static host, including GitHub Pages, without rewrites.
const routes = [
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue'), meta: { title: 'Home' } },
    { path: '/learn', name: 'learn', component: () => import('./views/LearnView.vue'), meta: { title: 'Course' } },
    { path: '/learn/:id', name: 'lesson', component: () => import('./views/LessonView.vue'), meta: { title: 'Course' } },
    { path: '/checkpoint/:level', name: 'checkpoint', component: () => import('./views/CheckpointView.vue'), meta: { title: 'Course' } },
    { path: '/practice', name: 'practice', component: () => import('./views/PracticeView.vue'), meta: { title: 'Practice' } },
    { path: '/ayah/:surah?/:ayah?', name: 'ayah', component: () => import('./views/AyahView.vue'), meta: { title: 'Ayah Study' } },
    { path: '/progress', name: 'progress', component: () => import('./views/ProgressView.vue'), meta: { title: 'Progress' } },
    { path: '/search', name: 'search', component: () => import('./views/SearchView.vue'), meta: { title: 'Search' } },
    { path: '/glossary', name: 'glossary', component: () => import('./views/GlossaryView.vue'), meta: { title: 'Glossary' } },
    { path: '/account', name: 'account', component: () => import('./views/AccountView.vue'), meta: { title: 'Account' } },
    { path: '/privacy', name: 'privacy', component: () => import('./views/PrivacyView.vue'), meta: { title: 'Privacy' } },
    { path: '/about', name: 'about', component: () => import('./views/AboutView.vue'), meta: { title: 'About' } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
];

const router = createRouter({
    history: createWebHashHistory(),
    routes,
    scrollBehavior: (to, from, saved) => saved || (to.path !== from.path ? { top: 0 } : undefined)
});

router.afterEach(to => {
    // Lessons set their own title once their content loads.
    if (to.name === 'lesson' || to.name === 'checkpoint') return;
    document.title = to.meta.title === 'Home' ? 'Bayān | Quranic Arabic Study' : `${to.meta.title} | Bayān`;
});

export default router;
