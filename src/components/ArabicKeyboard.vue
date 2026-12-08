<script setup>
/* On-screen Arabic keys for learners without an Arabic keyboard. */
const model = defineModel({ type: String, default: '' });

const rows = [
    ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
    ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط', 'ذ'],
    ['ء', 'أ', 'إ', 'آ', 'ؤ', 'ئ', 'ى', 'ة', 'و', 'ز', 'ر', 'ظ']
];
const marks = [
    ['َ', 'fatḥah'], ['ِ', 'kasrah'], ['ُ', 'ḍammah'], ['ْ', 'sukūn'],
    ['ّ', 'shaddah'], ['ً', 'tanwīn a'], ['ٍ', 'tanwīn i'], ['ٌ', 'tanwīn u']
];

const type = key => { model.value += key; };
const back = () => { model.value = [...model.value].slice(0, -1).join(''); };
</script>

<template>
    <div class="keyboard" dir="rtl" role="group" aria-label="Arabic keyboard">
        <div v-for="(row, r) in rows" :key="r" class="row">
            <button v-for="key in row" :key="key" type="button" lang="ar" @click="type(key)">{{ key }}</button>
        </div>
        <div class="row">
            <button v-for="[mark, name] in marks" :key="name" type="button" class="mark" :aria-label="name" :title="name" @click="type(mark)">ـ{{ mark }}</button>
            <button type="button" class="wide" @click="type(' ')" aria-label="Space">␣</button>
            <button type="button" class="wide" @click="back" aria-label="Delete">⌫</button>
        </div>
    </div>
</template>

<style scoped>
.keyboard { margin-top: .6rem; padding: .5rem; border: 1px solid var(--line); border-radius: 12px; background: var(--surface-2); }
.row { display: flex; flex-wrap: wrap; justify-content: center; gap: .3rem; }
.row + .row { margin-top: .3rem; }
button {
    min-width: 2.3rem;
    height: 2.5rem;
    border: 1px solid var(--line);
    border-radius: 7px;
    background: var(--surface);
    color: var(--ink);
    font: 1.35rem/1 var(--font-ar);
    cursor: pointer;
}
button:hover { border-color: var(--brand); }
.mark { font-size: 1.5rem; }
.wide { min-width: 3.5rem; font-family: inherit; font-size: 1rem; }
</style>
