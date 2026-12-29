import { translate } from '../i18n/index.js';
import { createLanguageToggle } from '../i18n/language-toggle.js';

// RU: Единое хранение согласия и открытие настроек cookies для всех сцен.
// EN: Shared consent storage and cookie preferences for every scene.
const storageKey = 'proto-lobby-consent-v1';
// RU: Читает только запись выбора менеджера. EN: Reads only the manager preference record.
function readConsent() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
    return value && typeof value === 'object' && !Array.isArray(value) &&
      (value.necessary === true || typeof value.analytics === 'boolean' || typeof value.personalisation === 'boolean' || typeof value.personalization === 'boolean')
      ? { necessary: true } : null;
  } catch { return null; }
}
let consent = readConsent();

let host = null;
let prefsOpen = false;

let languageBound = false;
let closeBound = false;
let welcomeKeysBound = false;
let lastFocus = null;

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

// RU: Показывает фактическое состояние хранилища и доступные категории.
// EN: Shows the actual storage state and available categories.
function categories() {
  const list = element('div', null, 'cookie-categories');
  const necessary = element('details', null, 'cookie-category');
  const summary = element('summary');
  summary.append(element('strong', translate('cookies.necessary')), element('span', translate('cookies.necessaryDesc'), 'cookie-status'));
  necessary.append(summary);
  const info = element('div', null, 'cookie-category-info');
  info.append(
    element('p', translate(readConsent() ? 'cookies.choiceSaved' : 'cookies.choiceEmpty')),
    element('p', translate('cookies.localStorage')),
    element('p', translate('cookies.sessionStorage')),
    element('p', translate('cookies.noHttp'))
  );
  necessary.append(info);
  list.append(necessary);
  for (const key of ['analytics', 'personalisation', 'advertising']) {
    const row = element('div', null, 'cookie-category cookie-unavailable');
    row.append(element('strong', translate('cookies.' + key)), element('span', translate('cookies.unavailable'), 'cookie-status'));
    list.append(row);
  }
  const privacy = element('a', translate('cookies.privacy'), 'cookie-privacy');
  privacy.href = 'index.html#privacy';
  list.append(privacy);
  return list;
}

function renderWelcome() {
  const welcome = host?.welcome;
  if (!welcome) return;
  const close = button('×', dismiss, 'close');
  labelClose(close);
  const actions = element('div', null, 'actions');
  actions.append(button(translate('cookies.essentialOnly'), accept, 'primary'),
    button(translate('cookies.manage'), open));
  welcome.replaceChildren(close, element('h2', translate('cookies.welcomeTitle')),
    element('p', translate('cookies.intro')), categories(), actions);
  welcome.setAttribute('aria-label', translate('cookies.welcomeTitle'));
}

function renderPreferences() {
  const scene = ensureHost();
  if (!prefsOpen) rememberFocus();
  const content = scene.show(translate('cookies.title'));
  labelClose(scene.modal.querySelector('.close, #close'));
  const panel = element('div', null, 'cookie-settings');
  panel.append(element('p', translate('cookies.intro')), categories());
  const actions = element('div', null, 'actions');
  if (readConsent()) {
    actions.append(button(translate('cookies.reset'), resetConsent),
      button(translate('cookies.close'), () => scene.modal.close(), 'primary'));
  } else {
    actions.append(button(translate('cookies.essentialOnly'), accept, 'primary'),
      button(translate('cookies.close'), () => scene.modal.close()));
  }
  panel.append(actions);
  content.append(panel);
  prefsOpen = true;
  focusPreferences();
}

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ necessary: true })); } catch {}
  consent = readConsent();
  prefsOpen = false;
  if (host?.welcome) host.welcome.hidden = true;
  if (host?.modal?.open) host.modal.close();
  restoreFocus();
  if (consent) ensureHost().notify(translate('cookies.saved'));
}

function resetConsent() {
  try { localStorage.removeItem(storageKey); } catch {}
  consent = readConsent();
  if (host.welcome && !consent) {
    prefsOpen = false;
    host.modal.close();
    restoreFocus();
    renderWelcome();
    host.welcome.hidden = false;
  } else renderPreferences();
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
  if (host.welcome && !readConsent()) host.welcome.hidden = false;
  renderWelcome();
}

function open() {
  ensureHost();
  bindLanguage();
  rememberFocus();
  renderPreferences();
}

function accept() {
  save();
}

function dismiss() {
  if (host?.welcome) host.welcome.hidden = true;
}

export const CookieManager = Object.freeze({ configure, open, accept, dismiss });
