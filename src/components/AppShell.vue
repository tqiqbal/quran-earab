<script setup>
import { computed, h, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import { NLayout, NLayoutSider, NLayoutHeader, NLayoutContent, NMenu, NButton, NIcon, NDrawer, NDrawerContent, NTooltip, NTag } from 'naive-ui';
import {
    HomeOutline, SchoolOutline, BarbellOutline, BookOutline, StatsChartOutline, LibraryOutline,
    PersonCircleOutline, InformationCircleOutline, MoonOutline, SunnyOutline, MenuOutline, FlameOutline, SearchOutline, CloudOfflineOutline
} from '@vicons/ionicons5';
import { theme, toggleTheme } from '../lib/theme.js';
import { auth, sync, displayName, streak, accountsEnabled } from '../store/progress.js';
import BrandMark from './BrandMark.vue';

const route = useRoute();
const router = useRouter();

// After a sign-in link has been used, reopen the page the learner started from.
watch(() => auth.returnTo, route => {
    if (!route) return;
    auth.returnTo = null;
    router.replace(route);
}, { immediate: true });

// "/" opens search from anywhere, unless the learner is typing in a field.
function onKey(event) {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    if (route.name !== 'search') router.push('/search');
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
const collapsed = ref(false);
const drawer = ref(false);

const icon = component => () => h(NIcon, null, { default: () => h(component) });
const link = (to, label) => () => h(RouterLink, { to }, { default: () => label });

const items = [
    { key: 'home', to: '/', label: 'Home', icon: HomeOutline },
    { key: 'learn', to: '/learn', label: 'Course', icon: SchoolOutline },
    { key: 'practice', to: '/practice', label: 'Practice', icon: BarbellOutline },
    { key: 'ayah', to: '/ayah', label: 'Ayah Study', icon: BookOutline },
    { key: 'progress', to: '/progress', label: 'Progress', icon: StatsChartOutline },
    { key: 'glossary', to: '/glossary', label: 'Glossary', icon: LibraryOutline }
];
const secondary = [
    { key: 'account', to: '/account', label: 'Account', icon: PersonCircleOutline },
    { key: 'about', to: '/about', label: 'About', icon: InformationCircleOutline }
];

const menuOptions = computed(() => [
    ...items.map(item => ({ key: item.key, label: link(item.to, item.label), icon: icon(item.icon) })),
    { type: 'divider', key: 'divider' },
    ...secondary.map(item => ({
        key: item.key,
        label: link(item.to, item.key === 'account' && auth.user ? displayName.value : item.label),
        icon: icon(item.icon)
    }))
]);

const active = computed(() => ['lesson', 'checkpoint'].includes(route.name) ? 'learn' : String(route.name));
const mobileTabs = items.slice(0, 5);
</script>

<template>
    <n-layout has-sider class="shell">
        <n-layout-sider
            class="shell-sider"
            bordered
            collapse-mode="width"
            :collapsed-width="64"
            :width="232"
            :collapsed="collapsed"
            show-trigger="arrow-circle"
            @collapse="collapsed = true"
            @expand="collapsed = false"
        >
            <router-link to="/" class="sider-brand" aria-label="Bayān home">
                <brand-mark />
                <span v-if="!collapsed">Bayān</span>
            </router-link>
            <n-menu :value="active" :options="menuOptions" :collapsed="collapsed" :collapsed-width="64" :indent="20" />
        </n-layout-sider>

        <n-layout class="shell-main">
            <n-layout-header class="shell-header" bordered>
                <n-button class="mobile-only" quaternary circle aria-label="Open menu" @click="drawer = true">
                    <template #icon><n-icon><menu-outline /></n-icon></template>
                </n-button>
                <router-link to="/" class="header-brand mobile-only" aria-label="Bayān home">
                    <brand-mark /> Bayān
                </router-link>
                <span class="header-title desktop-only">{{ route.meta.title }}</span>
                <div class="header-actions">
                    <n-tooltip>
                        <template #trigger>
                            <router-link to="/search" aria-label="Search the course" class="search-link">
                                <n-button quaternary circle tabindex="-1" aria-hidden="true">
                                    <template #icon><n-icon><search-outline /></n-icon></template>
                                </n-button>
                            </router-link>
                        </template>
                        Search (press /)
                    </n-tooltip>
                    <n-tooltip>
                        <template #trigger>
                            <n-tag round :bordered="false" type="warning" class="streak-tag">
                                <template #icon><n-icon><flame-outline /></n-icon></template>
                                {{ streak }}
                            </n-tag>
                        </template>
                        Day streak
                    </n-tooltip>
                    <n-button quaternary circle :aria-label="theme.mode === 'dark' ? 'Use light theme' : 'Use dark theme'" @click="toggleTheme">
                        <template #icon>
                            <n-icon><sunny-outline v-if="theme.mode === 'dark'" /><moon-outline v-else /></n-icon>
                        </template>
                    </n-button>
                    <n-tooltip v-if="auth.user && ['offline', 'error'].includes(sync.status)">
                        <template #trigger>
                            <router-link to="/account" class="sync-alert" :aria-label="sync.status === 'offline' ? 'Offline: progress will sync when you reconnect' : 'Progress could not sync'">
                                <n-icon size="20"><cloud-offline-outline /></n-icon>
                            </router-link>
                        </template>
                        {{ sync.status === 'offline' ? 'Offline. Your progress is saved here and will sync when you reconnect.' : 'Your progress could not sync. Open Account to try again.' }}
                    </n-tooltip>
                    <router-link to="/account" class="desktop-only">
                        <n-button size="small" :type="auth.user ? 'default' : 'primary'" :secondary="!auth.user">
                            {{ auth.user ? displayName : accountsEnabled ? 'Sign in' : 'Account' }}
                        </n-button>
                    </router-link>
                </div>
            </n-layout-header>

            <n-layout-content class="shell-content" content-class="shell-content-inner">
                <router-view v-slot="{ Component }">
                    <!-- Pages that keep their own state in the address (Ayah Study, Search) stay mounted as it changes. -->
                    <component :is="Component" :key="['ayah', 'search'].includes(route.name) ? route.name : route.fullPath" />
                </router-view>
                <footer class="shell-footer">
                    <span>Bayān · Quranic Arabic study</span>
                    <nav>
                        <router-link to="/about">About</router-link>
                        <router-link to="/privacy">Privacy</router-link>
                        <a href="haadi.html">Haadi</a>
                    </nav>
                </footer>
            </n-layout-content>
        </n-layout>
    </n-layout>

    <nav class="bottom-nav mobile-only" aria-label="Main">
        <router-link v-for="item in mobileTabs" :key="item.key" :to="item.to" :class="{ active: active === item.key }">
            <n-icon size="22"><component :is="item.icon" /></n-icon>
            <span>{{ item.label === 'Ayah Study' ? 'Ayah' : item.label }}</span>
        </router-link>
    </nav>

    <n-drawer v-model:show="drawer" placement="left" :width="260">
        <n-drawer-content :native-scrollbar="false" body-content-style="padding: 0">
            <router-link to="/" class="sider-brand" @click="drawer = false"><brand-mark /> Bayān</router-link>
            <n-menu :value="active" :options="menuOptions" @update:value="drawer = false" />
        </n-drawer-content>
    </n-drawer>
</template>
