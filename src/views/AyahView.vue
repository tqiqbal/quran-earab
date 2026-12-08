<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import {
    NCard, NSelect, NInputNumber, NButton, NSpace, NIcon, NTabs, NTabPane, NSkeleton, NAlert, NDrawer,
    NDrawerContent, NDescriptions, NDescriptionsItem, NTag, NSpin, NEmpty, NButtonGroup, useLoadingBar
} from 'naive-ui';
import { ChevronBack, ChevronForward, OpenOutline, CheckmarkCircle, SearchOutline } from '@vicons/ionicons5';
import { loadSurahs, surahMatches, parseReference, loadAyah, loadWords, analyseWord } from '../lib/quran.js';
import { progress, recordAyah, lastAyah } from '../store/progress.js';

const route = useRoute();
const router = useRouter();
const loadingBar = useLoadingBar();

const surahs = ref([]);
const surahError = ref(false);
const pickSurah = ref(null);
const pickAyah = ref(1);
const quick = ref('');
const quickError = ref('');

const ayah = ref(null);
const ayahError = ref(false);
const loading = ref(false);
const words = ref(null);
const wordsError = ref(false);

const drawer = ref(false);
const wordIndex = ref(-1);
const analysis = ref(null);
const analysing = ref(false);

const surahNumber = computed(() => Number(route.params.surah) || null);
const ayahNumber = computed(() => Number(route.params.ayah) || null);
const surah = computed(() => surahs.value[(surahNumber.value || 0) - 1]);
const key = computed(() => `${surahNumber.value}:${ayahNumber.value}`);
const resume = computed(() => lastAyah());
const studied = computed(() => Boolean(progress.ayahs[key.value]));
const narrow = ref(window.matchMedia('(max-width: 800px)').matches);
const showPicker = ref(false);

const surahOptions = computed(() => surahs.value.map((item, index) => ({
    label: `${index + 1}. ${item.surahName} · ${item.surahNameArabic}`,
    value: index + 1,
    item
})));
const filter = (pattern, option) => surahMatches(option.item, option.value, pattern);
const maxAyah = computed(() => surahs.value[(pickSurah.value || 1) - 1]?.totalAyah || 1);

const examples = [
    ['Al-Fātiḥah 1:1', 1, 1], ['Āyat al-Kursī 2:255', 2, 255], ['Al-Ikhlāṣ 112:1', 112, 1],
    ['Yā-Sīn 36:82', 36, 82], ['Ar-Raḥmān 55:13', 55, 13], ['Al-ʿAṣr 103:2', 103, 2]
];

async function loadSurahList() {
    surahError.value = false;
    try {
        surahs.value = await loadSurahs();
    } catch {
        surahError.value = true;
    }
}

function go(surahNo, ayahNo, word) {
    showPicker.value = false;
    router.push({ name: 'ayah', params: { surah: surahNo, ayah: ayahNo }, query: word ? { word } : {} });
}

function submitPick() {
    if (pickSurah.value) go(pickSurah.value, Math.min(Math.max(pickAyah.value || 1, 1), maxAyah.value));
}

function submitQuick() {
    quickError.value = '';
    const reference = parseReference(quick.value);
    let match = reference;
    if (!reference) {
        const found = surahs.value.findIndex((item, index) => surahMatches(item, index + 1, quick.value));
        match = found >= 0 ? { surah: found + 1 } : null;
    }
    if (!match || !surahs.value[match.surah - 1]) {
        quickError.value = 'No matching surah. Try a name such as “Kahf” or a reference such as 18:10.';
        return;
    }
    const total = surahs.value[match.surah - 1].totalAyah;
    if (match.ayah && (match.ayah < 1 || match.ayah > total)) {
        quickError.value = `${surahs.value[match.surah - 1].surahName} has ${total} ayahs.`;
        return;
    }
    quick.value = '';
    go(match.surah, match.ayah || 1);
}

async function loadCurrent() {
    if (!surahNumber.value) {
        ayah.value = null;
        return;
    }
    if (!surahs.value.length) await loadSurahList();
    if (!surah.value) return router.replace('/ayah');
    if (!ayahNumber.value || ayahNumber.value > surah.value.totalAyah) {
        return router.replace({ name: 'ayah', params: { surah: surahNumber.value, ayah: 1 } });
    }
    pickSurah.value = surahNumber.value;
    pickAyah.value = ayahNumber.value;

    const requested = key.value;
    loading.value = true;
    ayahError.value = false;
    words.value = null;
    wordsError.value = false;
    loadingBar.start();
    try {
        const data = await loadAyah(surahNumber.value, ayahNumber.value);
        if (requested !== key.value) return;
        ayah.value = data;
        recordAyah(surahNumber.value, ayahNumber.value);
        loadingBar.finish();
    } catch {
        if (requested !== key.value) return;
        ayahError.value = true;
        loadingBar.error();
    } finally {
        if (requested === key.value) loading.value = false;
    }
    loadWordList(requested);
}

