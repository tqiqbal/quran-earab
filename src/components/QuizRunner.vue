<script setup>
/*
 * Runs a multiple-choice quiz. Each question: { q, options, a, why, ar?, ref? }.
 * Emits `answer` after each question and `finish` with [{ index, right, ref }].
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { NProgress, NButton, NAlert, NSpace } from 'naive-ui';
import { rich, shuffle } from '../lib/course.js';

const props = defineProps({
    questions: { type: Array, required: true },
    shuffleQuestions: { type: Boolean, default: false }
});
const emit = defineEmits(['answer', 'finish']);

const order = ref([]);
const position = ref(0);
const options = ref([]);
const chosen = ref(null);
const answers = ref([]);
const prompt = ref(null);

const current = computed(() => props.questions[order.value[position.value]]);
const finished = computed(() => position.value >= order.value.length);
const percent = computed(() => Math.round((answers.value.length / Math.max(order.value.length, 1)) * 100));

function prepare() {
    const indexes = props.questions.map((_, index) => index);
    order.value = props.shuffleQuestions ? shuffle(indexes) : indexes;
    position.value = 0;
    answers.value = [];
    ask();
}

function ask() {
    chosen.value = null;
    if (finished.value) return;
    options.value = shuffle(current.value.options.map((text, index) => ({ text, right: index === current.value.a })));
    nextTick(() => prompt.value?.focus({ preventScroll: true }));
}

function choose(option) {
    if (chosen.value) return;
    chosen.value = option;
    const answer = { index: order.value[position.value], right: option.right, ref: current.value.ref };
    answers.value.push(answer);
    emit('answer', answer);
}

function next() {
    position.value += 1;
    if (finished.value) emit('finish', answers.value);
    else ask();
}

function onKey(event) {
    if (event.target.closest?.('input, textarea')) return;
    if (!chosen.value && /^[1-4]$/.test(event.key)) {
        const option = options.value[Number(event.key) - 1];
        if (option) choose(option);
    } else if (chosen.value && event.key === 'Enter') {
        event.preventDefault();
        next();
    }
}

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
watch(() => props.questions, prepare, { immediate: true });

defineExpose({ restart: prepare });
</script>

<template>
    <div class="quiz">
        <template v-if="!finished && current">
            <div class="quiz-meta">
                <span class="muted">Question {{ position + 1 }} of {{ order.length }}</span>
                <n-progress type="line" :percentage="percent" :show-indicator="false" :height="6" style="max-width: 12rem" />
            </div>
            <h3 ref="prompt" tabindex="-1" class="quiz-prompt" v-html="rich(current.q)" />
            <p v-if="current.ar && current.mark === undefined" class="quran" lang="ar" dir="rtl">{{ current.ar }}</p>
            <p v-else-if="current.ar" class="quran" lang="ar" dir="rtl">
                <template v-for="(word, i) in current.ar.split(' ')" :key="i"><mark v-if="i === current.mark" class="marked">{{ word }}</mark><template v-else>{{ word }}</template>{{ ' ' }}</template>
            </p>
            <div class="quiz-options" role="group" aria-label="Answers">
                <button
                    v-for="(option, i) in options"
                    :key="i"
                    type="button"
                    class="quiz-option"
                    :class="{ right: chosen && option.right, wrong: chosen === option && !option.right }"
                    :disabled="Boolean(chosen)"
                    @click="choose(option)"
                >
                    <span class="key" aria-hidden="true">{{ i + 1 }}</span><span v-html="rich(option.text)" />
                </button>
            </div>
            <div v-if="chosen" class="quiz-feedback" role="status">
                <n-alert :type="chosen.right ? 'success' : 'error'" :title="chosen.right ? 'Correct' : 'Not quite'" :show-icon="true">
                    <span class="quiz-why" v-html="rich(current.why)" />
                </n-alert>
                <n-space justify="end" style="margin-top: .75rem">
                    <n-button type="primary" @click="next">
                        {{ position === order.length - 1 ? 'See result' : 'Next question' }}
                    </n-button>
                </n-space>
            </div>
            <p v-else class="muted quiz-hint desktop-only">Tip: press 1–4 to answer, Enter to continue.</p>
        </template>
        <slot v-else name="result" :answers="answers" :restart="prepare" />
    </div>
</template>

<style scoped>
.quiz-meta { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: .6rem; font-size: .875rem; }
.quiz-prompt { outline: none; margin-bottom: 1rem; }
.quiz-feedback { margin-top: 1rem; }
.quiz-hint { margin-top: .75rem; font-size: .8rem; }
.quran { margin-bottom: 1rem; text-align: center; }
.marked { background: var(--brand-soft); color: inherit; border-radius: 6px; padding: 0 .2em; box-shadow: inset 0 -2px 0 var(--brand); }
</style>
