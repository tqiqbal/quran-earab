// Validates course content: every lesson has content, every quiz question is well formed.
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL(`../public/${path}`, import.meta.url)));
const problems = [];
const curriculum = read('course/curriculum.json');
const ids = new Set();
let lessons = 0;
let questions = 0;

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
        for (const block of content.blocks || []) {
            if (block.t === 'table' && block.rows.some(row => row.length !== block.head.length)) problems.push(`${lesson.id}: table row length differs from header`);
        }
    }
    for (const id of Object.keys(file)) if (!level.lessons.some(lesson => lesson.id === id)) problems.push(`${level.file}: ${id} is not in the curriculum`);
}

const glossary = read('course/glossary.json');
for (const term of glossary) if (!ids.has(term.lesson)) problems.push(`Glossary term ${term.tr} links to missing lesson ${term.lesson}`);

const drills = read('course/drills.json');
for (const drill of drills.drills) if (!drills.topics[drill.topic]) problems.push(`Drill ${drill.id} has unknown topic ${drill.topic}`);

if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}
console.log(`Course OK: ${curriculum.levels.length} levels, ${lessons} lessons, ${questions} quiz questions, ${drills.drills.length} drills, ${glossary.length} glossary terms.`);
