<script setup>
import { NCard, NAlert } from 'naive-ui';
</script>

<template>
    <div class="about">
        <header class="page-head">
            <p class="kicker">About</p>
            <h1>About Bayān</h1>
            <p>Bayān teaches the Arabic of the Quran from first letters to full grammatical analysis, with quizzes, writing drills and progress tracking.</p>
        </header>

        <n-alert type="info" title="Disclaimer">
            An educational tool. Quranic text, translations and Iʿrab come from the third-party sources below; Bayān does not claim ownership of them.
            Please check important rulings with a qualified teacher.
        </n-alert>

        <n-card title="Data sources" class="section">
            <ul>
                <li><strong>Iʿrab:</strong> <a href="https://surahquran.com" target="_blank" rel="noopener">surahquran.com</a>, pre-fetched and stored with the site.</li>
                <li><strong>Translations:</strong> English and Urdu from <a href="https://quranapi.pages.dev" target="_blank" rel="noopener">quranapi.pages.dev</a>.</li>
                <li><strong>Word meanings:</strong> <a href="https://quran.com" target="_blank" rel="noopener">Quran.com</a>.</li>
                <li><strong>Roots and forms:</strong> <a href="https://corpus.quran.com" target="_blank" rel="noopener">Quranic Arabic Corpus</a> (morphology 0.4, © 2011 Kais Dukes, GPL, used with attribution).</li>
                <li><strong>Grammatical roles:</strong> MASAQ dataset, Sawalha et al. 2024, <a href="https://doi.org/10.17632/9yvrzxktmr.6" target="_blank" rel="noopener">Mendeley Data</a>, CC BY-NC 3.0.</li>
                <li><strong>Lessons:</strong> written for Bayān. The topic order follows widely taught Quranic Arabic curricula.</li>
            </ul>
        </n-card>

        <n-card title="Privacy" class="section">
            <p>Study progress is saved in your browser. If you create an account, your email address and progress are stored so they can follow you between devices; nothing else is collected and there is no tracking.</p>
            <p>Ayah Study requests word meanings directly from Quran.com from your device; see their privacy policy for how requests are handled.</p>
        </n-card>

        <n-card title="Contact" class="section">
            <p>Suggestions and corrections are welcome: <a href="mailto:tanveer.iqbal92@gmail.com">tanveer.iqbal92@gmail.com</a></p>
        </n-card>
    </div>
</template>

<style scoped>
.about { max-width: 52rem; }
.section { margin-top: 1rem; }
ul { padding-inline-start: 1.2rem; line-height: 1.8; }
p + p { margin-top: .75rem; }
</style>