async function loadWordList(requested = key.value) {
    wordsError.value = false;
    try {
        const list = await loadWords(surahNumber.value, ayahNumber.value);
        if (requested !== key.value) return;
        words.value = list;
        const linked = Number(route.query.word);
        if (linked >= 1 && linked <= list.length) openWord(linked - 1, false);
    } catch {
        if (requested === key.value) wordsError.value = true;
    }
}

async function openWord(index, updateUrl = true) {
    wordIndex.value = index;
    drawer.value = true;
    analysis.value = null;
    analysing.value = true;
    if (updateUrl) router.replace({ query: { word: index + 1 } });
    const requested = `${key.value}#${index}`;
    const result = await analyseWord(key.value, words.value, index);
    if (requested === `${key.value}#${wordIndex.value}`) {
        analysis.value = result;
        analysing.value = false;
    }
}

function closeWord() {
    if (route.query.word) router.replace({ query: {} });
}

const word = computed(() => words.value?.[wordIndex.value]);

function onKey(event) {
    if (event.target.closest('input, textarea, [contenteditable]') || !ayah.value) return;
    if (drawer.value) {
        if (event.key === 'ArrowLeft' && wordIndex.value < words.value.length - 1) openWord(wordIndex.value + 1);
        if (event.key === 'ArrowRight' && wordIndex.value > 0) openWord(wordIndex.value - 1);
        return;
    }
    if (event.key === 'ArrowRight' && ayahNumber.value > 1) go(surahNumber.value, ayahNumber.value - 1);
    if (event.key === 'ArrowLeft' && ayahNumber.value < surah.value.totalAyah) go(surahNumber.value, ayahNumber.value + 1);
}

onMounted(() => {
    loadSurahList();
    window.addEventListener('keydown', onKey);
    window.matchMedia('(max-width: 800px)').addEventListener('change', event => { narrow.value = event.matches; });
});
watch(() => [route.params.surah, route.params.ayah], () => {
    drawer.value = false;
    loadCurrent();
}, { immediate: true });
watch(pickSurah, value => { if (value !== surahNumber.value) pickAyah.value = 1; });
</script>

