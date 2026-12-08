/* Home: show the learner's next lesson and progress through each level. */
(async () => {
    let curriculum;
    try {
        const response = await fetch('course/curriculum.json');
        if (!response.ok) return;
        curriculum = await response.json();
    } catch {
        return; // The static links still lead to the course.
    }

    function update() {
        const { lessons } = Bayan.progress();
        const open = curriculum.levels.flatMap(level => level.lessons.filter(lesson => !lesson.planned));
        const next = open.find(lesson => !lessons[lesson.id]?.done);
        const started = open.some(lesson => lessons[lesson.id]?.done);
        const button = document.getElementById('home-continue');
        if (started && next) {
            button.textContent = 'Continue: ' + next.title;
            button.href = next.href || 'learn.html#lesson/' + next.id;
        }

        for (const level of curriculum.levels) {
            const available = level.lessons.filter(lesson => !lesson.planned);
            const done = available.filter(lesson => lessons[lesson.id]?.done).length;
            const kicker = document.querySelector(`[data-level="${level.id}"] .hero-kicker`);
            kicker.textContent = `Level ${level.id}` + (done ? ` · ${done} of ${available.length} done` : '');
        }
    }

    update();
    Bayan.onChange(update);
    window.addEventListener('pageshow', update);
})();
