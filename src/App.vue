<script setup>
import { computed, ref, watch } from 'vue';
import { NConfigProvider, NMessageProvider, NDialogProvider, NLoadingBarProvider, darkTheme, NGlobalStyle } from 'naive-ui';
import AppShell from './components/AppShell.vue';
import { theme } from './lib/theme.js';

const dark = computed(() => theme.mode === 'dark');
const font = "'DM Sans', system-ui, sans-serif";

const overrides = computed(() => dark.value ? {
    common: {
        primaryColor: '#8fc7a4', primaryColorHover: '#a8d8b9', primaryColorPressed: '#78b08e', primaryColorSuppl: '#8fc7a4',
        fontFamily: font, borderRadius: '8px',
        bodyColor: '#141c18', cardColor: '#1b2621', modalColor: '#1b2621', popoverColor: '#22302a',
        infoColor: '#8fb8d6', successColor: '#8fc7a4', warningColor: '#e0b77e', errorColor: '#f0a39a'
    },
    Layout: { color: '#141c18', siderColor: '#18221d', headerColor: '#18221d' },
    Card: { borderRadius: '14px' }
} : {
    common: {
        primaryColor: '#254c3e', primaryColorHover: '#2f6150', primaryColorPressed: '#18392f', primaryColorSuppl: '#2f6150',
        fontFamily: font, borderRadius: '8px',
        bodyColor: '#f7f6f0', cardColor: '#fdfcf8', modalColor: '#fdfcf8',
        textColorBase: '#273c33', textColor1: '#273c33', textColor2: '#3f5147', textColor3: '#5d6b62',
        infoColor: '#2c6a8f', successColor: '#2f7a52', warningColor: '#a4661a', errorColor: '#a33b30'
    },
    Layout: { color: '#f7f6f0', siderColor: '#fcfbf6', headerColor: '#fcfbf6' },
    Card: { borderRadius: '14px' }
});

watch(dark, value => {
    document.documentElement.dataset.theme = value ? 'dark' : 'light';
}, { immediate: true });
</script>

<template>
    <n-config-provider :theme="dark ? darkTheme : null" :theme-overrides="overrides">
        <n-global-style />
        <n-loading-bar-provider>
            <n-message-provider placement="bottom">
                <n-dialog-provider>
                    <app-shell />
                </n-dialog-provider>
            </n-message-provider>
        </n-loading-bar-provider>
    </n-config-provider>
</template>
