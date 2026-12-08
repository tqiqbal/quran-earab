import { reactive, watch } from 'vue';

const KEY = 'quranGrammarTheme';
const system = window.matchMedia('(prefers-color-scheme: dark)');
let saved = null;
try {
    saved = localStorage.getItem(KEY);
} catch {
    // Follow the system theme.
}

export const theme = reactive({ mode: saved || (system.matches ? 'dark' : 'light'), chosen: Boolean(saved) });

system.addEventListener('change', event => {
    if (!theme.chosen) theme.mode = event.matches ? 'dark' : 'light';
});

export function toggleTheme() {
    theme.mode = theme.mode === 'dark' ? 'light' : 'dark';
    theme.chosen = true;
}

watch(() => theme.mode, mode => {
    if (!theme.chosen) return;
    try {
        localStorage.setItem(KEY, mode);
    } catch {
        // The choice applies for this visit.
    }
});
