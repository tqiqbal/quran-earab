/* Course search: lessons, glossary terms, surahs and ayah references, matched without vowel marks. */
import { loadAllContent, loadGlossary, curriculum, levelName } from './course.js';
import { loadSurahs } from './quran.js';

// Fold one character for matching: Arabic loses its harakat and its letter variants share one form,
// Latin loses case, accents, macrons and the ʿ ʾ marks, so "maful" finds "mafʿūl".
const ARABIC_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/;
const LETTERS = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ئ': 'ي', 'ؤ': 'و', 'ة': 'ه' };
function foldChar(char) {
    if (ARABIC_MARKS.test(char) || /[ʿʾ'’‘`]/.test(char)) return '';
    if (LETTERS[char]) return LETTERS[char];
    if (/[-–—_/·]/.test(char)) return ' ';
    return char.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

// Folded text plus, for each folded character, the index of the character it came from.
export function fold(text) {
    let out = '';
    const from = [];
    [...text].reduce((index, char) => {
        const folded = foldChar(char);
        for (const piece of folded) { out += piece; from.push(index); }
        return index + char.length;
    }, 0);
    return { out, from };
}
export const foldText = text => fold(text).out.replace(/\s+/g, ' ');
export const terms = query => foldText(query).trim().split(' ').filter(Boolean);

// Lesson markup to plain text: [[Arabic]] and **bold** lose their brackets.
const plain = text => String(text ?? '').replace(/\[\[(.+?)\]\]/g, '$1').replace(/\*\*(.+?)\*\*/g, '$1');
function blockText(block) {
    if (block.t === 'table') return [...(block.head || []), ...(block.rows || []).flat()].map(plain).join(' · ');
    if (block.t === 'examples') return (block.items || []).map(item => [item.ar, item.tr, item.en].filter(Boolean).map(plain).join(' ')).join(' · ');
    return plain(block.x);
}

let built = null;
export function loadIndex() {
    built ??= Promise.all([loadAllContent(), loadGlossary(), loadSurahs()]).then(([content, glossary, surahs]) => {
        const entries = [];
        for (const level of curriculum.value.levels) {
            for (const lesson of level.lessons) {
                const body = (content[lesson.id]?.blocks || []).map(blockText).filter(Boolean);
                entries.push({
                    kind: 'lesson', id: lesson.id, to: `/learn/${lesson.id}`, title: lesson.title,
                    meta: `${levelName(level)} · ${level.title}`,
                    fields: [[lesson.title, 6], [lesson.summary || '', 3], [`${level.track} ${level.title}`, 1], ...body.map(text => [text, 1])]
                });
            }
        }
        for (const term of glossary) {
            entries.push({
                kind: 'term', to: `/glossary?q=${encodeURIComponent(term.tr)}`, title: term.tr, ar: term.ar, meta: term.area,
                fields: [[term.ar, 6], [term.tr, 6], [term.en, 2]]
            });
        }
        surahs.forEach((surah, index) => entries.push({
            kind: 'surah', to: `/ayah/${index + 1}`, title: `${index + 1}. ${surah.surahName}`, ar: surah.surahNameArabic,
            meta: `${surah.surahNameTranslation} · ${surah.totalAyah} ayahs`,
            fields: [[surah.surahName, 6], [surah.surahNameArabic, 6], [surah.surahNameTranslation, 3]]
        }));
        for (const entry of entries) entry.folded = entry.fields.map(([text, weight]) => ({ text, weight, ...fold(text) }));
        return { entries, surahs };
    }).catch(error => { built = null; throw error; });
    return built;
}

// Every word of the query must appear somewhere in the entry. Matches in heavier fields, and whole-field matches, rank first.
export function search(index, query) {
    const words = terms(query);
    if (!words.length) return [];
    const hits = [];
    for (const entry of index.entries) {
        let score = 0;
        let ok = true;
        for (const word of words) {
            const found = entry.folded.filter(field => field.out.includes(word));
            if (!found.length) { ok = false; break; }
            score += Math.max(...found.map(field => field.weight * (field.out.trim() === word ? 3 : field.out.startsWith(word) ? 2 : 1)));
        }
        if (!ok) continue;
        hits.push({ ...entry, score, snippet: entry.kind === 'lesson' ? snippet(entry, words) : null });
    }
    return hits.sort((a, b) => b.score - a.score);
}

// An ayah reference such as 2:255 or 2 255 opens Ayah Study.
export function ayahRef(index, query) {
    const match = query.trim().match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/);
    if (!match) return null;
    const [surah, ayah] = [Number(match[1]), Number(match[2])];
    const info = index.surahs[surah - 1];
    if (!info || ayah < 1 || ayah > info.totalAyah) return null;
    return { to: `/ayah/${surah}/${ayah}`, title: `${info.surahName} ${surah}:${ayah}`, ar: info.surahNameArabic };
}

// A stretch of body text around the first match, as safe HTML with the matched word in <mark>.
// The highlight covers the whole word, and the mark sits inside the Arabic run it belongs to,
// so an Arabic phrase stays one right-to-left run instead of being split around the match.
const WORD_CHAR = /[\p{L}\p{M}ʿʾ']/u;
const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const RUN = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+(?:\s+[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+)*/g;
const escapeHTML = text => text.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
function snippet(entry, words) {
    const fields = entry.folded.slice(3);
    for (const word of words) for (const field of fields) {
        const at = field.out.indexOf(word);
        if (at < 0) continue;
        const text = field.text;
        let start = field.from[at];
        let end = field.from[at + word.length - 1] + 1;
        while (start > 0 && WORD_CHAR.test(text[start - 1])) start -= 1;
        while (end < text.length && WORD_CHAR.test(text[end])) end += 1;
        const from = Math.max(0, text.lastIndexOf(' ', Math.max(0, start - 70)) + 1);
        const to = Math.min(text.length, end + 110);
        const marked = `${from > 0 ? '…' : ''}${text.slice(from, start)}${text.slice(start, end)}${text.slice(end, to)}${to < text.length ? '…' : ''}`;
        return escapeHTML(marked)
            .replace(RUN, run => ARABIC.test(run) ? `<bdi class="ar-inline" lang="ar" dir="rtl">${run}</bdi>` : run)
            .replace('', '<mark>').replace('', '</mark>');
    }
    return null;
}