<template>
    <div>
        <header class="page-head">
            <p class="kicker">Nahw · Iʿrab</p>
            <h1>Ayah Study <span class="h1-ar" lang="ar" dir="rtl">إِعْرَابُ الْآيَة</span></h1>
            <p>Choose any ayah to see its translation and word meanings. Tap a word for its root, form and grammatical role, then read the full classical Iʿrab.</p>
        </header>

        <n-card class="picker" size="small">
            <n-alert v-if="surahError" type="warning" title="The surah list could not load">
                <n-button size="small" @click="loadSurahList">Retry</n-button>
            </n-alert>
            <div v-else-if="narrow && surahNumber && !showPicker" class="picker-compact">
                <span><strong>{{ surah?.surahName }}</strong> {{ key }}</span>
                <n-button size="small" secondary @click="showPicker = true">Change ayah</n-button>
            </div>
            <div v-else class="picker-grid">
                <form class="quick" @submit.prevent="submitQuick">
                    <label for="quick">Go to</label>
                    <n-space :wrap="false">
                        <input id="quick" v-model="quick" class="quick-input" placeholder="18:10, Kahf, الكهف" autocomplete="off" />
                        <n-button attr-type="submit" type="primary" secondary aria-label="Go">
                            <template #icon><n-icon><search-outline /></n-icon></template>
                        </n-button>
                    </n-space>
                    <small v-if="quickError" class="error">{{ quickError }}</small>
                </form>
                <div class="field">
                    <label>Surah</label>
                    <n-select v-model:value="pickSurah" :options="surahOptions" filterable :filter="filter" placeholder="Search surahs" :loading="!surahs.length" />
                </div>
                <div class="field small">
                    <label>Ayah <span class="muted">1–{{ maxAyah }}</span></label>
                    <n-input-number v-model:value="pickAyah" :min="1" :max="maxAyah" :disabled="!pickSurah" />
                </div>
                <n-button type="primary" class="pick-go" :disabled="!pickSurah" @click="submitPick">Study ayah</n-button>
            </div>
            <n-space v-if="!surahNumber" class="examples" size="small">
                <span class="muted">Try:</span>
                <n-button v-if="resume" size="small" type="primary" secondary @click="go(resume[0], resume[1])">Resume {{ resume[0] }}:{{ resume[1] }}</n-button>
                <n-button v-for="[label, s, a] in examples" :key="label" size="small" round @click="go(s, a)">{{ label }}</n-button>
            </n-space>
        </n-card>

        <template v-if="surahNumber">
            <n-alert v-if="ayahError" type="error" title="This ayah could not load" style="margin-top: 1rem">
                Check your connection and try again. <n-button size="small" @click="loadCurrent">Retry</n-button>
            </n-alert>

            <div v-else-if="loading && !ayah" class="stack" style="margin-top: 1rem"><n-skeleton height="200px" :sharp="false" /><n-skeleton height="160px" :sharp="false" /></div>

            <n-spin v-else-if="ayah" :show="loading" :delay="200">
                <n-card class="ayah-card">
                    <div class="ayah-top">
                        <div>
                            <h2>{{ surah?.surahName }} <span lang="ar" dir="rtl" class="surah-ar">{{ surah?.surahNameArabic }}</span></h2>
                            <p class="muted">{{ surah?.surahNameTranslation }} · Ayah {{ ayahNumber }} of {{ surah?.totalAyah }}</p>
                        </div>
                        <n-space align="center">
                            <n-tag v-if="studied" type="success" round :bordered="false" size="small">
                                <template #icon><n-icon><checkmark-circle /></n-icon></template>Studied
                            </n-tag>
                            <n-button-group>
                                <n-button :disabled="ayahNumber <= 1" aria-label="Previous ayah" @click="go(surahNumber, ayahNumber - 1)">
                                    <template #icon><n-icon><chevron-back /></n-icon></template>
                                </n-button>
                                <n-button :disabled="ayahNumber >= surah?.totalAyah" aria-label="Next ayah" @click="go(surahNumber, ayahNumber + 1)">
                                    <template #icon><n-icon><chevron-forward /></n-icon></template>
                                </n-button>
                            </n-button-group>
                        </n-space>
                    </div>
                    <p class="quran ayah-text" lang="ar" dir="rtl">{{ ayah.arabic }} <span class="ayah-no">﴿{{ ayahNumber.toLocaleString('ar-EG') }}﴾</span></p>
                    <n-tabs type="segment" size="small" class="translations">
                        <n-tab-pane name="en" tab="English"><p class="translation">{{ ayah.english }}</p></n-tab-pane>
                        <n-tab-pane name="ur" tab="اردو"><p class="urdu" lang="ur">{{ ayah.urdu }}</p></n-tab-pane>
                    </n-tabs>
                </n-card>

                <n-card class="section" title="Word by word">
                    <template #header-extra><span class="muted small">Tap a word to analyse it</span></template>
                    <n-skeleton v-if="!words && !wordsError" height="90px" :sharp="false" />
                    <n-alert v-else-if="wordsError" type="warning" title="Word meanings are temporarily unavailable">
                        <n-space>
                            <n-button size="small" @click="loadWordList()">Retry</n-button>
                            <a :href="`https://corpus.quran.com/wordbyword.jsp?chapter=${surahNumber}&verse=${ayahNumber}`" target="_blank" rel="noopener">Read on the Quranic Arabic Corpus</a>
                        </n-space>
                    </n-alert>
                    <ul v-else class="word-grid">
                        <li v-for="(item, index) in words" :key="index">
                            <button type="button" class="word-tile" :class="{ active: drawer && wordIndex === index }" @click="openWord(index)">
                                <span class="w-ar" lang="ar" dir="rtl">{{ item.arabic }}</span>
                                <span class="w-en">{{ item.meaning }}</span>
                            </button>
                        </li>
                    </ul>
                    <p v-if="words" class="credit muted">Word meanings from <a :href="`https://quran.com/${surahNumber}/${ayahNumber}`" target="_blank" rel="noopener">Quran.com</a></p>
                </n-card>

                <n-card class="section" title="Iʿrab · إعراب">
                    <template #header-extra>
                        <a :href="ayah.source" target="_blank" rel="noopener" class="small">Source <n-icon><open-outline /></n-icon></a>
                    </template>
                    <div v-if="ayah.irab" class="irab" lang="ar" dir="rtl" v-html="ayah.irab" />
                    <n-empty v-else description="Iʿrab is not available for this ayah right now." />
                </n-card>
            </n-spin>
        </template>

        <n-drawer v-model:show="drawer" :placement="narrow ? 'bottom' : 'right'" :width="420" :height="'72vh'" @after-leave="closeWord">
            <n-drawer-content v-if="word" closable :native-scrollbar="false">
                <template #header>Word {{ wordIndex + 1 }} of {{ words.length }} · {{ key }}</template>
                <p class="drawer-word" lang="ar" dir="rtl">{{ word.arabic }}</p>
                <p class="drawer-meaning">{{ word.meaning }}</p>
                <n-spin :show="analysing">
                    <n-descriptions v-if="analysis" :column="1" label-placement="top" bordered size="small">
                        <n-descriptions-item label="Root">
                            <span v-if="analysis.roots.length" class="ar" lang="ar" dir="rtl">{{ analysis.roots.join(' / ') }}</span>
                            <span v-else class="muted">{{ analysis.noRoot }}</span>
                        </n-descriptions-item>
                        <n-descriptions-item label="Sarf form">{{ analysis.forms.join(' / ') || 'No form listed' }}</n-descriptions-item>
                        <n-descriptions-item label="Grammatical role">
                            <template v-if="analysis.roles.length">
                                <div v-for="(role, i) in analysis.roles" :key="i" class="role">
                                    <span v-if="role.segment" class="ar" lang="ar" dir="rtl">{{ role.segment }}</span>
                                    {{ role.role }}
                                </div>
                            </template>
                            <span v-else class="muted">{{ analysis.roleNote }}</span>
                        </n-descriptions-item>
                    </n-descriptions>
                    <div v-else style="min-height: 180px" />
                </n-spin>
                <n-alert v-if="analysis?.partial" type="warning" style="margin-top: .75rem">Some annotations could not load. Reopen the word to retry.</n-alert>
                <n-space vertical style="margin-top: 1rem">
                    <router-link v-if="analysis?.lesson" :to="`/learn/${analysis.lesson[0]}`">
                        <n-button secondary type="primary" block>Study in Sarf · {{ analysis.lesson[1] }}</n-button>
                    </router-link>
                    <a :href="`https://corpus.quran.com/wordmorphology.jsp?location=(${key}:${wordIndex + 1})`" target="_blank" rel="noopener" class="small">
                        Check this word in the Quranic Arabic Corpus <n-icon><open-outline /></n-icon>
                    </a>
                </n-space>
                <template #footer>
                    <n-space justify="space-between" style="width: 100%">
                        <n-button :disabled="wordIndex <= 0" @click="openWord(wordIndex - 1)">
                            <template #icon><n-icon><chevron-forward /></n-icon></template>Previous
                        </n-button>
                        <n-button :disabled="wordIndex >= words.length - 1" icon-placement="right" @click="openWord(wordIndex + 1)">
                            Next<template #icon><n-icon><chevron-back /></n-icon></template>
                        </n-button>
                    </n-space>
                </template>
            </n-drawer-content>
        </n-drawer>
    </div>
