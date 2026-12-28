import { translate } from '../i18n/index.js';
import { createLanguageToggle } from '../i18n/language-toggle.js';

// RU: Единое хранение согласия и открытие настроек cookies для всех сцен.
// EN: Shared consent storage and cookie preferences for every scene.
const storageKey = 'proto-lobby-consent-v1';
let consent = null;
try { consent = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch {}

let host = null;
let prefsOpen = false;
let draft = null;
let languageBound = false;
let closeBound = false;
let welcomeKeysBound = false;
let lastFocus = null;

const CATEGORIES = [
  ['necessary', 'cookies.necessary', 'cookies.necessaryDesc'],
  ['analytics', 'cookies.analytics', 'cookies.analyticsDesc'],
  ['personalisation', 'cookies.personalisation', 'cookies.personalisationDesc']
];

function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

function button(text, action, cls) {
  const node = element('button', text, cls);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function currentDraft() {
  return draft || {
    necessary: true,
    analytics: !!consent?.analytics,
    personalisation: !!consent?.personalisation
  };
}

function createHost() {
  const modal = document.createElement('dialog');
  modal.id = 'cookieManagerModal';
  modal.className = 'modal cookie-manager-modal';
  modal.setAttribute('aria-labelledby', 'cookieManagerTitle');
  modal.innerHTML = '<button class="close" type="button" aria-label="">×</button><h2 id="cookieManagerTitle"></h2><div id="cookieManagerBody"></div>';
  const toast = document.createElement('div');
  toast.className = 'cookie-manager-toast';
  toast.setAttribute('role', 'status');
  toast.hidden = true;
  document.body.append(modal, toast);
  modal.querySelector('.close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
  });
  let timer;
  return {
    modal,
    welcome: null,
    show(heading) {
      modal.querySelector('h2').textContent = heading;
      const content = modal.querySelector('#cookieManagerBody');
      content.replaceChildren();
      if (!modal.open) modal.showModal();
      return content;
    },
    notify(text) {
      toast.textContent = text;
      toast.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(() => { toast.hidden = true; }, 2800);
    }
  };
}

function ensureHost() {
  if (!host) host = createHost();
  bindClose();
  return host;
}

function bindClose() {
  if (closeBound || !host?.modal) return;
  closeBound = true;
  host.modal.addEventListener('close', () => {
    if (!prefsOpen) return;
    prefsOpen = false;
    draft = null;
    restoreFocus();
  });
}

function rememberFocus() {
  if (!lastFocus) lastFocus = document.activeElement;
}

function restoreFocus() {
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  lastFocus = null;
}

function focusPreferences() {
  const modal = host?.modal;
  if (!modal) return;
  const target = modal.querySelector('button, input:not([disabled]), select, textarea, a[href]');
  target?.focus();
}

function bindWelcomeKeys() {
  if (welcomeKeysBound) return;
  welcomeKeysBound = true;
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (!host?.welcome || host.welcome.hidden || host.modal?.open) return;
    dismiss();
  });
}

function labelClose(node) {
  if (!node) return;
  const label = translate('cookies.close');
  node.setAttribute('aria-label', label);
  node.title = label;
}

function renderWelcome() {
  const welcome = host?.welcome;
  if (!welcome) return;
  const title = welcome.querySelector('h2');
  const body = welcome.querySelector('p');
  const essential = welcome.querySelector('[data-consent="essential"]');
  const all = welcome.querySelector('[data-consent="all"]');
  const detail = welcome.querySelector('[data-action="cookies"]');
  const close = welcome.querySelector('.close');
  if (title) title.textContent = translate('cookies.welcomeTitle');
  if (body) body.textContent = translate('cookies.welcomeBody');
  if (essential) essential.textContent = translate('cookies.essentialOnly');
  if (all) all.textContent = translate('cookies.acceptAll');
  if (detail) detail.textContent = translate('cookies.manage');
  labelClose(close);
  welcome.setAttribute('aria-label', translate('cookies.welcomeTitle'));
}

function renderPreferences() {
  const scene = ensureHost();
  const values = { ...currentDraft(), necessary: true };
  draft = values;

  if (!prefsOpen) rememberFocus();
  const content = scene.show(translate('cookies.title'));
  labelClose(scene.modal.querySelector('.close, #close'));

  const language = createLanguageToggle();
  content.append(language.element);
  content.append(element('p', translate('cookies.intro')));
  for (const [key, nameKey, descKey] of CATEGORIES) {
    const label = element('label');
    const input = element('input');
    input.type = 'checkbox';
    input.dataset.cookieKey = key;
    input.checked = !!values[key];
    input.disabled = key === 'necessary';
    input.addEventListener('change', () => {
      draft = {
        necessary: true,
        analytics: key === 'analytics' ? input.checked : !!content.querySelector('[data-cookie-key="analytics"]')?.checked,
        personalisation: key === 'personalisation' ? input.checked : !!content.querySelector('[data-cookie-key="personalisation"]')?.checked
      };
    });
    label.append(input, element('span', `${translate(nameKey)} — ${translate(descKey)}`));
    content.append(label);
  }

  const actions = element('div', null, 'actions');
  actions.append(
    button(translate('cookies.essentialOnly'), () => save({ necessary: true, analytics: false, personalisation: false }), 'quiet'),
    button(translate('cookies.save'), () => {
      save({
        necessary: true,
        analytics: !!content.querySelector('[data-cookie-key="analytics"]')?.checked,
        personalisation: !!content.querySelector('[data-cookie-key="personalisation"]')?.checked
      });
    }, 'primary')
  );
  content.append(actions);
  prefsOpen = true;
  focusPreferences();
}

function save(value) {
  consent = value;
  draft = null;
  prefsOpen = false;
  try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch {}
  if (host?.welcome) host.welcome.hidden = true;
  if (host?.modal?.open) host.modal.close();
  restoreFocus();
  ensureHost().notify(translate('cookies.saved'));
}

function bindLanguage() {
  if (languageBound) return;
  languageBound = true;
  window.addEventListener('academy:language', () => {
    renderWelcome();
    if (prefsOpen && host?.modal?.open) renderPreferences();
  });
}

function configure(sceneHost) {
  if (!host) host = sceneHost;
  else if (sceneHost?.welcome && !host.welcome) host.welcome = sceneHost.welcome;
  bindClose();
  bindLanguage();
  bindWelcomeKeys();
  if (host.welcome && !consent) host.welcome.hidden = false;
  renderWelcome();
}

function open() {
  ensureHost();
  bindLanguage();
  rememberFocus();
  draft = {
    necessary: true,
    analytics: !!consent?.analytics,
    personalisation: !!consent?.personalisation
  };
  renderPreferences();
}

function accept(choice) {
  save({
    necessary: true,
    analytics: choice === 'all',
    personalisation: choice === 'all'
  });
}

function dismiss() {
  if (host?.welcome) host.welcome.hidden = true;
}

export const CookieManager = Object.freeze({ configure, open, accept, dismiss });
