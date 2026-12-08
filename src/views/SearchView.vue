<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { NInput, NIcon, NCard, NEmpty, NSkeleton, NResult, NButton, NTag } from 'naive-ui';
import { SearchOutline, ArrowForwardOutline } from '@vicons/ionicons5';
import { loadIndex, search, ayahRef } from '../lib/search.js';
import { label } from '../lib/course.js';
import { isDone } from '../store/progress.js';

const route = useRoute();
const router = useRouter();
const index = ref(null);
const failed = ref(false);
const query = ref(String(route.query.q || ''));
const input = ref(null);
const shown = ref({ lesson: 12, term: 12, surah: 6 });

async function load() {
    failed.value = false;
    try { index.value = await loadIndex(); } catch { failed.value = true; }
}
onMounted(() => { load(); input.value?.focus(); });

// Keep the query in the address so a search can be shared or returned to.
let timer;
watch(query, value => {
    clearTimeout(timer);
    shown.value = { lesson: 12, term: 12, surah: 6 };
    timer = setTimeout(() => router.replace({ query: value.trim() ? { q: value } : {} }), 250);
});
// The page stays mounted while its address changes, so follow a new ?q= from outside (the header button, back and forward).
watch(() => route.query.q, value => {
    const wanted = String(value || '');
    if (wanted.trim() !== query.value.trim()) {
        clearTimeout(timer);
        query.value = wanted;
    }
    input.value?.focus();
});

const ayah = computed(() => index.value ? ayahRef(index.value, query.value) : null);
const hits = computed(() => index.value && !ayah.value ? search(index.value, query.value) : []);
const groups = computed(() => [
    { kind: 'lesson', name: 'Lessons', items: hits.value.filter(hit => hit.kind === 'lesson') },
    { kind: 'term', name: 'Glossary', items: hits.value.filter(hit => hit.kind === 'term') },
    { kind: 'surah', name: 'Surahs', items: hits.value.filter(hit => hit.kind === 'surah') }
].filter(group => group.items.length));

function openFirst() {
    const first = ayah.value || hits.value[0];
    if (first) router.push(first.to);
}
const examples = ['mubtadaʾ', 'إعراب', 'kāna', 'istiʿārah', 'Al-Mulk', '2:255'];
</script>

<template>
    <div>
        <header class="page-head">
            <p class="kicker">Search</p>
            <h1>Search the course</h1>
            <p>Find lessons, glossary terms and surahs. Type in English, Arabic or transliteration; vowel marks and accents are ignored. An ayah reference such as 2:255 opens it in Ayah Study.</p>
        </header>

        <n-input ref="input" v-model:value="query" size="large" clearable placeholder="Search lessons, terms and surahs" class="search-box"
            :input-props="{ 'aria-label': 'Search the course', enterkeyhint: 'search' }" @keydown.enter="openFirst">
            <template #prefix><n-icon><search-outline /></n-icon></template>
        </n-input>

        <n-result v-if="failed" status="warning" title="Search could not load" style="margin-top: 1.5rem">
            <template #footer><n-button @click="load">Retry</n-button></template>
        </n-result>
        <n-skeleton v-else-if="!index" height="240px" :sharp="false" style="margin-top: 1.25rem" />

        <div v-else-if="!query.trim()" class="examples">
            <span class="muted">Try</span>
            <n-tag v-for="example in examples" :key="example" round checkable @click="query = example">
                <span v-html="label(example)" />
            </n-tag>
        </div>

        <template v-else>
            <router-link v-if="ayah" :to="ayah.to" class="ayah-jump">
                <n-card size="small" hoverable>
                    <div class="row">
                        <span>Open <strong>{{ ayah.title }}</strong> in Ayah Study</span>
                        <span class="ar-name" lang="ar" dir="rtl">{{ ayah.ar }}</span>
                        <n-icon><arrow-forward-outline /></n-icon>
                    </div>
                </n-card>
            </router-link>

            <n-empty v-if="!groups.length && !ayah" :description="`Nothing matches “${query.trim()}”.`" style="margin-top: 2.5rem" />

            <p v-else-if="groups.length" class="muted count" role="status">{{ hits.length }} result{{ hits.length === 1 ? '' : 's' }}</p>

            <section v-for="group in groups" :key="group.kind" class="group">
                <h2>{{ group.name }} <span class="muted">{{ group.items.length }}</span></h2>
                <n-card size="small" content-style="padding: 0">
                    <router-link v-for="hit in group.items.slice(0, shown[group.kind])" :key="hit.to" :to="hit.to" class="hit">
                        <div class="hit-head">
                            <span class="hit-title" v-html="label(hit.title)" />
                            <span v-if="hit.ar" class="ar-name" lang="ar" dir="rtl">{{ hit.ar }}</span>
                            <n-tag v-if="hit.kind === 'lesson' && isDone(hit.id)" size="tiny" round type="success" :bordered="false">Done</n-tag>
                        </div>
                        <div class="hit-meta muted" v-html="label(hit.meta)" />
                        <p v-if="hit.snippet" class="hit-snippet" v-html="hit.snippet" />
                    </router-link>
                </n-card>
                <n-button v-if="group.items.length > shown[group.kind]" quaternary type="primary" class="more" @click="shown[group.kind] = group.items.length">
                    Show all {{ group.items.length }}
                </n-button>
            </section>
        </template>
    </div>
</template>

<style scoped>
.search-box { max-width: 40rem; }
.examples { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin-top: 1rem; }
.count { margin: 1rem 0 0; font-size: .875rem; }
.ayah-jump { display: block; margin-top: 1rem; max-width: 40rem; text-decoration: none; color: inherit; }
.row { display: flex; align-items: center; gap: .75rem; }
.row > span:first-child { flex: 1; }
.group { margin-top: 1.5rem; }
.group h2 { font-size: 1.15rem; margin-bottom: .5rem; }
.group h2 .muted { font: 400 .9rem 'DM Sans', sans-serif; margin-inline-start: .35rem; }
.hit { display: block; padding: .8rem 1rem; text-decoration: none; color: inherit; border-top: 1px solid var(--line); }
.hit:first-child { border-top: 0; }
.hit:hover, .hit:focus-visible { background: var(--brand-soft); }
.hit-head { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
.hit-title { font-weight: 600; color: var(--ink); }
.ar-name { font: 1.2rem/1.5 var(--font-ar); color: var(--ink); }
.hit-meta { font-size: .82rem; margin-top: .1rem; }
.hit-snippet { margin-top: .35rem; font-size: .9rem; line-height: 1.6; color: var(--ink-2); overflow-wrap: anywhere; }
.hit-snippet :deep(mark) { background: var(--brand-soft); color: var(--ink); border-radius: 4px; padding: 0 .15em; box-shadow: inset 0 -2px 0 var(--brand); }
.more { margin-top: .35rem; }
</style>