</template>

<style scoped>
.h1-ar { font: 1.6rem var(--font-ar); color: var(--accent); margin-inline-start: .5rem; }
.picker-grid { display: grid; grid-template-columns: minmax(12rem, 1fr) minmax(14rem, 1.4fr) 8rem auto; gap: .9rem; align-items: end; }
.picker label { display: block; margin-bottom: .3rem; font-size: .85rem; font-weight: 600; }
.quick-input {
    width: 100%;
    min-width: 0;
    height: 34px;
    padding: 0 .7rem;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: transparent;
    color: var(--ink);
    font: inherit;
}
.quick-input:focus { outline: 2px solid var(--brand); outline-offset: -1px; }
.error { color: var(--wrong); }
.examples { margin-top: .9rem; }
.picker-compact { display: flex; justify-content: space-between; align-items: center; gap: .75rem; }
.ayah-card, .section { margin-top: 1rem; }
.ayah-top { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
.ayah-top h2 { font-size: 1.5rem; }
.surah-ar { font: 1.4rem var(--font-ar); color: var(--accent); }
.ayah-text { margin: 1.25rem 0; font-size: clamp(1.7rem, 3.6vw, 2.4rem); line-height: 2.3; }
.ayah-no { color: var(--accent); font-size: .8em; }
.translation { font: 1.15rem/1.7 var(--font-display); color: var(--ink-2); padding-top: .5rem; }
.urdu { padding-top: .5rem; }
.small { font-size: .85rem; }
.credit { margin-top: .9rem; font-size: .8rem; }
.drawer-word { font: 3rem/1.6 var(--font-quran); text-align: center; color: var(--ink); }
.drawer-meaning { text-align: center; font: italic 1.15rem var(--font-display); margin-bottom: 1rem; color: var(--ink-2); }
.role + .role { margin-top: .3rem; }
.role .ar { margin-inline-end: .5rem; color: var(--accent); }
@media (max-width: 800px) {
    .picker-grid { grid-template-columns: 1fr 7rem; }
    .quick, .picker-grid .field:not(.small) { grid-column: 1 / -1; }
    .pick-go { grid-column: 1 / -1; }
}
</style>
