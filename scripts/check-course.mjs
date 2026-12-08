// Validates course content: every lesson has content, every quiz question is well formed.
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL(`../public/${path}`, import.meta.url)));
const problems = [];
const curriculum = read('course/curriculum.json');
const ids = new Set();
let lessons = 0;
let questions = 0;
const drillTopics = [];

for (const level of curriculum.levels) {
    const file = read(level.file).lessons;
    for (const lesson of level.lessons) {
        lessons++;
        if (ids.has(lesson.id)) problems.push(`Duplicate lesson id ${lesson.id}`);
        ids.add(lesson.id);
        const content = file[lesson.id];
        if (!content) { problems.push(`${lesson.id}: no content in ${level.file}`); continue; }
        if (!content.blocks?.length) problems.push(`${lesson.id}: no blocks`);
        if (!content.quiz && !content.passage) problems.push(`${lesson.id}: needs a quiz or a passage`);
        for (const [i, q] of (content.quiz || []).entries()) {
            questions++;
            const where = `${lesson.id} question ${i + 1}`;
            if (!q.q || !q.why) problems.push(`${where}: missing text or explanation`);
            if (q.options?.length !== 4 || new Set(q.options).size !== 4) problems.push(`${where}: needs four different options`);
            if (!(q.a >= 0 && q.a < 4)) problems.push(`${where}: answer index out of range`);
        }
        for (const [i, item] of (content.practice || []).entries()) {
            if (!item.q || !item.a || !(item.surah >= 1 && item.surah <= 114) || !(item.ayah >= 1)) problems.push(`${lesson.id} practice ${i + 1}: needs a question, an answer, a surah and an ayah`);
        }
        if (content.passage && !(content.passage[0] >= 1 && content.passage[0] <= 114 && content.passage[1] <= content.passage[2])) problems.push(`${lesson.id}: bad passage range`);
        for (const topic of content.drills || []) drillTopics.push([lesson.id, topic]);
        for (const block of content.blocks || []) {
            if (block.t === 'table' && block.rows.some(row => row.length !== block.head.length)) problems.push(`${lesson.id}: table row length differs from header`);
        }
    }
    for (const id of Object.keys(file)) if (!level.lessons.some(lesson => lesson.id === id)) problems.push(`${level.file}: ${id} is not in the curriculum`);
}

const glossary = read('course/glossary.json');
for (const term of glossary) if (!ids.has(term.lesson)) problems.push(`Glossary term ${term.tr} links to missing lesson ${term.lesson}`);
// Practice keys a term card as tr@lesson, and gives the English as an answer option, so both must be unique.
const termKeys = new Set(), meanings = new Set();
for (const term of glossary) {
    const key = `${term.tr}@${term.lesson}`;
    if (termKeys.has(key)) problems.push(`Glossary term ${key} appears twice`);
    if (meanings.has(term.en)) problems.push(`Glossary meaning of ${term.tr} repeats another term's`);
    termKeys.add(key); meanings.add(term.en);
    if (term.en.includes('[[')) problems.push(`Glossary meaning of ${term.tr} uses [[ ]], which term cards do not expect`);
}

const drills = read('course/drills.json');
const drillIds = new Set();
for (const drill of drills.drills) {
    if (!drills.topics[drill.topic]) problems.push(`Drill ${drill.id} has unknown topic ${drill.topic}`);
    if (drillIds.has(drill.id)) problems.push(`Duplicate drill id ${drill.id}`);
    drillIds.add(drill.id);
}
for (const [id, topic] of drillTopics) if (!drills.drills.some(drill => drill.topic === topic)) problems.push(`${id}: no drills for topic ${topic}`);

