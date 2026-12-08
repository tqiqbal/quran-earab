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

const drills = read('course/drills.json');
const drillIds = new Set();
for (const drill of drills.drills) {
    if (!drills.topics[drill.topic]) problems.push(`Drill ${drill.id} has unknown topic ${drill.topic}`);
    if (drillIds.has(drill.id)) problems.push(`Duplicate drill id ${drill.id}`);
    drillIds.add(drill.id);
}
for (const [id, topic] of drillTopics) if (!drills.drills.some(drill => drill.topic === topic)) problems.push(`${id}: no drills for topic ${topic}`);

// Balāghah spot-the-device drills: known devices and lessons, and Arabic that matches the local ayah text exactly.
const spot = read('course/balaghah-drills.json');
const spotIds = new Set();
const ayahText = {};
const localAyah = (surah, ayah) => {
    ayahText[surah] ??= read(`data/surah-${surah}.json`).ayahs;
    return ayahText[surah].find(item => item.ayahNo === ayah)?.arabic || '';
};
for (const [key, device] of Object.entries(spot.devices)) {
    if (!spot.branches[device.branch]) problems.push(`Device ${key} has unknown branch ${device.branch}`);
    for (const lesson of device.lessons) if (!ids.has(lesson)) problems.push(`Device ${key} links to missing lesson ${lesson}`);
    if (spot.drills.filter(item => item.device === key).length < 2) problems.push(`Device ${key} has fewer than two drills`);
}
for (const branch of Object.keys(spot.branches)) if (Object.values(spot.devices).filter(device => device.branch === branch).length < 4) problems.push(`Branch ${branch} needs four devices for the options`);
for (const item of spot.drills) {
    if (spotIds.has(item.id)) problems.push(`Duplicate spot drill ${item.id}`);
    spotIds.add(item.id);
    if (!spot.devices[item.device]) problems.push(`Spot drill ${item.id} has unknown device ${item.device}`);
    for (const field of ['look', 'why', 'ar']) if (!item[field]) problems.push(`Spot drill ${item.id} has no ${field}`);
    const parts = String(item.ar).split(/\s*﴿[٠-٩]+﴾\s*/);
    const last = item.to || item.ayah;
    if (parts.length !== last - item.ayah + 1) problems.push(`Spot drill ${item.id}: one excerpt per ayah`);
    parts.forEach((part, i) => { if (!localAyah(item.surah, item.ayah + i).includes(part)) problems.push(`Spot drill ${item.id}: text not found in ${item.surah}:${item.ayah + i}`); });
}

if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
console.log(`Course OK: ${curriculum.levels.length} levels, ${lessons} lessons, ${questions} quiz questions, ${drills.drills.length} Sarf drills, ${spot.drills.length} Balāghah drills, ${glossary.length} glossary terms.`);
