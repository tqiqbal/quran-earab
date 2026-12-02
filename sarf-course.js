const courseHome = document.getElementById('course');
const courseIntro = document.getElementById('course-intro');
const courseNav = document.querySelector('.course-nav');
const coursePanels = [...document.querySelectorAll('.learn-lessons > section')];
const courseLessons = [...courseHome.querySelectorAll('.course-card')];
const courseStart = document.getElementById('course-start');
const lastSarfLessonKey = 'lastSarfLesson';
const lessonPicker = document.getElementById('course-lesson-picker');
const lessonControls = document.getElementById('course-lesson-controls');
const lessonPosition = document.getElementById('course-lesson-position');
const lessonNavigation = document.getElementById('course-lesson-navigation');
const previousLesson = document.getElementById('course-lesson-previous');
const nextLesson = document.getElementById('course-lesson-next');
const practiceExamples = document.querySelectorAll('#practice [data-lessons]');

courseLessons.forEach(link => {
    const option = new Option(link.querySelector('h3').textContent, link.hash);
    lessonPicker.add(option);

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';
    for (const [view, label, style] of [
        ['drills', 'Practice this lesson', 'primary'],
        ['practice', 'Quranic examples', 'secondary']
    ]) {
        const action = document.createElement('a');
        action.className = 'btn btn-' + style;
        action.href = '#' + view + '/' + link.hash.slice(1);
        action.textContent = label;
        actions.append(action);
    }
    document.getElementById(link.hash.slice(1)).append(actions);
});
courseNav.hidden = false;

function updateCourseStart() {
    let savedHash;
    try {
        savedHash = localStorage.getItem(lastSarfLessonKey);
    } catch {
        // Keep the default start link if storage is unavailable.
    }
    const savedLesson = courseLessons.find(link => link.hash === savedHash);
    courseStart.href = savedLesson?.hash || '#roots';
    courseStart.textContent = savedLesson
        ? 'Resume ' + savedLesson.querySelector('h3').textContent
        : 'Start with roots';
}

function saveSarfLesson(lesson) {
    try {
        localStorage.setItem(lastSarfLessonKey, lesson.hash);
    } catch {
        // The lesson is still available for this visit.
    }
}

function showCourseView(focus = false) {
    const [viewHash, lessonId] = location.hash.split('/');
    const active = coursePanels.find(panel => '#' + panel.id === viewHash);
    const lessonIndex = active ? courseLessons.findIndex(link => link.hash === viewHash) : -1;
    const sourceLesson = courseLessons.find(link => link.hash === '#' + lessonId);
    const scope = sourceLesson ? lessonId : '';
    courseIntro.hidden = Boolean(active);
    courseHome.hidden = Boolean(active);
    coursePanels.forEach(panel => { panel.hidden = panel !== active; });

    for (const link of courseNav.querySelectorAll('a')) {
        const current = link.hash === (active ? viewHash : '#course');
        if (current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
    }

    lessonControls.hidden = lessonIndex < 0;
    lessonNavigation.hidden = lessonIndex < 0;
    if (lessonIndex >= 0) {
        saveSarfLesson(courseLessons[lessonIndex]);
        lessonPicker.selectedIndex = lessonIndex;
        lessonPosition.textContent = `Lesson ${lessonIndex + 1} of ${courseLessons.length}`;
        previousLesson.hidden = lessonIndex === 0;
        if (lessonIndex > 0) previousLesson.href = courseLessons[lessonIndex - 1].hash;
        const following = courseLessons[lessonIndex + 1];
        nextLesson.hidden = !following;
        if (following) nextLesson.href = following.hash;
    }

    const returnLink = active?.querySelector('.lesson-return');
    if (returnLink) {
        returnLink.hidden = !scope;
        if (scope) {
            saveSarfLesson(sourceLesson);
            returnLink.href = sourceLesson.hash;
            returnLink.textContent = 'Back to ' + sourceLesson.querySelector('h3').textContent;
        }
    }
    if (viewHash === '#drills') openDrillLesson(scope);
    if (viewHash === '#practice') {
        for (const example of practiceExamples) {
            example.hidden = Boolean(scope) && !example.dataset.lessons.split(' ').includes(scope);
        }
    }
    if (!active) {
        updateCourseStart();
        updateDrillResume();
    }

    if (focus && location.hash !== '#main-content') {
        const title = (active || courseHome).querySelector('h2');
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
        window.scrollTo(0, 0);
    }
}

lessonPicker.addEventListener('change', () => { location.hash = lessonPicker.value; });
window.addEventListener('hashchange', () => showCourseView(true));
window.addEventListener('pageshow', updateCourseStart);
window.addEventListener('storage', event => {
    if (event.key === lastSarfLessonKey || event.key === null) updateCourseStart();
});
showCourseView();
