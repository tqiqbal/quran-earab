/* Shared theme for the Quran Grammar tools. */
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let chosenTheme;

try {
    chosenTheme = localStorage.getItem('quranGrammarTheme');
} catch {
    // The system theme is still available when storage is blocked.
}

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
}

applyTheme(chosenTheme || (systemTheme.matches ? 'dark' : 'light'));

document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.theme-toggle');
    const updateToggle = () => {
        toggle.setAttribute('aria-pressed', document.documentElement.dataset.theme === 'dark');
    };

    updateToggle();
    toggle.hidden = false;

    toggle.addEventListener('click', () => {
        chosenTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(chosenTheme);
        updateToggle();

        try {
            localStorage.setItem('quranGrammarTheme', chosenTheme);
        } catch {
            // The selected theme still applies for this page.
        }
    });

    systemTheme.addEventListener('change', ({ matches }) => {
        if (!chosenTheme) {
            applyTheme(matches ? 'dark' : 'light');
            updateToggle();
        }
    });
});
