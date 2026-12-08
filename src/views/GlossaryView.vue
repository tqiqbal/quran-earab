<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { NInput, NCard, NTag, NSpace, NEmpty, NSkeleton, NIcon, NButton } from 'naive-ui';
import { SearchOutline } from '@vicons/ionicons5';

const terms = ref(null);
const query = ref(String(useRoute().query.q || ''));
const area = ref('All');

onMounted(async () => {
    try {
        terms.value = await (await fetch('course/glossary.json')).json();
    } catch {
        terms.value = [];
    }
});

const practiseLink = computed(() => area.value === 'All' ? '/practice?tab=terms' : `/practice?tab=terms&area=${encodeURIComponent(area.value)}`);
const strip = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const areas = computed(() => ['All', ...new Set((terms.value || []).map(term => term.area))]);
const shown = computed(() => (terms.value || []).filter(term =>
    (area.value === 'All' || term.area === area.value) &&
    [term.ar, term.tr, term.en].some(text => strip(text).includes(strip(query.value.trim())))));
</script>

<template>
    <div>
        <header class="page-head">
            <p class="kicker">Glossary</p>
            <h1>Grammar terms</h1>
            <p>The Arabic terms used across the course, with a plain-English meaning and the lesson that teaches each one. Test yourself on them in Practice; the ones you miss come back for review.</p>
        </header>
        <n-space vertical>
            <n-space align="center">
                <router-link :to="practiseLink"><n-button type="primary" secondary>Practise {{ area === 'All' ? 'these terms' : area }}</n-button></router-link>
            </n-space>
            <n-input v-model:value="query" placeholder="Search in English, Arabic or transliteration" clearable style="max-width: 28rem">
                <template #prefix><n-icon><search-outline /></n-icon></template>
            </n-input>
            <n-space size="small">
                <n-tag v-for="name in areas" :key="name" checkable :checked="area === name" @update:checked="area = name">{{ name }}</n-tag>
            </n-space>
        </n-space>
        <n-skeleton v-if="!terms" height="300px" style="margin-top: 1rem" :sharp="false" />
        <n-empty v-else-if="!shown.length" description="No matching terms" style="margin-top: 2rem" />
        <div v-else class="grid-auto terms">
            <n-card v-for="term in shown" :key="term.ar" size="small">
                <div class="term-head">
                    <span class="term-ar" lang="ar" dir="rtl">{{ term.ar }}</span>
                    <n-tag size="tiny" round :bordered="false">{{ term.area }}</n-tag>
                </div>
                <p class="term-tr">{{ term.tr }}</p>
                <p class="term-en">{{ term.en }}</p>
                <router-link :to="`/learn/${term.lesson}`" class="term-link">Open lesson</router-link>
            </n-card>
        </div>
    </div>
</template>

<style scoped>
.terms { margin-top: 1.25rem; }
.term-head { display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
.term-ar { font: 1.6rem/1.6 var(--font-ar); color: var(--ink); }
.term-tr { color: var(--accent); font-style: italic; font-size: .9rem; }
.term-en { margin-top: .35rem; color: var(--ink-2); font-size: .92rem; line-height: 1.55; }
.term-link { display: inline-block; margin-top: .5rem; font-size: .85rem; }
</style>