// Spot drills (Nahw roles, Balāghah devices): known labels and lessons, and Arabic that matches the local ayah text exactly.
const ayahText = {};
const localAyah = (surah, ayah) => {
    ayahText[surah] ??= read(`data/surah-${surah}.json`).ayahs;
    return ayahText[surah].find(item => item.ayahNo === ayah)?.arabic || '';
};
const spotCounts = {};
for (const [name, file] of [['Nahw', 'course/nahw-drills.json'], ['Balāghah', 'course/balaghah-drills.json']]) {
    const spot = read(file);
    const spotIds = new Set();
    spotCounts[name] = spot.drills.length;
    for (const [key, label] of Object.entries(spot.labels)) {
        if (!spot.branches[label.branch]) problems.push(`${name} label ${key} has unknown branch ${label.branch}`);
        for (const lesson of label.lessons) if (!ids.has(lesson)) problems.push(`${name} label ${key} links to missing lesson ${lesson}`);
        if (spot.drills.filter(item => item.label === key).length < 2) problems.push(`${name} label ${key} has fewer than two drills`);
    }
    for (const branch of Object.keys(spot.branches)) if (Object.values(spot.labels).filter(label => label.branch === branch).length < 4) problems.push(`${name} branch ${branch} needs four labels for the options`);
    for (const item of spot.drills) {
        const where = `${name} drill ${item.id}`;
        if (spotIds.has(item.id)) problems.push(`Duplicate ${where}`);
        spotIds.add(item.id);
        if (!spot.labels[item.label]) problems.push(`${where} has unknown label ${item.label}`);
        for (const field of ['why', 'ar']) if (!item[field]) problems.push(`${where} has no ${field}`);
        if (item.mark === undefined && !item.look) problems.push(`${where} needs a mark or a look`);
        if (item.mark !== undefined && !(Number.isInteger(item.mark) && item.mark >= 0 && item.mark < String(item.ar).split(' ').length)) problems.push(`${where}: mark out of range`);
        const parts = String(item.ar).split(/\s*﴿[٠-٩]+﴾\s*/);
        const last = item.to || item.ayah;
        if (parts.length !== last - item.ayah + 1) problems.push(`${where}: one excerpt per ayah`);
        parts.forEach((part, i) => { if (!localAyah(item.surah, item.ayah + i).includes(part)) problems.push(`${where}: text not found in ${item.surah}:${item.ayah + i}`); });
    }
}

// Whole-ayah parsing: every word covered, known labels and statuses, lessons that exist and are passages, and the local ayah text.
const parse = read('course/irab-drills.json');
const parseLabels = { ...read('course/nahw-drills.json').labels, ...parse.labels };
const parseIds = new Set();
let parseParts = 0;
for (const [key, label] of Object.entries(parse.labels)) {
    if (!parse.branches[label.branch]) problems.push(`Parse label ${key} has unknown branch ${label.branch}`);
    for (const lesson of label.lessons) if (!ids.has(lesson)) problems.push(`Parse label ${key} links to missing lesson ${lesson}`);
}
if (Object.keys(parse.labels).length < 4) problems.push('Parse labels need four for the options');
for (const ayah of parse.ayahs) {
    const where = `Parse ayah ${ayah.id}`;
    if (parseIds.has(ayah.id)) problems.push(`Duplicate ${where}`);
    parseIds.add(ayah.id);
    if (!ids.has(ayah.lesson)) problems.push(`${where} links to missing lesson ${ayah.lesson}`);
    const words = String(ayah.ar).split(' ');
    const local = localAyah(ayah.surah, ayah.ayah).split(/\s+/);
    if (!words.every(word => local.includes(word))) problems.push(`${where}: text does not match ${ayah.surah}:${ayah.ayah}`);
    const covered = new Set();
    let last = 0;
    for (const part of ayah.parts) {
        parseParts += 1;
        if (!parseLabels[part.label]) problems.push(`${where} has unknown label ${part.label}`);
        if (part.status && !parse.statuses[part.status]) problems.push(`${where} has unknown status ${part.status}`);
        if (!part.why) problems.push(`${where} has a part with no why`);
        if (!(Number.isInteger(part.at) && part.at >= last && part.at < words.length)) problems.push(`${where}: part out of order or range`);
        last = part.at ?? last;
        covered.add(part.at);
    }
    words.forEach((word, i) => { if (!covered.has(i)) problems.push(`${where}: word ${word} has no part`); });
}

if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
console.log(`Course OK: ${curriculum.levels.length} levels, ${lessons} lessons, ${questions} quiz questions, ${drills.drills.length} Sarf drills, ${spotCounts.Nahw} Nahw and ${spotCounts['Balāghah']} Balāghah spot drills, ${parse.ayahs.length} ayahs to parse (${parseParts} parts), ${glossary.length} glossary terms.`);
