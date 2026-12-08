<script setup>
import { rich } from '../lib/course.js';

defineProps({ blocks: { type: Array, required: true } });
</script>

<template>
    <div class="lesson-content">
        <template v-for="(block, index) in blocks" :key="index">
            <h2 v-if="block.t === 'h'" v-html="rich(block.x)" />
            <p v-else-if="block.t === 'note'" class="lesson-note" v-html="rich(block.x)" />
            <ul v-else-if="block.t === 'examples'" class="example-grid" :class="{ compact: block.compact }">
                <li v-for="(item, i) in block.items" :key="i">
                    <span class="example-ar" lang="ar" dir="rtl" translate="no">{{ item.ar }}</span>
                    <span v-if="item.tr" class="example-tr">{{ item.tr }}</span>
                    <span v-if="item.en" class="example-en" v-html="rich(item.en)" />
                </li>
            </ul>
            <div v-else-if="block.t === 'table'" class="table-scroll">
                <table>
                    <thead><tr><th v-for="(cell, i) in block.head" :key="i" scope="col" v-html="rich(cell)" /></tr></thead>
                    <tbody>
                        <tr v-for="(row, r) in block.rows" :key="r">
                            <template v-for="(cell, i) in row" :key="i">
                                <th v-if="i === 0" scope="row" v-html="rich(cell)" />
                                <td v-else v-html="rich(cell)" />
                            </template>
                        </tr>
                    </tbody>
                </table>
            </div>
            <!-- Course-authored HTML (Sarf lessons), never third-party content. -->
            <div v-else-if="block.t === 'html'" class="lesson-html" v-html="block.x" />
            <p v-else v-html="rich(block.x)" />
        </template>
    </div>
</template>
