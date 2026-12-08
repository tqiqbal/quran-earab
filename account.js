/* Sign-in, sign-up and account summary for account.html. */
const accountView = document.getElementById('account-view');
let accountMode = 'signin';
let accountMessage = '';

// Network failures arrive as browser jargon; everything else is already readable.
const friendly = error => /fetch|network/i.test(error.message) ? 'The account service could not be reached. Check your connection and try again.' : error.message;

function progressSummary() {
    const done = Object.values(Bayan.progress().lessons).filter(lesson => lesson.done).length;
    return `<dl class="account-summary">
        <div><dt>Lessons completed</dt><dd>${done}</dd></div>
        <div><dt>Day streak</dt><dd>${Bayan.streak()}</dd></div>
    </dl>
    <div class="lesson-actions"><a class="btn btn-primary" href="learn.html">Go to your learning path</a></div>`;
}

function renderAccount(client) {
    if (!client) {
        accountView.innerHTML = `<p>${Bayan.configured
            ? 'Accounts could not be reached just now. Your progress is still saved in this browser and will sync when you next sign in.'
            : 'You are studying as a guest. Your progress is saved in this browser on this device.'}</p>${progressSummary()}`;
        return;
    }

    if (Bayan.user) {
        accountView.innerHTML = `<p>Signed in as <strong></strong>. Your progress syncs to every device where you sign in.</p>
            ${progressSummary()}
            <div class="lesson-actions"><button type="button" class="btn btn-secondary" id="sign-out">Sign out</button></div>`;
        accountView.querySelector('strong').textContent = Bayan.user.email || Bayan.displayName();
        document.getElementById('sign-out').addEventListener('click', () => client.auth.signOut());
        return;
    }

    const creating = accountMode === 'signup';
    accountView.innerHTML = `
        <p>${creating ? 'Create a free account to keep your progress on every device.' : 'Sign in to pick up where you left off on any device.'} Progress you have made as a guest on this device is added to your account.</p>
        <form class="account-form" novalidate>
            ${creating ? '<div class="form-group"><label for="account-name">Name</label><input id="account-name" name="name" autocomplete="name" required></div>' : ''}
            <div class="form-group"><label for="account-email">Email</label><input id="account-email" name="email" type="email" autocomplete="email" required></div>
            <div class="form-group"><label for="account-password">Password</label><input id="account-password" name="password" type="password" minlength="8" autocomplete="${creating ? 'new-password' : 'current-password'}" required>
                ${creating ? '<small>At least 8 characters.</small>' : ''}</div>
            <p class="account-message" role="status"></p>
            <div class="lesson-actions">
                <button class="btn btn-primary">${creating ? 'Create account' : 'Sign in'}</button>
                ${Bayan.googleSignIn ? '<button type="button" class="btn btn-secondary" id="google-sign-in">Continue with Google</button>' : ''}
            </div>
        </form>
        <p class="account-switch">
            <button type="button" class="link-button" id="account-toggle">${creating ? 'I already have an account' : 'Create an account'}</button>
            ${creating ? '' : '<button type="button" class="link-button" id="account-reset">Forgot password?</button>'}
        </p>`;

    const form = accountView.querySelector('form');
    const message = accountView.querySelector('.account-message');
    message.textContent = accountMessage;
    accountMessage = '';

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const { name, email, password } = Object.fromEntries(new FormData(form));
        form.querySelector('.btn-primary').disabled = true;
        message.textContent = 'One moment…';
        const { data, error } = creating
            ? await client.auth.signUp({ email, password, options: { data: { display_name: name.trim() }, emailRedirectTo: location.href } })
            : await client.auth.signInWithPassword({ email, password });
        if (error) {
            message.textContent = friendly(error);
            form.querySelector('.btn-primary').disabled = false;
        } else if (creating && !data.session) {
            accountMode = 'signin';
            accountMessage = 'Check your email to confirm your account, then sign in.';
            renderAccount(client);
        }
    });

    document.getElementById('account-toggle').addEventListener('click', () => {
        accountMode = creating ? 'signin' : 'signup';
        renderAccount(client);
    });
    document.getElementById('account-reset')?.addEventListener('click', async () => {
        const email = form.elements.email.value.trim();
        if (!email) {
            message.textContent = 'Enter your email first, then choose “Forgot password?”.';
            return;
        }
        const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: location.href });
        message.textContent = error ? friendly(error) : 'If that address has an account, a reset link is on its way.';
    });
    document.getElementById('google-sign-in')?.addEventListener('click', () => {
        client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.href } });
    });
}

function renderNewPassword(client) {
    accountView.innerHTML = `
        <p>Choose a new password for your account.</p>
        <form class="account-form">
            <div class="form-group"><label for="account-password">New password</label><input id="account-password" name="password" type="password" minlength="8" autocomplete="new-password" required><small>At least 8 characters.</small></div>
            <p class="account-message" role="status"></p>
            <div class="lesson-actions"><button class="btn btn-primary">Save password</button></div>
        </form>`;
    accountView.querySelector('form').addEventListener('submit', async event => {
        event.preventDefault();
        const { error } = await client.auth.updateUser({ password: event.target.elements.password.value });
        if (error) accountView.querySelector('.account-message').textContent = friendly(error);
        else renderAccount(client);
    });
}

Bayan.ready.then(client => {
    renderAccount(client);
    if (!client) return;
    Bayan.onChange(() => {
        // Keep a half-typed form intact while signed out.
        if (!accountView.querySelector('form')) renderAccount(client);
    });
    client.auth.onAuthStateChange(event => {
        if (event === 'PASSWORD_RECOVERY') setTimeout(() => renderNewPassword(client), 0);
        if (event === 'SIGNED_OUT') renderAccount(client);
    });
});
