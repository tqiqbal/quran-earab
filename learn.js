/* Course path and lesson player for learn.html. */
const learnView = document.getElementById('learn-view');
const levelFiles = {};
let curriculum;

async function getJSON(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(path + ' unavailable');
    return response.json();
}

const escapeHTML = text => String(text).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

// Lesson text marks Arabic as [[...]] and emphasis as **...**.
const rich = text => escapeHTML(text)
    .replace(/\[\[(.+?)\]\]/g, '<bdi class="arabic-text" lang="ar" dir="rtl" translate="no">$1</bdi>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

const allLessons = () => curriculum.levels.flatMap(level => level.lessons.map(lesson => ({ ...lesson, level })));
const available = lesson => !lesson.planned;
const isDone = (lesson, progress) => Boolean(progress.lessons[lesson.id]?.done);
const lessonHref = lesson => lesson.href || '#lesson/' + lesson.id;
const nextLesson = progress => allLessons().find(lesson => available(lesson) && !isDone(lesson, progress));

function renderBlock(block) {
    switch (block.t) {
        case 'h':
            return `<h2>${rich(block.x)}</h2>`;
        case 'note':
            return `<p class="lesson-note">${rich(block.x)}</p>`;
        case 'examples':
            return `<ul class="example-grid${block.compact ? ' compact' : ''}">${block.items.map(item => `
                <li><span class="example-ar" lang="ar" dir="rtl" translate="no">${escapeHTML(item.ar)}</span>
                ${item.tr ? `<span class="example-tr">${escapeHTML(item.tr)}</span>` : ''}
                ${item.en ? `<span class="example-en">${rich(item.en)}</span>` : ''}</li>`).join('')}</ul>`;
        case 'table':
            return `<div class="table-scroll"><table class="lesson-table"><thead><tr>${block.head.map(cell => `<th scope="col">${rich(cell)}</th>`).join('')}</tr></thead>
                <tbody>${block.rows.map(row => `<tr>${row.map((cell, index) => index ? `<td>${rich(cell)}</td>` : `<th scope="row">${rich(cell)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        default:
            return `<p>${rich(block.x)}</p>`;
    }
}

function renderPath() {
    const progress = Bayan.progress();
    const lessons = allLessons().filter(available);
    const done = lessons.filter(lesson => isDone(lesson, progress)).length;
    const next = nextLesson(progress);
    const streak = Bayan.streak();
    document.title = 'Learn | Bayān';

    learnView.innerHTML = `
        <section class="study-hero learn-hero" aria-labelledby="learn-title">
            <div class="hero-copy">
                <p class="hero-kicker">Your learning path</p>
                <h1 id="learn-title">From the alphabet <em>to Iʿrab</em></h1>
                <p class="page-description">Seven levels take you from reading Arabic letters to analysing the grammar of any ayah. Each lesson ends with a short check; score ${Bayan.PASS_MARK * 100}% to complete it.</p>
                <div class="lesson-actions">
                    ${next ? `<a class="btn btn-primary" href="${lessonHref(next)}">${done ? 'Continue' : 'Start'}: ${escapeHTML(next.title)}</a>` : '<p>You have completed every lesson available so far.</p>'}
                </div>
            </div>
            <dl class="learn-stats card">
                <div><dt>Lessons completed</dt><dd>${done} <span>of ${lessons.length}</span></dd></div>
                <div><dt>Day streak</dt><dd>${streak}</dd></div>
                <div class="learn-stats-bar"><progress max="${lessons.length}" value="${done}" aria-label="Overall progress"></progress></div>
                ${Bayan.user ? '' : `<p class="learn-stats-note">${Bayan.configured ? '<a href="account.html">Sign in</a> to keep your progress on every device.' : 'Progress is saved in this browser.'}</p>`}
            </dl>
        </section>
        ${curriculum.levels.map(level => {
            const open = level.lessons.filter(available);
            const levelDone = open.filter(lesson => isDone(lesson, progress)).length;
            return `
            <section class="card level" id="level-${level.id}" aria-labelledby="level-${level.id}-title">
                <header class="level-header">
                    <div>
                        <p class="hero-kicker">Level ${level.id}</p>
                        <h2 id="level-${level.id}-title">${escapeHTML(level.title)}</h2>
                    </div>
                    <span class="level-arabic" lang="ar" dir="rtl">${escapeHTML(level.arabic)}</span>
                </header>
                <p class="level-summary">${escapeHTML(level.summary)}</p>
                ${open.length ? `<div class="level-progress"><progress max="${open.length}" value="${levelDone}" aria-label="Level ${level.id} progress"></progress><span>${levelDone} of ${open.length}</span></div>` : ''}
                <ol class="lesson-list">
                    ${level.lessons.map(lesson => {
                        const complete = isDone(lesson, progress);
                        const best = progress.lessons[lesson.id]?.best;
                        const state = lesson.planned ? 'planned' : complete ? 'done' : 'open';
                        const body = `<span class="lesson-list-title">${escapeHTML(lesson.title)}</span><span class="lesson-list-summary">${escapeHTML(lesson.summary)}</span>`;
                        return `<li class="lesson-row" data-state="${state}">
                            <span class="lesson-status" aria-hidden="true">${complete ? '✓' : ''}</span>
                            ${lesson.planned ? `<div class="lesson-row-main">${body}</div><span class="lesson-meta">Coming soon</span>`
                                : `<a class="lesson-row-main" href="${lessonHref(lesson)}">${body}</a>
                                   ${lesson.href
                                        ? `<button type="button" class="btn btn-secondary lesson-mark" data-mark="${lesson.id}" aria-pressed="${complete}">${complete ? 'Done' : 'Mark done'}</button>`
                                        : `<span class="lesson-meta">${complete ? 'Completed' : best !== undefined ? 'Best ' + Math.round(best * 100) + '%' : ''}<span class="visually-hidden">${complete ? '' : ' Not completed'}</span></span>`}`}
                        </li>`;
                    }).join('')}
                </ol>
            </section>`;
        }).join('')}`;
}

function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function runQuiz(lesson, questions, container) {
    let index = 0;
    let correct = 0;

    function finish() {
        const score = correct / questions.length;
        const record = Bayan.record(lesson.id, score);
        const passed = score >= Bayan.PASS_MARK;
        // Prefer the lesson after this one; otherwise the first one still open.
        const progress = Bayan.progress();
        const lessons = allLessons();
        const following = lessons.slice(lessons.findIndex(item => item.id === lesson.id) + 1).find(item => available(item) && !isDone(item, progress)) || nextLesson(progress);
        container.innerHTML = `
            <div class="quiz-result" role="status" tabindex="-1">
                <p class="hero-kicker">${passed ? 'Lesson complete' : 'Keep going'}</p>
                <h3>You answered ${correct} of ${questions.length} correctly</h3>
                <p>${passed ? 'Well done. This lesson is marked complete.' : record.done ? 'This lesson is already complete from an earlier attempt.' : `Review the lesson above and try again. You need ${Bayan.PASS_MARK * 100}% to complete it.`}</p>
                <div class="lesson-actions">
                    ${record.done && following ? `<a class="btn btn-primary" href="${lessonHref(following)}">Next: ${escapeHTML(following.title)}</a>` : ''}
                    <button type="button" class="btn ${record.done ? 'btn-secondary' : 'btn-primary'}" data-retry>Try again</button>
                    <a class="btn btn-secondary" href="#">Back to path</a>
                </div>
            </div>`;
        container.querySelector('[data-retry]').addEventListener('click', () => runQuiz(lesson, questions, container));
        container.querySelector('.quiz-result').focus();
    }

    function ask() {
        const question = questions[index];
        const options = shuffle(question.options.map((text, position) => ({ text, right: position === question.a })));
        container.innerHTML = `
            <p class="quiz-count">Question ${index + 1} of ${questions.length}</p>
            <h3 class="quiz-prompt" tabindex="-1">${rich(question.q)}</h3>
            ${question.ar ? `<p class="quiz-arabic" lang="ar" dir="rtl" translate="no">${escapeHTML(question.ar)}</p>` : ''}
            <div class="quiz-options">${options.map((option, position) => `<button type="button" class="quiz-option" data-option="${position}">${rich(option.text)}</button>`).join('')}</div>
            <div class="quiz-feedback" role="status"></div>`;
        if (index) container.querySelector('.quiz-prompt').focus();

        container.querySelectorAll('.quiz-option').forEach(button => button.addEventListener('click', () => {
            const chosen = options[button.dataset.option];
            if (chosen.right) correct++;
            container.querySelectorAll('.quiz-option').forEach(other => {
                other.disabled = true;
                if (options[other.dataset.option].right) other.dataset.result = 'right';
            });
            if (!chosen.right) button.dataset.result = 'wrong';
            const last = index === questions.length - 1;
            const feedback = container.querySelector('.quiz-feedback');
            feedback.innerHTML = `<p><strong>${chosen.right ? 'Correct.' : 'Not quite.'}</strong> ${rich(question.why)}</p>
                <button type="button" class="btn btn-primary">${last ? 'See result' : 'Next question'}</button>`;
            const proceed = feedback.querySelector('button');
            proceed.addEventListener('click', () => {
                index++;
                last ? finish() : ask();
            });
            proceed.focus();
        }));
    }

    ask();
}

async function renderLesson(id) {
    const lesson = allLessons().find(item => item.id === id && item.level.file && !item.planned && !item.href);
    if (!lesson) {
        location.replace('#');
        return;
    }
    const file = await (levelFiles[lesson.level.file] ??= getJSON(lesson.level.file));
    const content = file.lessons[id];
    const siblings = lesson.level.lessons;
    const position = siblings.findIndex(item => item.id === id);
    document.title = lesson.title + ' | Bayān';

    learnView.innerHTML = `
        <nav class="lesson-crumbs" aria-label="Breadcrumb"><a href="#">Learning path</a> <span aria-hidden="true">›</span> Level ${lesson.level.id}: ${escapeHTML(lesson.level.title)}</nav>
        <article class="card lesson lesson-player">
            <p class="hero-kicker">Lesson ${position + 1} of ${siblings.length}</p>
            <h1 tabindex="-1">${escapeHTML(lesson.title)}</h1>
            <div class="lesson-body">${content.blocks.map(renderBlock).join('')}</div>
        </article>
        <section class="card quiz" aria-labelledby="quiz-title">
            <h2 id="quiz-title">Check your understanding</h2>
            <div class="quiz-stage"></div>
        </section>`;
    runQuiz(lesson, content.quiz, learnView.querySelector('.quiz-stage'));
    window.scrollTo(0, 0);
    learnView.querySelector('h1').focus({ preventScroll: true });
}

async function route() {
    try {
        curriculum ??= await getJSON('course/curriculum.json');
        const [view, id] = location.hash.slice(1).split('/');
        if (view === 'lesson' && id) await renderLesson(id);
        else {
            renderPath();
            if (/^#level-\d+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView();
        }
    } catch {
        learnView.innerHTML = '<div class="card"><h1>The course could not be loaded</h1><p>Check your connection and try again.</p><div class="lesson-actions"><button type="button" class="btn btn-primary" id="learn-retry">Retry</button></div></div>';
        document.getElementById('learn-retry').addEventListener('click', route);
    }
}

learnView.addEventListener('click', event => {
    const mark = event.target.closest('[data-mark]');
    if (mark) Bayan.setDone(mark.dataset.mark, mark.getAttribute('aria-pressed') !== 'true');
});

window.addEventListener('hashchange', route);
// Progress can arrive from another tab or from the account after sign-in.
Bayan.onChange(() => {
    if (curriculum && !location.hash.startsWith('#lesson/')) renderPath();
});
route();
