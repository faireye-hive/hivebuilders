import { categories, statuses, CUSTOM_JSON_ID, validUsername, makePayload, parseProject } from './directory.js';
import { icon } from './icons.js';

export function setupKeychain({ get, set, toast, onProject }) {
  const account = document.querySelector('#account');
  const login = document.querySelector('#login');
  const signIn = document.querySelector('#sign-in');
  const submission = document.querySelector('#submission');
  const form = document.querySelector('#project-form');
  const saved = get('hb_user');
  let user = validUsername(saved) ? saved : null;
  let continueToSubmit = false;

  for (const [key, text] of Object.entries(categories)) form.elements.category.add(new Option(text, key));
  for (const [key, text] of Object.entries(statuses)) form.elements.status.add(new Option(text, key));

  function updateAccount() {
    account.replaceChildren(icon(user ? 'logout' : 'user'), user ? '@' + user : 'Sign in');
    account.title = user ? 'Sign out @' + user : 'Sign in with Hive Keychain';
    account.setAttribute('aria-label', account.title);
  }
  updateAccount();

  function openLogin(submit) {
    continueToSubmit = submit;
    const available = Boolean(window.hive_keychain?.requestSignBuffer);
    document.querySelector('#missing').hidden = available;
    if (signIn.getAttribute('aria-busy') !== 'true') signIn.querySelector('button').disabled = !available;
    signIn.querySelector('[role=alert]').textContent = '';
    login.showModal();
    signIn.elements.username.focus();
  }

  function openSubmission() {
    if (!user) return openLogin(true);
    document.querySelector('#posting-as').textContent = '@' + user;
    form.querySelector('[role=alert]').textContent = '';
    submission.showModal();
    submission.scrollTop = 0;
  }

  account.onclick = () => {
    if (!user) return openLogin(false);
    user = null;
    set('hb_user', null);
    updateAccount();
    toast('Signed out');
  };
  document.querySelector('#submit').onclick = openSubmission;

  // Only explicitly submitted forms may prompt the extension. Do not treat a
  // remembered username as authorization to publish.
  function request(target, method, args, success) {
    const button = target.querySelector('button');
    const alert = target.querySelector('[role=alert]');
    if (button.disabled) return;
    if (!window.hive_keychain?.[method]) {
      alert.textContent = 'Hive Keychain is unavailable. Check your extension and try again.';
      return;
    }
    const previous = [...button.childNodes];
    target.setAttribute('aria-busy', 'true');
    button.disabled = true;
    button.textContent = 'Waiting for Keychain…';
    alert.textContent = '';
    const finish = response => {
      target.setAttribute('aria-busy', 'false');
      button.disabled = false;
      button.replaceChildren(...previous);
      if (response?.success) success();
      else alert.textContent = response?.message || 'Request cancelled. Please try again.';
    };
    try {
      window.hive_keychain[method](...args, finish);
    } catch {
      finish({ message: 'Could not reach Hive Keychain.' });
    }
  }

  signIn.onsubmit = event => {
    event.preventDefault();
    const name = signIn.elements.username.value.trim().toLowerCase().replace(/^@/, '');
    if (!validUsername(name)) {
      signIn.querySelector('[role=alert]').textContent = 'Enter a Hive username with 3 to 16 characters.';
      return;
    }
    request(signIn, 'requestSignBuffer', [name, 'HiveBuilds login ' + Date.now(), 'Posting'], () => {
      if (!login.open) return;
      user = name;
      set('hb_user', user);
      updateAccount();
      login.close();
      if (continueToSubmit) openSubmission();
      else toast('Signed in as @' + user);
    });
  };

  const count = () => {
    document.querySelector('#characters').textContent = form.elements.description.value.length + '/160';
  };
  form.elements.description.oninput = count;
  form.onsubmit = event => {
    event.preventDefault();
    if (!user) return;
    const author = user;
    let payload;
    try {
      payload = makePayload(Object.fromEntries(new FormData(form)));
    } catch (error) {
      form.querySelector('[role=alert]').textContent = error.message;
      return;
    }
    request(form, 'requestCustomJson', [
      author, CUSTOM_JSON_ID, 'Posting', JSON.stringify(payload), 'Submit project: ' + payload.name
    ], () => {
      submission.close();
      form.reset();
      form.querySelector('details').open = false;
      count();
      const project = parseProject({
        json: payload, required_posting_auths: [author],
        block_num: Number.MAX_SAFE_INTEGER, timestamp: new Date().toISOString()
      });
      onProject(project);
      toast('Project submitted on Hive');
    });
  };
}
